import * as T from 'three';
import type { Chapter, Objective } from './campaign';
import { block, makePerson, tube } from './models';
import { pigment } from './pigment';

export const bounds = {left:-13,right:13,front:3,back:-42};
interface Obstacle {x:number; z:number; w:number; d:number}
const brown = 0x463c2d;
const waterMaterial = new T.MeshStandardMaterial({color:0x213e3d,roughness:.29,metalness:.35});

export function groundHeight(x:number,z:number) {
  return Math.sin(z*.28+x*.42)*.13 + Math.cos(x*.63-z*.13)*.09;
}

export function makeWorld(scene:T.Scene, chapter:Chapter, index:number) {
  const world = new T.Group();
  scene.add(world);
  const obstacles:Obstacle[]=[];
  const cavern = chapter.biome==='cave';
  const station = chapter.biome==='station';
  const river = chapter.biome==='river';
  let seed = 518 + (station||cavern ? index : 0);
  const random = () => {
    seed = (Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  };
  const color = new T.Color();
  const mat = (value:T.ColorRepresentation) => new T.MeshStandardMaterial({color:value,roughness:1});
  const bark = mat(0x645542);
  function box(x:number,z:number,w:number,h:number,d:number,shade:number=T.Color.NAMES.darkolivegreen,y=h/2+groundHeight(x,z),solid=true) {
    const mesh=block(w,h,d,shade);
    mesh.position.set(x,y,z);
    world.add(mesh);
    if(solid) obstacles.push({x,z,w,d});
    return mesh;
  }
  function safe(x:number,z:number,r:number) {
    return (Math.abs(x)<2 && z>-5) || chapter.objectives.some(o=>Math.hypot(x-o.at[0],z-o.at[1])<r);
  }
  const terrain = new T.PlaneGeometry(54,75,85,100);
  terrain.rotateX(-Math.PI/2);
  terrain.translate(0,0,-18);
  const position=terrain.attributes.position;
  const colors=[];
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i);
    position.setY(i,groundHeight(x,z));
    const noise = Math.sin(x*1.1+z*.7)*Math.cos(z*.47)+Math.sin(x*4-z*2)*.28;
    const route = Math.abs(x+Math.sin(z*.22)*2)<2.25;
    color.set(cavern?0x49443c:route?0x685a42:0x39452d);
    color.multiplyScalar(.72 + random()*.34 + noise*.16);
    colors.push(color.r,color.g,color.b);
  }
  terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  terrain.computeVertexNormals();
  world.add(new T.Mesh(terrain,pigment(new T.MeshStandardMaterial({vertexColors:true,roughness:1}),.48,2)));
  function instance(geometry:T.BufferGeometry, count:number, spread:(i:number)=>[number,number,number,number,number,number,number], shades:number[], streak=1) {
    const mesh=new T.InstancedMesh(geometry,pigment(mat(0xffffff),.47,streak),count);
    const transform=new T.Object3D();
    for(let i=0;i<count;i++){
      const [x,y,z,sx,sy,sz,rotation]=spread(i);
      transform.position.set(x,y,z);
      transform.scale.set(sx,sy,sz);
      transform.rotation.set(0,rotation,0);
      transform.updateMatrix();
      mesh.setMatrixAt(i,transform.matrix);
      mesh.setColorAt(i,color.set(shades[i%shades.length]).multiplyScalar(.82+random()*.35));
    }
    world.add(mesh);
  }
  if(!cavern && !station){
    const trees: number[][]=[];
    for(let i=0;i<230;i++){
      const x=(random()-.5)*53,z=4-random()*57;
      if(safe(x,z,2.9)||Math.abs(x+Math.sin(z*.22)*2)<1.55||(river&&z>-12)) continue;
      const h=3+random()*8,r=.12+random()*.49;
      trees.push([x,z,h,r]);
      if(x>bounds.left && x<bounds.right && z>bounds.back) obstacles.push({x,z,w:r*1.4,d:r*1.4});
    }
    instance(new T.CylinderGeometry(.42,1,1,7),trees.length,i=>{
      const [x,z,h,r]=trees[i];
      return [x,h/2,z,r,h,r,random()*6];
    },[0x4b4933,0x725c49,0x424434,0x555346],.22);
    instance(new T.IcosahedronGeometry(1,1),trees.length*3,i=>{
      const [x,z,h]=trees[Math.floor(i/3)], scale=1+random()*1.48;
      return [x+(random()-.5)*2,h*.81+random()*2,z+(random()-.5)*2,scale,scale*.53,scale,random()*6];
    },[0x303f2a,0x465139,0x566247,0x3f5544]);
    for(const [x,z,h,r] of trees.slice(0,50)){
      if(Math.abs(x)>16) continue;
      for(let j=0;j<3;j++){
        const angle=random()*6.28;
        const dx=Math.cos(angle)*r*2.8, dz=Math.sin(angle)*r*2.8;
        const root=tube([[x,.45,z],[x+dx*.5,.18,z+dz*.5],[x+dx,.045,z+dz]],r*.16,bark);
        world.add(root);
      }
      const branch=tube([[x,h*.58,z],[x+.65,h*.74,z+.3],[x+1.4,h*.85,z+.5]],r*.26,bark);
      world.add(branch);
    }
    const leaves=new T.BufferGeometry();
    const frond=[0,0,0, -.5,.24,0, 0,.59,1.9, .52,.24,0, 0,1,3.5];
    leaves.setAttribute('position',new T.Float32BufferAttribute(frond,3));
    leaves.setIndex([0,2,1,0,3,2,1,2,4,2,3,4,0,1,2,0,2,3,1,4,2,2,4,3]);
    leaves.computeVertexNormals();
    instance(leaves,2700,()=>{
      const x=(random()-.5)*49,z=(river?-12:4)-random()*52;
      const size=Math.abs(x+Math.sin(z*.22)*2)<2?.17:.75;
      return [x,groundHeight(x,z)+size*.22,z,(.2+random()*.5)*size,(.6+random())*size,.12*size,random()*6];
    },[0x475137,0x576747,0x2c4932,0x797a4a]);
  }
  if(river){
    box(0,1.5,37,.08,27,0x254742,.18,false).material=waterMaterial.clone();
    box(0,-2,3.1,.31,9,0x674832,.42,false);
    for(const x of [-1.5,1.5]) box(x,-2,.11,.54,8.8,0x3d3226,.65,true);
    for(let z=-10;z<2;z+=.44) box(0,z,2.9,.076,.42,0x504233,.58,false);
    for(let x=-9;x<=7;x+=8){
      box(x,-17,5,2.4,3.6,0x544332,1.2,true);
      const roof=box(x,-17,5.5,.12,4.2,0x352e25,2.55,false);
      roof.rotation.x=.09;
    }
    for(const x of [-7,6]){
      const tent=new T.Mesh(new T.CylinderGeometry(0,2.2,1.9,4),mat(x<0?0x69684c:0x9a865e));
      tent.position.set(x,.99,-27.2);tent.rotation.y=Math.PI/4;world.add(tent);
      obstacles.push({x,z:-27.2,w:2.2,d:2.2});
    }
  }
  if(station){
    for(const x of [-12,12]) box(x,-20,.45,3.3,43,0x544538);
    box(0,-41,24,3.3,.5,0x574c3d);
    for(let z=-5;z>-41;z-=9){
      box(-8.5,z,6.9,3,.4,0x534a3d);
      box(7.8,z-3,7.5,3,.4,0x655747);
      if(z>-34) box(Math.sin(z)*3,z-3,2.8,1.4,1.8,0x413d34);
      box(-10,z-2,2.5,.1,3.8,0x333a32,.15,false);
      box(9,z-5,2,1,1.8,0x6e634c);
    }
    for(let x=-11.5;x<12;x+=.38) box(x,-20,.36,.045,40,0x574c3d,.15,false);
  }
  if(cavern){
    instance(new T.IcosahedronGeometry(1,1),165,()=>{
      const edge=(random()>.5?1:-1)*(12+random()*3);
      const ceiling = random()<.45;
      return [ceiling?(random()-.5)*27:edge,ceiling?4+random()*3:random()*3,-random()*44,1+random()*3,.8+random()*2,1+random()*3,random()*6];
    },[0x45403b,0x504737,0x524d45,0x6e6351]);
    for(let i=0;i<20;i++){
      const x=(random()-.5)*22,z=-random()*39, radius=.4+random();
      if(safe(x,z,2.4))continue;
      const rock=new T.Mesh(new T.DodecahedronGeometry(radius,0),mat(0x605748));
      rock.scale.y=1.25;rock.position.set(x,radius*.7,z);world.add(rock);
      obstacles.push({x,z,w:radius*1.65,d:radius*1.65});
    }
    box(0,-30,23,.025,14,0x273b39,.12,false).material=waterMaterial.clone();
    for(const x of [-2,2]) box(x,-33,.11,.12,15,0x584a3a,.23,false);
  }
  for(let i=0;i<5;i++){
    const x=(i%2===0?1:-1)*(4+i%3*2),z=-7-i*7;
    const light=new T.PointLight(chapter.night?0xe89a53:0xf9cf8b,chapter.night?31:18,14,2);
    light.position.set(x,1.65,z);
    if(station||river||cavern) world.add(light);
  }
  const targets=chapter.objectives.map(objective=>{
    const visual=makeProp(objective);
    const [x,z]=objective.at;
    visual.position.set(x,groundHeight(x,z)+(river&&z>-12?.63:station?.18:.04),z);
    world.add(visual);
    return visual;
  });
  const sky=chapter.night?0x253444:0xbbad88;
  scene.background=new T.Color(sky);
  scene.fog=new T.FogExp2(sky,cavern?.075:station?.074:.044);
  const hemi=new T.HemisphereLight(chapter.night?0x99b5cd:0xeee3ba,0x64472e,chapter.night?1.08:2.8);
  const key=new T.DirectionalLight(chapter.night?0x94b4c9:0xffe0a2, chapter.night?.54:2.1);
  key.position.set(-7,14,-27);
  world.add(hemi,key);
  return {world,targets,obstacles,river};
}

