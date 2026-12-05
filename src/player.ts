import * as T from 'three';
import { canOccupy, groundHeight, type Colliders } from './world';
import type { Settings } from './state';

export class Player {
  readonly position = new T.Vector3();
  private velocity = new T.Vector2();
  private distance = 0;
  private eye = 1.64;
  yaw=0;
  pitch=0;
  light=true;
  radio=false;
  locked=false;
  readonly keys=new Set<string>();

  reset(x:number,z:number,yaw=0){
    this.position.set(x,0,z);
    this.velocity.set(0,0);
    this.yaw=yaw;this.pitch=0;this.distance=0;this.eye=1.64;
    this.light=true;this.radio=false;this.locked=false;this.keys.clear();
  }
  look(x:number,y:number,sensitivity:number){
    this.yaw-=x*.0021*sensitivity;
    this.pitch=T.MathUtils.clamp(this.pitch-y*.0021*sensitivity,-1.42,1.42);
  }
  update(dt:number,camera:T.PerspectiveCamera, obstacles:Colliders, settings:Settings, river:boolean,cave:boolean){
    const has=(key:string)=>this.keys.has(key);
    this.look((Number(has('ArrowRight'))-Number(has('ArrowLeft')))*dt*680,(Number(has('ArrowDown'))-Number(has('ArrowUp')))*dt*465,settings.sensitivity);
    const stealth=has('ControlLeft')||has('ControlRight')||has('KeyC');
    const breath=has('KeyX');
    const run=!stealth&&(has('ShiftLeft')||has('ShiftRight'));
    const pace=stealth?1.5:run?5.15:2.85;
    const move=new T.Vector2(Number(has('KeyD'))-Number(has('KeyA')),Number(has('KeyS'))-Number(has('KeyW'))).normalize().multiplyScalar(this.locked?0:pace);
    move.rotateAround(new T.Vector2(),-this.yaw);
    this.velocity.lerp(move,1-Math.exp(-dt*(move.lengthSq()>0?10:14)));
    const p=this.position;
    const dx=this.velocity.x*dt,dz=this.velocity.y*dt;
    const oldX=p.x,oldZ=p.z;
    if(canOccupy(p.x+dx,p.z,obstacles))p.x+=dx;
    if(canOccupy(p.x,p.z+dz,obstacles))p.z+=dz;
    const travel=Math.hypot(p.x-oldX,p.z-oldZ);
    this.distance+=travel;
    const plank=river&&p.z>-12&&Math.abs(p.x)<1.64;
    const surface=plank?'wood':river&&p.z>-12||cave&&p.z<-23?'water':cave?'rock':'soil';
    p.y=groundHeight(p.x,p.z)+(plank?.6:0);
    this.eye=T.MathUtils.lerp(this.eye,this.locked?.47:stealth?1.01:1.64,1-Math.exp(-dt*8));
    const lean=(Number(has('KeyQ'))-Number(has('KeyZ')))*.09;
    const bob=Math.sin(this.distance*8.1)*Math.min(travel/Math.max(.005,dt),3)*.012*settings.motion;
    const offset=lean*2;
    const leanX=p.x-Math.cos(this.yaw)*offset,leanZ=p.z+Math.sin(this.yaw)*offset;
    const canLean=canOccupy(leanX,leanZ,obstacles,.08);
    camera.position.set(canLean?leanX:p.x,p.y+this.eye+bob,canLean?leanZ:p.z);
    camera.rotation.set(this.pitch,this.yaw,canLean?lean:0,'YXZ');
    return {travel,noise:Math.max(this.radio?10:0,travel>.002?(run?12:stealth?2.1:5):breath?.2:1.5),surface,run};
  }
}
