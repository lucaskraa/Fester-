import * as T from 'three';
import './style.css';
import { chapters, type Chapter } from './campaign';
import { Sound } from './audio';
import { voiced } from './voice';
import { Player } from './player';
import { Pulka } from './pulka';
import { canOccupy, clearPath, makeWorld } from './world';
import { checkpoint, saveCheckpoint, saveSettings, settingsFromDisk, type Settings } from './state';

const get=<E extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as E;
const menu=get('menu'), overlay=get('overlay'), hud=get('hud');
const body=get('body'), actions=get('actions');
const scene=new T.Scene();
const settings=settingsFromDisk();
const camera=new T.PerspectiveCamera(settings.fov,innerWidth/innerHeight,.06,100);
scene.add(camera);
const torch=new T.SpotLight(0xfce2a7,62,23,.49,.72,1.65);
torch.position.set(.16,-.16,.03);
torch.target.position.set(0,0,-9);
camera.add(torch,torch.target);
const player=new Player();
const sound=new Sound();
let renderer:T.WebGLRenderer;
try {
  renderer=new T.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
} catch {
  get('stage').textContent='FESTER precisa de WebGL 2. Ative a aceleração gráfica e recarregue a página.';
  menu.hidden=true;
  throw new Error('WebGL 2 indisponível');
}
renderer.outputColorSpace=T.SRGBColorSpace;
renderer.toneMapping=T.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.02;
get('stage').append(renderer.domElement);
const menuArt=document.createElement('div');
menuArt.id='menu-art';
menuArt.setAttribute('aria-hidden','true');
get('stage').append(menuArt);
function resize(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65)*settings.quality);
  menuArt.style.animationPlayState=settings.motion===0?'paused':'running';
  renderer.setSize(innerWidth,innerHeight);
  camera.aspect=innerWidth/innerHeight;
  camera.fov=settings.fov;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize',resize);
resize();

let world:ReturnType<typeof makeWorld>;
let chapter:Chapter;
let chapterIndex=0, objectiveIndex=0;
let pulka:Pulka|undefined;
let mode:'menu'|'play'|'panel'='menu';
let activeRun=false;
let elapsed=0, foot=0, nextAmbient=2, nextThreat=0, nextRadio=0;
let subtitleUntil=0;
let playbook:string[]=[];
let last=performance.now();
let pointerRequested=false;
let hadPointer=false;
let suppressPause=false;
let ending=false;
const direction=new T.Vector3();
const lurePoint=new T.Vector3();
let lureTime=-Infinity;

function unload(){
  if(!world)return;
  scene.remove(world.world);
  const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>();
  world.world.traverse(object=>{
    if(object instanceof T.Mesh){
      geometries.add(object.geometry);
      for(const material of Array.isArray(object.material)?object.material:[object.material]) materials.add(material);
    }
    if(object instanceof T.InstancedMesh) object.dispose();
  });
  geometries.forEach(g=>g.dispose());
  materials.forEach(m=>m.dispose());
}
function load(index:number,objective:number,isMenu=false){
  unload();
  chapterIndex=index;objectiveIndex=objective;chapter=chapters[index];
  world=makeWorld(scene,isMenu?{...chapters[1],night:true}:chapter,index);
  pulka=chapter.threat===undefined||isMenu?undefined:new Pulka(world.obstacles,index!==2);
  if(pulka)world.world.add(pulka.root);
  elapsed=0;foot=0;nextAmbient=2;nextThreat=0;nextRadio=0;lureTime=-Infinity;
  playbook=chapter.objectives.slice(0,objective).map(o=>o.line);
  const previous=chapter.objectives[objective-1]?.at;
  const x=previous?.[0]??0,z=previous?.[1]??0;
  const spawn=[[x,z+.8],[x+.8,z],[x,z-.8],[x-.8,z]].find(([sx,sz])=>canOccupy(sx,sz,world.obstacles));
  const next=chapter.objectives[objective]?.at;
  const [sx,sz]=spawn??[0,0];
  player.reset(sx,sz,next?Math.atan2(sx-next[0],sz-next[1]):0);
  player.locked=index===4&&objective===0&&!isMenu;
  player.light=chapter.night&&!(index===4&&objective<2);
  get('objective').textContent=isMenu?'':chapter.objectives[objective]?.title??'';
  get('prompt').textContent='';
  if(!isMenu)subtitle(chapter.entry,6);
  if(isMenu){
    scene.background=new T.Color(0x344642);
    scene.fog=new T.FogExp2(0x344642,.065);
  }
}

