import * as T from 'three';
import { makePulka } from './models';
import { bounds, canOccupy, clearPath, groundHeight, type Colliders } from './world';

const step=.75;
const columns=35;
const rows=60;
function neighbors(index:number){
  const x=index%columns, z=Math.floor(index/columns);
  return [
    ...(x>0?[index-1]:[]),...(x<columns-1?[index+1]:[]),
    ...(z>0?[index-columns]:[]),...(z<rows-1?[index+columns]:[]),
  ];
}
function point(index:number){
  return new T.Vector3(bounds.left+.4+(index%columns)*step,0,bounds.front-.4-Math.floor(index/columns)*step);
}

export class Pulka {
  private model=makePulka();
  private open:number[];
  private allowed:Set<number>;
  private route:T.Vector3[]=[];
  private alert=0;
  private pathTimer=0;
  private distraction=0;
  private target=new T.Vector3(0,0,-20);
  private mode:'observar'|'patrulhar'|'investigar'|'perseguir'|'recuar'='observar';
  private patrol=0;
  root=this.model.root;

  constructor(private obstacles:Colliders, reveal:boolean){
    this.open=Array.from({length:columns*rows},(_,i)=>i).filter(i=>{
      const p=point(i);
      return canOccupy(p.x,p.z,obstacles,.39);
    });
    this.allowed=new Set(this.open);
    const spawn=point(this.nearest(new T.Vector3(8,0,-39)));
    this.root.position.set(spawn.x,groundHeight(spawn.x,spawn.z),spawn.z);
    this.root.visible=reveal;
  }

  private nearest(goal:T.Vector3){
    let best=this.open[0], distance=Infinity;
    for(const i of this.open){
      const p=point(i);
      const d=(p.x-goal.x)**2+(p.z-goal.z)**2;
      if(d<distance){best=i;distance=d;}
    }
    return best;
  }

  private routeTo(goal:T.Vector3){
    const start=this.nearest(this.root.position), end=this.nearest(goal);
    const previous=new Map<number,number>([[start,-1]]);
    const pending=[start];
    for(let i=0;i<pending.length&&!previous.has(end);i++){
      const current=pending[i];
      for(const next of neighbors(current)){
        if(!this.allowed.has(next)||previous.has(next)||!clearPath(point(current),point(next),this.obstacles,.37)) continue;
        previous.set(next,current);
        pending.push(next);
      }
    }
    this.route=[];
    if(!previous.has(end))return;
    for(let i=end;i!==start;i=previous.get(i)!) this.route.unshift(point(i));
  }

  lure(at:T.Vector3){
    this.target.copy(at);
    this.distraction=6;
    this.mode='investigar';
    this.alert=0;
    this.pathTimer=0;
  }

  update(dt:number,time:number,player:T.Vector3,noise:number,lit:boolean){
    const p=this.root.position;
    const distance=Math.hypot(p.x-player.x,p.z-player.z);
    const canSee=distance<12&&clearPath(p,new T.Vector3(player.x,0,player.z),this.obstacles);
    this.distraction=Math.max(0,this.distraction-dt);
    this.pathTimer-=dt;
    if(this.distraction===0){
      const heard=distance<noise;
      const seen=canSee&&(distance<3.5||lit);
      this.alert=T.MathUtils.clamp(this.alert+(seen?2.4:heard?.9:-.48)*dt,0,3);
      if(seen||heard) this.target.copy(player);
      this.mode=this.alert>1.25?'perseguir':this.alert>.05?'investigar':time%21>17?'recuar':time%21>6?'patrulhar':'observar';
    }
    const speed={observar:0,patrulhar:1.05,investigar:1.85,perseguir:4.35,recuar:1.35}[this.mode];
    if(speed>0 && this.pathTimer<=0){
      this.pathTimer=this.mode==='perseguir'?.3:.65;
      if(this.mode==='patrulhar'||this.mode==='recuar'){
        const goals=[[8,-38],[-8,-31],[9,-20],[-6,-13]];
        const [x,z]=goals[this.patrol];
        if(Math.hypot(p.x-x,p.z-z)<2.4 || time%18<.7) this.patrol=(this.patrol+1)%goals.length;
        const [nx,nz]=goals[this.patrol];
        this.target.set(nx,0,nz);
      }
      this.routeTo(this.target);
    }
    const next=this.route[0];
    if(next && speed>0){
      const dx=next.x-p.x,dz=next.z-p.z,length=Math.hypot(dx,dz);
      if(length<.11)this.route.shift();
      else {
        const scale=Math.min(length,dt*speed)/length;
        if(canOccupy(p.x+dx*scale,p.z+dz*scale,this.obstacles,.34)){
          p.x+=dx*scale;
          p.z+=dz*scale;
        }
        const angle=Math.atan2(-dx,-dz);
        this.root.rotation.y+=Math.atan2(Math.sin(angle-this.root.rotation.y),Math.cos(angle-this.root.rotation.y))*Math.min(1,8*dt);
      }
    }
    p.y=groundHeight(p.x,p.z);
    this.model.animate(time,next?speed:0);
    return {caught:distance<.94&&canSee&&this.mode!=='recuar',distance,mode:this.mode};
  }
}
