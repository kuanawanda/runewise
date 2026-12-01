/** Cached 2D walk rig: illustrated torso over continuous, cel-shaded legs. */
import { inkFoot, INK_POSES, INK_RIG_WIDTH, INK_RIG_HEIGHT } from './inkMotion';
type Point = { x:number; y:number };
const colors:Record<string,{pants:string;shade:string;boot:string;cuff:string;skin?:string}>={
  mika:{pants:'#945e40',shade:'#71432e',boot:'#815035',cuff:'#aa7450'},
  juniper:{pants:'#3d5279',shade:'#293853',boot:'#855431',cuff:'#a67446'},
  sora:{pants:'#ded0a8',shade:'#b6a786',boot:'#57404d',cuff:'#775466'},
  rowan:{pants:'#51483e',shade:'#39352f',boot:'#766347',cuff:'#95815a',skin:'#bc875c'},
};
function line(g:CanvasRenderingContext2D,points:Point[],color:string,width:number):void{
  g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(points[0]!.x,points[0]!.y);for(const p of points.slice(1))g.lineTo(p.x,p.y);g.stroke();
}
export function inkRigFrame(idle:HTMLCanvasElement, facing:'down'|'up'|'right', frame:number, avatar='mika'):HTMLCanvasElement {
  const c=document.createElement('canvas');c.width=INK_RIG_WIDTH;c.height=INK_RIG_HEIGHT;
  const g=c.getContext('2d')!,scale=104/128,ox=(c.width-104)/2,oy=20;
  if(frame<0){g.drawImage(idle,ox,oy,104,156);return c;}
  const phase=frame/INK_POSES,isSide=facing==='right',bob=-(Math.sin(phase*Math.PI*4)**2)*1.5,palette=colors[avatar]??colors.mika!;
  g.save();g.translate(ox,oy);g.scale(scale,scale);
  for(const leg of (facing==='up'?[1,0]:[0,1])){
    const foot=inkFoot(phase,leg),base=leg===0?49:81;
    const hip:Point={x:isSide?66:leg===0?53:76,y:131+bob/scale};
    const ankle:Point={x:(isSide?66:base)+(isSide?foot.along/scale:0),y:165+(isSide?0:(facing==='down'?1:-1)*foot.along*.4/scale)-foot.lift/scale};
    const dx=ankle.x-hip.x,dy=ankle.y-hip.y,dist=Math.hypot(dx,dy),length=Math.max(22,dist/2+.1),bend=isSide?Math.sqrt(Math.max(0,length*length-dist*dist/4)):3;
    const sign=isSide?1:leg===0?-1:1;
    const knee={x:(hip.x+ankle.x)/2+sign*dy/dist*bend,y:(hip.y+ankle.y)/2-sign*dx/dist*bend};
    const limb=[hip,knee,ankle];
    line(g,limb,'#392a26',22);line(g,limb,palette.skin??(leg===0?palette.shade:palette.pants),17);
    if(palette.skin){const hem={x:hip.x+(knee.x-hip.x)*.85,y:hip.y+(knee.y-hip.y)*.85};line(g,[hip,hem],'#392a26',24);line(g,[hip,hem],palette.pants,19);}
    const x=ankle.x,y=ankle.y,toe=isSide?21:12;
    g.fillStyle=palette.boot;g.strokeStyle='#392a26';g.lineWidth=2.3;g.lineJoin='round';
    g.beginPath();g.moveTo(x-10,y-7);g.lineTo(x+9,y-7);g.lineTo(x+8,y+9);g.quadraticCurveTo(x+toe,y+11,x+toe,y+17);g.lineTo(x+toe,y+21);g.lineTo(x-12,y+21);g.lineTo(x-12,y+15);g.lineTo(x-9,y+8);g.closePath();g.fill();g.stroke();
    g.fillStyle=palette.cuff;g.beginPath();g.rect(x-11,y-8,22,7);g.fill();g.stroke();
    g.beginPath();g.moveTo(x-10,y+17);g.lineTo(x+toe-1,y+17);g.lineWidth=1.4;g.stroke();
  }
  // Preserve the approved torso/head; the overlap hides the hip attachment.
  g.drawImage(idle,0,0,128,137,0,bob/scale,128,137);
  g.restore();return c;
}