function subtitle(line:string,duration=5){
  get('subtitle').textContent=settings.subtitles?line:'';
  subtitleUntil=elapsed+duration;
}
function button(label:string,handler:()=>void){
  const element=document.createElement('button');
  element.textContent=label;
  element.addEventListener('click',handler);
  actions.append(element);
}
function paragraph(text:string){
  const element=document.createElement('p');
  element.textContent=text;
  body.append(element);
}
function hidePointer(){
  player.keys.clear();
  if(document.pointerLockElement){
    suppressPause=true;
    document.exitPointerLock();
  }
}
function showPanel(title:string){
  hidePointer();
  mode='panel';menu.hidden=true;hud.hidden=true;overlay.hidden=false;
  get('heading').textContent=title;
  body.replaceChildren();actions.replaceChildren();
  overlay.tabIndex=-1;overlay.focus();
}
function backToMenu(){
  hidePointer();
  sound.stopVoice();
  activeRun=false;ending=false;
  mode='menu';overlay.hidden=true;hud.hidden=true;menu.hidden=false;
  get('continue').hidden=!checkpoint();
  torch.visible=false;
  load(0,0,true);
}
function soundLevels(){
  sound.levels(settings.general,settings.ambient,settings.effects,settings.music,settings.voices);
}
function speak(name:string){
  if(voiced.has(name))sound.speak(name);
}
function play(lock=true){
  mode='play';menu.hidden=true;overlay.hidden=true;hud.hidden=false;
  activeRun=true;sound.start();soundLevels();
  if(lock)requestPointer();
}
function requestPointer(){
  if(pointerRequested||document.pointerLockElement||!renderer.domElement.requestPointerLock)return;
  pointerRequested=true;
  try {
    const result=renderer.domElement.requestPointerLock();
    if(result)void result.catch(()=>{}).finally(()=>{pointerRequested=false});
    else setTimeout(()=>{pointerRequested=false},500);
  } catch {pointerRequested=false;}
}
function brief(index:number){
  if(index>=chapters.length){epilogue();return;}
  const item=chapters[index];
  sound.stopVoice();
  showPanel(item.name);
  paragraph(item.setting);
  paragraph(item.entry);
  button('Entrar na sequência',()=>{load(index,0);saveCheckpoint(index,0);play();speak('c'+index);});
}
function prologue(){
  activeRun=false;ending=false;
  sound.start();soundLevels();
  sound.cue('rain');sound.cue('radio');
  showPanel('Prólogo · A última gravação');
  speak('prologue');
  paragraph('Fita de campo, 1978. Chove no acampamento. A equipe discute o que viu na abertura.');
  paragraph('Técnico · Desliga o rádio. A voz está vindo de dentro da terra.');
  paragraph('Voz no rádio · De dentro da terra.');
  button('Avançar para 2004',()=>brief(0));
  button('Voltar ao menu',backToMenu);
}
function credits(){
  sound.stopVoice();
  showPanel('Créditos');
  paragraph('FESTER — A terra que apodrece');
  paragraph('Conceito, universo e referência visual de Pulka · lucaskraa');
  paragraph('Implementação de desenvolvimento · Codex');
  paragraph('Ambientes, malhas e áudio procedural criados para esta edição. Dublagem de desenvolvimento com vozes sintéticas em português brasileiro.');
  button('Voltar ao menu',backToMenu);
}
function epilogue(){
  ending=true;saveCheckpoint(chapters.length,0);
  showPanel('Epílogo · O relatório');
  speak('epilogue');
  paragraph('Semanas depois, Joana entrega as fitas recuperadas e denuncia a alteração dos limites do território. Miguel e Pulka morreram no colapso. A passagem permanece soterrada.');
  paragraph('Última gravação de Miguel · O papel só serve se alguém puder conferir o que está escrito.');
  paragraph('No acampamento abandonado, a chuva apaga as marcas da equipe.');
  button('Ver créditos',credits);
}
function resumeCheckpoint(){
  const save=checkpoint();
  if(!save)return;
  ending=false;
  if(save.chapter===chapters.length){epilogue();return;}
  load(save.chapter,save.objective);play();
}
function pause(caught=false){
  sound.stopVoice();
  showPanel(caught?'Pulka encontrou você':'Pausa');
  if(caught)paragraph('O último registro de campo foi preservado.');
  if(!caught)button('Voltar ao jogo',()=>play());
  button('Reiniciar do último checkpoint',resumeCheckpoint);
  if(!caught)button('Configurações',()=>options(()=>pause()));
  button('Voltar ao menu',backToMenu);
}
function options(back:()=>void){
  showPanel('Configurações');
  const ranges:[keyof Settings,string,number,number,number][]=[
    ['general','Volume geral',0,1,.05],['music','Música',0,1,.05],['voices','Vozes',0,1,.05],['ambient','Ambiente',0,1,.05],
    ['effects','Efeitos sonoros',0,1,.05],['sensitivity','Sensibilidade do mouse',.35,2,.05],
    ['fov','Campo de visão',55,96,1],['quality','Qualidade gráfica',.65,1.5,.05],['motion','Movimentos de câmera',0,1,.05],
  ];
  for(const [key,label,min,max,step] of ranges){
    const row=document.createElement('label'), field=document.createElement('input');
    row.textContent=label;
    field.type='range';field.min=String(min);field.max=String(max);field.step=String(step);field.value=String(settings[key]);
    field.addEventListener('input',()=>{
      (settings as unknown as Record<string,number>)[key]=field.valueAsNumber;
      saveSettings(settings);resize();soundLevels();
    });
    row.append(field);body.append(row);
  }
  for(const [key,label] of [['subtitles','Legendas'],['flashes','Reduzir flashes']] as const){
    const row=document.createElement('label'), field=document.createElement('input');
    field.type='checkbox';field.checked=key==='subtitles'?settings.subtitles:!settings.flashes;
    row.textContent=label;
    field.addEventListener('change',()=>{settings[key]=key==='subtitles'?field.checked:!field.checked;saveSettings(settings);});
    row.append(field);body.append(row);
  }
  paragraph('WASD para andar, Shift para correr, Ctrl ou C para agachar, Q/Z para inclinar, X para conter a respiração. Mouse ou setas para olhar. E para interagir.');
  button('Voltar',back);
}
function notebook(){
  showPanel('Caderno de campo');
  const current=chapter.objectives[objectiveIndex];
  if(current){
    const [x,z]=current.at;
    paragraph(chapter.setting+' · '+current.title);
    paragraph('Croqui: '+Math.round(Math.abs(x-player.position.x))+' m '+(x>=player.position.x?'a leste':'a oeste')+' e '+Math.round(Math.abs(z-player.position.z))+' m '+(z<=player.position.z?'ao norte':'ao sul')+'.');
  }
  for(const line of playbook)paragraph(line);
  button('Fechar caderno',()=>play());
}
function targetDistance(){
  return world.targets[objectiveIndex]?.position.distanceTo(new T.Vector3(player.position.x,world.targets[objectiveIndex]?.position.y,player.position.z))??Infinity;
}
function completeObjective(){
  const current=chapter.objectives[objectiveIndex];
  if(!current)return;
  sound.cue(chapterIndex===5&&current.name==='Comporta danificada'?'collapse':current.prop==='radio'?'radio':'latch',world.targets[objectiveIndex].position);
  if(chapterIndex===5&&current.prop==='radio')pulka?.lure(world.targets[objectiveIndex].position);
  playbook.push(current.line);
  showPanel(current.name);
  speak('o'+chapterIndex+'-'+objectiveIndex);
  paragraph(current.line);
  objectiveIndex++;
  const next=chapter.objectives[objectiveIndex];
  if(next){
    saveCheckpoint(chapterIndex,objectiveIndex);
    if(chapterIndex===4&&objectiveIndex>=1)player.locked=false;
    if(chapterIndex===4&&objectiveIndex===2)player.light=true;
    get('objective').textContent=next.title;
    button('Retomar a exploração',()=>{play();subtitle(current.line);});
  }else {
    saveCheckpoint(chapterIndex+1,0);
    button(chapterIndex===5?'Abrir o relatório':'Prosseguir',()=>brief(chapterIndex+1));
  }
}
function interact(){
  if(targetDistance()>2.25)return;
  const current=chapter.objectives[objectiveIndex];
  const target=world.targets[objectiveIndex].position;
  if(!clearPath(player.position,target,world.obstacles))return;
  if(!current.choices){completeObjective();return;}
  showPanel(current.name);
  paragraph('O que os registros indicam?');
  current.choices.forEach((choice,index)=>button(choice,()=>{
    if(index===current.answer){completeObjective();return;}
    body.replaceChildren();paragraph('A hipótese entra em conflito com o caderno. Releia o registro antes de tentar outra vez.');
  }));
  button('Consultar caderno',notebook);
  button('Retomar a exploração',()=>play());
}
get('new').addEventListener('click',prologue);
get('continue').addEventListener('click',resumeCheckpoint);
get('settings').addEventListener('click',()=>options(backToMenu));
get('credits').addEventListener('click',credits);
renderer.domElement.addEventListener('click',()=>{if(mode==='play')requestPointer();});
document.addEventListener('pointerlockchange',()=>{
  if(document.pointerLockElement){hadPointer=true;return;}
  if(suppressPause){suppressPause=false;return;}
  if(mode==='play'&&hadPointer)pause();
});
document.addEventListener('mousemove',event=>{
  if(mode==='play'&&document.pointerLockElement===renderer.domElement)player.look(event.movementX,event.movementY,settings.sensitivity);
});
window.addEventListener('blur',()=>{player.keys.clear();});
window.addEventListener('keydown',event=>{
  if(mode!=='play'||ending||!activeRun)return;
  if(event.code.startsWith('Arrow'))event.preventDefault();
  player.keys.add(event.code);
  if(event.repeat)return;
  if(event.code==='Escape'){pause();return;}
  if(event.code==='KeyE')interact();
  if(event.code==='KeyM')notebook();
  if(player.locked||(chapterIndex===4&&objectiveIndex<2))return;
  if(event.code==='KeyF'){player.light=!player.light;sound.cue('latch');}
  if(event.code==='KeyR'){player.radio=!player.radio;sound.cue('radio');}
  if(event.code==='KeyG'&&elapsed-lureTime>4){
    camera.getWorldDirection(direction);
    lurePoint.copy(player.position);
    for(let i=.5;i<=7;i+=.5){
      const x=player.position.x+direction.x*i,z=player.position.z+direction.z*i;
      if(!canOccupy(x,z,world.obstacles,.1))break;
      lurePoint.set(x,.3,z);
    }
    lureTime=elapsed;
    pulka?.lure(lurePoint);
    sound.cue('branch',lurePoint);
  }
});
window.addEventListener('keyup',event=>{player.keys.delete(event.code);});