function makeProp(objective:Objective){
  if(objective.prop==='person') return makePerson();
  const group=new T.Group();
  function piece(w:number,h:number,d:number,color:number,x:number,y:number,z:number){
    const mesh=block(w,h,d,color);
    mesh.position.set(x,y,z);
    group.add(mesh);
    return mesh;
  }
  switch(objective.prop){
    case 'crate':
      piece(.86,.61,.58,0x63513a,0,.31,0);
      for(const x of [-.27,.27]) piece(.07,.66,.62,0x282e25,x,.33,0);
      piece(.19,.13,.046,0x9f8d61,0,.5,.31);
      break;
    case 'radio':
      piece(.54,.58,.36,brown,0,.29,0);
      piece(.37,.23,.22,0x222822,0,.7,0);
      piece(.12,.06,.028,0xa9a06b,-.09,.72,.12);
      piece(.018,.34,.018,0xa9a392,.14,.95,.045);
      break;
    case 'paper':
      piece(.69,.64,.51,brown,0,.32,0);
      piece(.42,.032,.31,0xc4b686,0,.66,0);
      for(let i=0;i<5;i++) piece(.28,.003,.009,0x534836,0,.678,i*.047-.095);
      break;
    case 'stake':
      piece(.13,1.05,.13,0x79674c,0,.525,0);
      piece(.16,.16,.16,0xa45b3b,0,.86,0);
      break;
    case 'door':
      for(const x of [-.6,.6]) piece(.16,2.14,.21,brown,x,1.07,0);
      piece(1.36,.17,.22,brown,0,2.12,0);
      piece(.71,1.79,.09,0x655c47,-.2,.94,-.20).rotation.y=-.58;
      break;
    case 'lever':
      piece(.65,.68,.55,0x545848,0,.34,0);
      piece(.055,.42,.052,0xa09a81,0,.79,0).rotation.z=-.42;
      piece(.18,.09,.09,0xa45b3b,.09,.97,0);
      break;
    case 'lantern':
      piece(.18,.23,.18,0xa77840,0,.83,0);
      piece(.3,.71,.25,brown,0,.35,0);
      const light = new T.PointLight(0xe8a759,7,5);
      light.position.y=1;
      group.add(light);
      break;
  }
  return group;
}

export function canOccupy(x:number,z:number,obstacles:Obstacle[],radius=.25){
  return x>=bounds.left+radius && x<=bounds.right-radius && z>=bounds.back+radius && z<=bounds.front-radius
    && obstacles.every(o=>Math.abs(x-o.x)>o.w/2+radius||Math.abs(z-o.z)>o.d/2+radius);
}
export type Colliders = Parameters<typeof canOccupy>[2];

export function clearPath(a:T.Vector3,b:T.Vector3, obstacles:Colliders,radius=.06){
  const steps=Math.max(1,Math.ceil(a.distanceTo(b)*5));
  for(let i=1;i<=steps;i++){
    if(!canOccupy(T.MathUtils.lerp(a.x,b.x,i/steps),T.MathUtils.lerp(a.z,b.z,i/steps),obstacles,radius)) return false;
  }
  return true;
}
