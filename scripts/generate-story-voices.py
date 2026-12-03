"""Rebuild the local Kokoro character pack. Requires Python 3.11, ffmpeg,
kokoro==0.9.4, torch==2.10.0, soundfile, and the English Misaki dependencies.
Run from this checkout, e.g. python scripts/generate-story-voices.py --cache /tmp/rw-voices.
No cloud synthesis or voice cloning is used. Model files download on first run.
"""
import argparse, hashlib, json, os, re, shutil, subprocess, tempfile
from pathlib import Path
parser=argparse.ArgumentParser();parser.add_argument('--cache',type=Path,required=True);args=parser.parse_args()
cache=args.cache.resolve();cache.mkdir(parents=True,exist_ok=True)
os.environ['HF_HOME']=str(cache/'huggingface');os.environ['TORCH_HOME']=str(cache/'torch');os.environ['XDG_CACHE_HOME']=str(cache)
import espeakng_loader
# The macOS espeak library has trouble with long data paths. Use a temporary copy.
short=Path(tempfile.mkdtemp(prefix='rw-espeak-'))/'data';shutil.copytree(espeakng_loader.get_data_path(),short)
espeakng_loader.get_data_path=lambda:str(short)
os.environ['ESPEAK_DATA_PATH']=str(short);os.environ['PHONEMIZER_ESPEAK_DATA_PATH']=str(short)
import numpy as np
import soundfile as sf
import torch
from kokoro import KPipeline
torch.set_num_threads(4)
repo=Path(__file__).resolve().parents[1];out=repo/'src/chapters/story1/voice-clips';out.mkdir(exist_ok=True)
lines={}
for p in (repo/'curriculum/grade4/story-loom').rglob('[0-9]*.md'):
    text=p.read_text()
    if '## Battle guide' in text:
        guide=text.split('## Battle guide')[1].split('## Combat cards')[0]
        for line in re.findall(r'^- \*\*[^:]+:\*\* (.+)$',guide,re.M):lines[line]='echo'
    for card in text.split('- **Riddle (')[1:]:
        if '**Move:** parry' in card:lines[card.split('):** ',1)[1].split('\n')[0]]='imp'
lines['I’m Echo! Let’s zap that Ink Imp. Read this bit of story—there’s a clue hiding in those words!']='echo'
lines['You think you can catch my tricks? Prove it!']='imp'
manifest=[]
try:
    for voice,role in [('af_heart','echo'),('af_bella','echo'),('am_puck','imp'),('bm_george','imp')]:
        pipe=KPipeline(lang_code=voice[0],device='cpu',repo_id='hexgrad/Kokoro-82M')
        for text,r in lines.items():
            if role!=r:continue
            key=hashlib.sha256((voice+'|'+text).encode()).hexdigest()[:16];wav=cache/f'{key}.wav';mp3=out/f'{key}.mp3'
            if not wav.exists():
                audio=np.concatenate([a.numpy() for _,_,a in pipe(text,voice=voice,speed=1.0)]);sf.write(wav,audio,24000)
            if not mp3.exists():subprocess.run(['ffmpeg','-v','error','-i',str(wav),'-codec:a','libmp3lame','-b:a','96k','-ar','24000',str(mp3)],check=True)
            info=sf.info(wav)
            manifest.append(dict(voice=voice,role=role,text=text,file=mp3.name,model='Kokoro-82M',seconds=round(info.duration,2)))
    (out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
finally:shutil.rmtree(short.parent)
print(f'Generated {len(manifest)} clips')
