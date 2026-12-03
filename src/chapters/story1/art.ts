import { defineProp, propArt } from '../../art/world';
import { LOOKS } from '../../art/walkers';
import { svg } from '../../art/cel';

LOOKS['story-dot'] = { ...LOOKS.wren!, hairStyle: 'curly', outfit: 'coat', apron: false, top: ['#438c87', '#2b5a64'], bottom: ['#64577b', '#403759'], pack: true };

LOOKS['story-moss'] = { ...LOOKS.wren!, hairStyle:'short', outfit:'coat', apron:false, top:['#886c48','#5e4a3a'], bottom:['#475f64','#2c4249'], pack:true };

/** Code-native chapter art: same ink, cel colors and silhouettes as the realm. */
export function nibArt(): string {
  return `<g stroke="#29213d" stroke-width="4" stroke-linejoin="round"><path d="M55 109 Q10 102 24 62 Q38 83 68 74" fill="#de9562"/><path d="M79 80 L63 34 L101 54 L117 25 L124 88" fill="#e7b86b"/><ellipse cx="100" cy="112" rx="43" ry="34" fill="#de9562"/><path d="M93 117 Q99 91 119 93 Q143 115 126 137 L90 137Z" fill="#f2d9a0"/><path d="M83 97 Q57 77 65 45 Q83 17 119 38 Q144 45 139 72 L153 80 Q149 97 126 99Z" fill="#e6aa6d"/><path d="M81 37 L75 18 L97 30 M118 38 L128 19 L131 47" fill="#e8d7b2"/><path d="M78 140 L63 148 L95 148 M120 140 L114 150 L145 150" fill="#de9562"/><ellipse cx="113" cy="60" rx="4" ry="6" fill="#29213d"/><path d="M126 83 Q134 88 140 83" fill="none"/><path d="M64 108 Q48 96 51 85" fill="none"/></g>`;
}
export function mimicArt(restored = false): string {
  return `${restored?'':'<g class="mimic-orbit" stroke="#dbba7e" stroke-width="2" fill="#f8edd0"><path d="m5 25 20-8 9 24-20 8Z"/><path d="m148 14 18 9-10 25-18-9Z"/><path d="m143 117 25 3-4 22-25-3Z"/><path d="m12 112 19-8 10 23-19 8Z"/></g>'}<g stroke="#29213d" stroke-width="4" stroke-linejoin="round"><path d="M26 36 L87 45 L151 33 L148 127 L87 142 L25 126Z" fill="var(--mimic-cover,#8071ab)"/><path d="M33 26 Q63 22 89 39 Q116 20 145 23 L140 114 Q113 111 88 128 Q65 113 33 117Z" fill="#f6e7c7"/><path d="M89 39 L88 128" fill="none"/><path d="M46 54 L72 63 M104 62 L131 49" fill="none"/><ellipse cx="62" cy="76" rx="5" ry="7" fill="#29213d"/><ellipse cx="118" cy="73" rx="5" ry="7" fill="#29213d"/><path d="${restored ? 'M65 94 Q90 113 115 92' : 'M61 103 Q88 82 117 101 L105 114 L92 103 L77 116Z'}" fill="${restored ? 'none' : '#86719f'}"/><path d="M31 83 Q5 63 9 47 M145 83 Q169 66 167 48" fill="none"/></g>`;
}
/** Distinct silhouettes make each reading encounter recognizable. */
export function foeArt(lesson: string, restored = false): string {
  if (lesson === 'story-cloak-gate') return mimicArt(restored);
  if (lesson === 'story-small-ally') return `<g stroke="#29213d" stroke-width="4" stroke-linejoin="round"><path d="M54 17 L128 17 L128 144 L91 123 L54 144Z" fill="${restored ? '#8fcbb6' : '#b27598'}"/><path d="M64 25 L118 25 L118 126 L91 109 L64 126Z" fill="#e5bb7a"/><path d="M55 75 Q24 55 20 85 M128 75 Q154 53 162 78" fill="none"/><path d="M65 48 L83 55 M102 55 L119 46" fill="none"/><circle cx="77" cy="66" r="5" fill="#29213d"/><circle cx="108" cy="66" r="5" fill="#29213d"/><path d="${restored ? 'M76 86 Q92 100 109 85' : 'M74 94 Q91 79 111 94'}" fill="none"/><path d="M78 17 L78 6 L105 6 L105 17" fill="#7cbab6"/></g>`;
  return `<g stroke="#29213d" stroke-width="4" stroke-linejoin="round"><ellipse cx="89" cy="143" rx="66" ry="10" fill="#726295"/><path d="M42 126 Q29 94 54 61 L60 27 L83 48 Q97 42 109 47 L134 23 L133 67 Q155 97 133 130 Q91 150 42 126Z" fill="${restored ? '#91cbb7' : '#7562a9'}"/><path d="M47 88 Q18 72 16 99 M137 87 Q162 63 166 90" fill="none"/><ellipse cx="73" cy="78" rx="13" ry="17" fill="#fae9b4"/><ellipse cx="111" cy="78" rx="13" ry="17" fill="#fae9b4"/><circle cx="78" cy="81" r="5" fill="#29213d"/><circle cx="106" cy="81" r="5" fill="#29213d"/><path d="${restored ? 'M72 108 Q92 122 111 106' : 'M66 111 Q92 91 119 111 L107 124 L94 112 L80 124Z'}" fill="${restored ? 'none' : '#f6e7c7'}"/><path d="M57 41 L69 55 M120 53 L130 37" stroke="#b3a0da"/></g>`;
}
export function echoArt(): string { return `<g stroke="#29213d" stroke-width="4"><ellipse cx="90" cy="90" rx="48" ry="55" fill="#bc9569"/><circle cx="70" cy="76" r="25" fill="#f9e6b5"/><circle cx="111" cy="76" r="25" fill="#f9e6b5"/><circle cx="74" cy="76" r="7" fill="#29213d"/><circle cx="108" cy="76" r="7" fill="#29213d"/><path d="M80 98 L100 98 L90 110Z" fill="#de9562"/></g>`; }
export function portraitArt(who: string): string {
  if (who === 'Nib') return svg(180, 160, nibArt());
  if (who === 'Echo') return svg(180, 160, echoArt());
  if (who === 'Dot') return svg(180, 160, `<g stroke="#29213d" stroke-width="4"><path d="M45 155 Q40 98 90 98 Q144 98 139 155" fill="#438c87"/><circle cx="90" cy="65" r="38" fill="#a86f51"/><path d="M48 61 Q39 18 81 21 Q129 7 135 60 L113 43 L80 46 L61 65" fill="#423849"/><circle cx="73" cy="67" r="15" fill="none"/><circle cx="109" cy="67" r="15" fill="none"/><path d="M88 67 L94 67 M77 91 Q90 102 104 91" fill="none"/><path d="M65 122 L112 122 L112 155 L65 155Z" fill="#edca7d"/></g>`);
  return svg(180, 160, mimicArt());
}
defineProp('story-nib', () => ({ w: 90, h: 80, svg: svg(180, 160, nibArt()) }));
defineProp('story-book', () => ({ w: 100, h: 90, svg: svg(180, 160, mimicArt()) }));
defineProp('story-book-kind', () => ({ w: 100, h: 90, svg: svg(180, 160, mimicArt(true)) }));
defineProp('story-loom', () => ({ w: 150, h: 170, svg: svg(150, 170, `<g stroke="#29213d" stroke-width="4"><path d="M15 160 L15 15 L135 15 L135 160 M8 38 L143 38 M10 144 L140 144" fill="none" stroke="#965c46" stroke-width="12"/>${[35, 55, 75, 95, 115].map((x, i) => `<path d="M${x} 39 Q${x + (i % 2 ? 18 : -18)} 90 ${x} 142" fill="none" stroke="${['#8ed6cb', '#e9ba65', '#df8c9c'][i % 3]}"/>`).join('')}<path d="M32 80 L75 65 L119 80 L75 113Z" fill="#7dbbb4"/><path d="M75 65 L75 113" fill="none"/></g>`) }));

