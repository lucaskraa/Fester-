import * as T from 'three';
import { pigment } from './pigment';

export function tube(points: number[][], radius: number, material: T.Material) {
  const path = new T.CatmullRomCurve3(points.map(([x,y,z]) => new T.Vector3(x,y,z)));
  return new T.Mesh(new T.TubeGeometry(path, 12, radius, 6, false), material);
}

export function block(w: number, h: number, d: number, color: T.ColorRepresentation) {
  return new T.Mesh(new T.BoxGeometry(w,h,d), new T.MeshStandardMaterial({color, roughness: .95}));
}

function organic(points: [number, number, number, number][], material: T.Material) {
  const vertices: number[] = [], indices: number[] = [];
  const sides = 12;
  for (const [y,z,rx,rz] of points) {
    for (let i=0; i<sides; i++) {
      const a = i/sides * Math.PI * 2;
      const irregular = 1 + Math.sin(a*5 + y*17)*.07;
      vertices.push(Math.cos(a)*rx*irregular,y,z+Math.sin(a)*rz*irregular);
    }
  }
  for (let j=0; j<points.length-1; j++) {
    for (let i=0; i<sides; i++) {
      const a=j*sides+i, b=j*sides+(i+1)%sides;
      indices.push(a,a+sides,b,b,a+sides,b+sides);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new T.Mesh(geometry, material);
}

export function makePulka() {
  const root = new T.Group();
  const body = new T.Group();
  root.add(body);
  const skin = pigment(new T.MeshStandardMaterial({color:0x777256,roughness:.85,side:T.DoubleSide}),.58,2.4);
  const scale = new T.MeshStandardMaterial({color:0x585242,roughness:.91});
  const rag = pigment(new T.MeshStandardMaterial({color:0x3e322b,roughness:1,side:T.DoubleSide}),.7,.9);
  const ivory = new T.MeshStandardMaterial({color:0xb9a27a,roughness:.82});
  const hair = new T.MeshStandardMaterial({color:0x282017,roughness:.96});
  body.add(organic([[.64,.16,.06,.07],[.79,.12,.31,.23],[1.12,.1,.34,.29],[1.47,-.01,.35,.29],[1.75,-.22,.24,.26],[1.82,-.32,.04,.09]],skin));
  body.add(organic([[.3,.15,.26,.25],[.61,.09,.36,.32],[.95,.07,.37,.32],[1.24,.01,.29,.23]],rag));
  const head = new T.Group();
  head.position.set(0,1.54,-.34);
  body.add(head);
  head.add(organic([[-.24,-.13,.05,.19],[-.16,-.25,.17,.37],[-.08,-.29,.18,.4],[.03,-.19,.2,.31],[.19,-.02,.179,.147],[.25,.02,.06,.065]],skin));
  const jaw = organic([[-.08,-.23,.08,.37],[0,-.25,.17,.39],[.045,-.23,.13,.35]],scale);
  jaw.position.y=-.22;
  head.add(jaw);
  for (const sign of [-1,1]) {
    const eye = new T.Mesh(new T.IcosahedronGeometry(.042), new T.MeshStandardMaterial({color:0xd4b889,emissive:0x4e3d1d}));
    eye.position.set(sign*.162,.058,-.17);
    head.add(eye);
    head.add(tube([[sign*.05,.12,-.22],[sign*.17,.107,-.17],[sign*.2,.03,-.085]],.029,scale));
    for(let i=0;i<9;i++){
      const tooth = new T.Mesh(new T.ConeGeometry(.014,.061,5),ivory);
      tooth.position.set(sign*(.15-i*.005),-.204,-.2-i*.046);
      tooth.rotation.z=Math.PI;
      head.add(tooth);
    }
    for(let i=0;i<11;i++){
      const x=sign*(.1+i*.007);
      head.add(tube([[x,.22-i*.005,.016],[x*1.6,.08,.11],[x*1.65,-.21,.14-i*.017],[x*1.3,-.52-i%3*.08,.15-i*.025]],.008+i%3*.002,hair));
    }
  }
  const legs: T.Group[] = [], arms: T.Group[] = [];
  for(const sign of [-1,1]){
    const leg = new T.Group();
    leg.position.set(sign*.23,.75,.09);
    leg.add(tube([[0,0,0],[sign*.07,-.25,-.21],[sign*.12,-.62,.02],[sign*.15,-.69,-.17]],.108,skin));
    const arm = new T.Group();
    arm.position.set(sign*.27,1.42,-.13);
    arm.add(tube([[0,0,0],[sign*.2,-.32,.1],[sign*.36,-.56,-.22],[sign*.37,-.67,-.3]],.079,skin));
    for(let i=0;i<5;i++){
      const x=sign*(.30+i*.032);
      arm.add(tube([[x,-.62,-.27],[x,-.73,-.35-i%2*.03],[x+sign*.012,-.83,-.38]],.018,skin));
      arm.add(tube([[x+sign*.012,-.82,-.38],[x+sign*.01,-.87,-.39]],.012,ivory));
    }
    body.add(leg,arm);
    legs.push(leg);
    arms.push(arm);
  }
  const tail = new T.Group();
  tail.position.set(0,.75,.21);
  body.add(tail);
  const tailMesh = organic([[-.66,1.78,.014,.028],[-.65,1.49,.046,.16],[-.61,1.2,.085,.24],[-.49,.82,.13,.32],[-.26,.37,.16,.33],[0,0,.16,.21]],skin);
  tail.add(tailMesh);
  const dorsal = [
    [1.78,-.19],[1.74,-.04],[1.62,.13],[1.46,.25],[1.31,.29],[1.15,.34],[1.0,.36],[.86,.33],
  ];
  dorsal.forEach(([y,z],i)=>{
    const spine = new T.Mesh(new T.ConeGeometry(.083-i*.004,.14+i%3*.034,5),scale);
    spine.position.set(Math.sin(i*3)*.061,y,z);
    spine.rotation.x=.65+i*.11;
    body.add(spine);
  });
  const tailRidge = [[-.11,.18],[-.23,.42],[-.38,.66],[-.49,.93],[-.55,1.2],[-.61,1.45]];
  tailRidge.forEach(([y,z],i)=>{
    const spine = new T.Mesh(new T.ConeGeometry(.066-i*.006,.135-i*.015,5),scale);
    spine.position.set(Math.cos(i*4)*.032,y,z);
    spine.rotation.x=.46;
    tail.add(spine);
  });
  for(let i=0;i<44;i++){
    const scute = new T.Mesh(new T.IcosahedronGeometry(.055,0),scale);
    const a=i*2.4, y=.84+(i%17)*.047;
    scute.position.set(Math.cos(a)*.33,y,Math.sin(a)*.25+.03);
    scute.scale.set(.8,1,.52);
    body.add(scute);
  }
  return {
    root,
    animate(time:number, speed:number){
      body.position.y=Math.sin(time*(speed>0?9:2))*(speed>0?.044:.019);
      head.rotation.y=Math.sin(time*2)*.09;
      jaw.rotation.x = .04 + Math.max(0, Math.sin(time*2.1))*.21;
      tail.rotation.y = Math.sin(time*3)*(.12+speed*.025);
      legs.forEach((leg,i)=>leg.rotation.x=Math.sin(time*9+i*Math.PI)*Math.min(.52,speed*.16));
      arms.forEach((arm,i)=>arm.rotation.x=Math.sin(time*9+(i+1)*Math.PI)*Math.min(.42,speed*.15));
    },
  };
}

export function makePerson() {
  const person = new T.Group();
  const fabric = new T.MeshStandardMaterial({color:0x596047});
  const skin = new T.MeshStandardMaterial({color:0x86573c});
  const hair = new T.MeshStandardMaterial({color:0x241e19});
  person.add(organic([[.62,0,.11,.10],[.82,0,.21,.12],[1.11,0,.21,.13],[1.39,0,.22,.12],[1.46,0,.09,.07]],fabric));
  person.add(organic([[1.37,0,.06,.06],[1.54,-.04,.083,.091],[1.63,-.015,.103,.103],[1.75,0,.074,.08],[1.78,0,.02,.02]],skin));
  person.add(organic([[1.42,.04,.09,.05],[1.59,.04,.115,.078],[1.72,.02,.11,.1],[1.79,.01,.05,.045],[1.81,.01,.002,.002]],hair));
  for(const sign of [-1,1]){
    person.add(tube([[sign*.1,.82,0],[sign*.11,.46,-.01],[sign*.12,.08,.01]],.084,fabric));
    person.add(tube([[sign*.19,1.39,0],[sign*.26,1.17,.02],[sign*.26,.99,-.02]],.071,fabric));
    person.add(tube([[sign*.26,1,-.02],[sign*.24,.91,-.06]],.044,skin));
  }
  return person;
}
