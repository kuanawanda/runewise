/** A map-sized painted wash avoids repeating a conspicuous square texture. */
import { terrainOf } from '../content/terrain';
export function inkGroundOverlay(ground: readonly (readonly string[])[], tuft: HTMLCanvasElement): HTMLCanvasElement {
  const tile = 64, rows = ground.length, cols = ground[0]?.length ?? 0;
  const c = document.createElement('canvas'); c.width = cols * tile; c.height = rows * tile;
  const g = c.getContext('2d')!;
  const land = (x: number, y: number): boolean => {
    const ch = ground[y]?.[x];
    return !!ch && terrainOf(ch).tiles.some(k => /^(grass|forest|flowers)/.test(k));
  };
  let seed = 9173;
  const random = (): number => { seed = (Math.imul(seed,1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  g.save(); g.beginPath();
  for(let y=0;y<rows;y++) for(let x=0;x<cols;x++) if(land(x,y)) g.rect(x*tile,y*tile,tile,tile);
  g.clip();
  for(let i=0;i<cols*rows*.6;i++) {
    const x=random()*c.width,y=random()*c.height,r=35+random()*95;
    const wash=g.createRadialGradient(x,y,0,x,y,r);
    const shade=random()>.5;
    wash.addColorStop(0,shade?'rgba(67,106,51,.13)':'rgba(252,227,140,.18)');wash.addColorStop(1,'rgba(150,170,80,0)');
    g.fillStyle=wash;g.fillRect(x-r,y-r,r*2,r*2);
  }
  for(let y=0;y<rows;y++) for(let x=0;x<cols;x++) {
    if(!land(x,y))continue;
    const edge=!land(x-1,y)||!land(x+1,y)||!land(x,y-1)||!land(x,y+1);
    if(random()>(edge?.28:.09))continue;
    const size=18+random()*13,px=x*tile+12+random()*40,py=y*tile+16+random()*36;
    g.save();g.translate(px,py);if(random()>.5)g.scale(-1,1);g.globalAlpha=.68+random()*.18;
    g.drawImage(tuft,-size/2,-size*.6,size,size*.8);g.restore();
  }
  g.restore(); return c;
}