/** Stage motifs respond to the story without adding a second set of controls. */
export function battleScenery(theme: 'grove'|'sunwind'|undefined, page: number, pages: number): string {
  if(!theme)return '';
  const picture=theme==='grove' ? `<g fill="none" stroke="#e7c48d" stroke-width="3" opacity="${Math.max(.12,.65-page/pages*.6)}">${[80,200,320,440,560].map(x=>`<path d="M${x} 0 Q${x-35} 140 ${x+50} 360 M${x} 0 Q${x+35} 140 ${x-50} 360"/>`).join('')}<path d="M0 100 Q320 180 640 100 M0 220 Q320 300 640 220"/></g>` : page<3 ? '<g fill="none" stroke="#d7edf0" stroke-width="3" opacity=".55"><path d="M20 50 Q180 5 310 65 T610 60 M0 100 Q170 60 330 110 T640 100 M50 160 Q140 130 220 155"/></g>' : '<g fill="#ffe8a1" opacity=".65"><circle cx="460" cy="55" r="38"/><path d="M430 75 300 360 H630 L490 75Z" opacity=".17"/></g>';
  return `<div class="duel-scenery" aria-hidden="true">${svg(640,360,picture).replace('<svg','<svg preserveAspectRatio="none"')}</div>`;
}

defineProp('story-bookmark', () => ({ w: 80, h: 90, svg: svg(180,160,foeArt('story-small-ally')) }));
defineProp('story-bookmark-kind', () => ({ w: 80, h: 90, svg: svg(180,160,foeArt('story-small-ally',true)) }));