function update(dt:number){
  elapsed+=dt;
  const result=player.update(dt,camera,world.obstacles,settings,world.river,chapter.biome==='cave');
  camera.getWorldDirection(direction);
  sound.space(camera.position,direction,chapter.biome==='station'||chapter.biome==='cave');
  torch.visible=player.light;
  torch.intensity=settings.flashes?61+Math.sin(elapsed*19)*2:62;
  foot+=result.travel;
  if(foot>(result.run?.97:1.13)){foot=0;sound.cue('step',undefined,result.surface);}
  if(elapsed>nextAmbient){
    nextAmbient=elapsed+2+Math.random()*5;
    lurePoint.set(player.position.x+(Math.random()-.5)*16,2,player.position.z-5-Math.random()*6);
    sound.cue(chapter.biome==='station'?'rain':chapter.night?'branch':'bird',lurePoint);
    if(chapterIndex===0&&objectiveIndex===3)subtitle('Três batidas. Uma pausa. Depois, mais perto.',3);
  }
  if(player.radio&&elapsed>nextRadio){
    nextRadio=elapsed+2.1;sound.cue('radio');
    if(chapterIndex>=2&&chapterIndex<=4)subtitle('Rádio · Elias: Espera por mim na margem.',2.5);
  }
  if(pulka&&objectiveIndex>=(chapter.threat??Infinity)){
    pulka.root.visible=true;
    const reaction=pulka.update(dt,elapsed,player.position,result.noise,player.light);
    if(reaction.distance<10&&elapsed>nextThreat){
      nextThreat=elapsed+3.1;
      sound.cue('pulka',pulka.root.position,'soil',!clearPath(pulka.root.position,player.position,world.obstacles));
      if(reaction.mode==='perseguir')sound.tension();
    }
    if(reaction.caught){pause(true);return;}
  }
  if(elapsed>subtitleUntil)get('subtitle').textContent='';
  const current=chapter.objectives[objectiveIndex];
  if(!current)return;
  const [x,z]=current.at;
  const distance=targetDistance();
  const bearing=Math.atan2(x-player.position.x,-(z-player.position.z));
  const difference=bearing+player.yaw;
  const arrow=['↑','↗','→','↘','↓','↙','←','↖'][((Math.round(difference/(Math.PI/4))%8)+8)%8];
  get('compass').textContent=arrow+' '+Math.round(distance)+' m';
  const near=distance<2.25&&clearPath(player.position,world.targets[objectiveIndex].position,world.obstacles);
  get('prompt').textContent=near?'E · '+current.name:'';
}

backToMenu();
renderer.setAnimationLoop(time=>{
  const dt=Math.max(0,Math.min(.045,(time-last)/1000));last=time;
  if(mode==='play')update(dt);
  menuArt.hidden=mode!=='menu';
  if(mode==='menu'){
    const phase=performance.now()*.00016;
    camera.position.set(3.4+Math.sin(phase)*1.1,1.8,.7);
    camera.lookAt(2.5,1.47,-25);
  }
  renderer.render(scene,camera);
});