// Village landmarks reuse the realm's drawn architecture, with bookbinding details.
defineProp('story-library', () => {
  const house = propArt('elderhouse');
  return { ...house, svg: house.svg.replace('</svg>', `<g stroke="#29213d" stroke-width="3" stroke-linejoin="round"><path d="M87 226 Q123 211 160 225 Q197 211 233 226 V254 Q197 241 160 255 Q123 241 87 254Z" fill="#fff0c8"/><path d="M160 225 V255 M101 232 L141 231 M178 231 L219 232 M102 242 L141 241 M178 241 L218 242" fill="none"/><path d="M91 261 H229" stroke="#63c4c3" stroke-width="5"/></g></svg>`) };
});
defineProp('story-stall', () => ({ w: 128, h: 120, svg: svg(128,120, `<g stroke="#29213d" stroke-width="3" stroke-linejoin="round"><path d="M10 112 V29 H118 V112" fill="none" stroke="#9b6849" stroke-width="8"/><path d="M3 36 L19 8 H109 L125 36Z" fill="#58a9a3"/><path d="M22 8 L13 36 M47 8 L44 36 M78 8 L81 36 M103 8 L115 36" stroke="#e8c475" stroke-width="13"/><rect x="4" y="80" width="120" height="30" rx="4" fill="#b98251"/><path d="M13 79 V56 H24 V79 M26 79 V50 H39 V79 M42 79 L38 53 L50 51 L55 79" fill="#8095bd"/><path d="M66 78 Q60 53 79 52 Q96 56 90 78Z" fill="#edbb70"/><path d="M91 78 Q86 58 103 58 Q119 61 114 78Z" fill="#f3ce88"/><path d="M72 59 L80 68 M96 65 L104 71" fill="none"/></g>`) }));
defineProp('story-bench', () => ({ w: 128, h: 80, svg: svg(128,80, `<g stroke="#29213d" stroke-width="3" stroke-linejoin="round"><path d="M15 76 V33 M112 76 V33" stroke="#70533f" stroke-width="8"/><rect x="8" y="18" width="112" height="15" rx="3" fill="#60a9a2"/><rect x="8" y="36" width="112" height="13" rx="3" fill="#60a9a2"/><path d="M9 50 H119 L126 63 H2Z" fill="#c79a62"/><path d="M53 31 Q63 23 74 31 L73 48 Q63 41 53 48Z" fill="#fff0c8"/></g>`) }));
defineProp('story-lantern', () => ({ w: 64, h: 120, svg: svg(64,120, `<g stroke="#29213d" stroke-width="3"><path d="M25 115 V20 Q25 9 43 13" fill="none" stroke="#896043" stroke-width="7"/><circle cx="43" cy="38" r="25" fill="#8ae3d7" opacity=".18" stroke="none"/><path d="M33 25 H53 L57 53 H29Z" fill="#b0eee1"/><path d="M30 25 L43 15 L56 25 M28 54 H58 M43 26 V51" fill="none"/></g>`) }));
