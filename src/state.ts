import { chapters } from './campaign';

export interface Settings {
  general:number; ambient:number; effects:number; music:number; voices:number;
  sensitivity:number; fov:number; quality:number; subtitles:boolean; motion:number; flashes:boolean;
}
export const defaults:Settings={general:.78,ambient:.68,effects:.84,music:.52,voices:.86,sensitivity:1,fov:68,quality:1,subtitles:true,motion:.65,flashes:false};
export type Checkpoint = {chapter:number; objective:number};
function read(key:string):unknown{
  try{return JSON.parse(localStorage.getItem(key)??'null')}catch{return null}
}
function write(key:string,value:unknown){
  try{localStorage.setItem(key,JSON.stringify(value));}catch{ /* The current run is still playable. */ }
}
export function settingsFromDisk(){
  const data=read('fester.settings.1');
  const result={...defaults};
  if(data&&typeof data==='object'){
    for(const key of Object.keys(defaults) as (keyof Settings)[]){
      const stored=(data as Record<string,unknown>)[key];
      const original=defaults[key];
      if(typeof original==='number'&&typeof stored==='number'&&Number.isFinite(stored)) {
        const range=key==='fov'?[55,96]:key==='sensitivity'?[.35,2]:key==='quality'?[.65,1.5]:[0,1];
        (result as unknown as Record<string,number>)[key]=Math.min(range[1],Math.max(range[0],stored));
      }else if(typeof original==='boolean'&&typeof stored==='boolean'){
        (result as unknown as Record<string,boolean>)[key]=stored;
      }
    }
  }
  return result;
}
export function saveSettings(settings:Settings){write('fester.settings.1',settings);}
export function checkpoint():Checkpoint|null{
  const data=read('fester.checkpoint.1') as Checkpoint|null;
  if(!data||!Number.isInteger(data.chapter)||!Number.isInteger(data.objective))return null;
  if(data.chapter===chapters.length&&data.objective===0)return data;
  return data.objective>=0&&data.objective<(chapters[data.chapter]?.objectives.length??0)?data:null;
}
export function saveCheckpoint(chapter:number,objective:number){
  write('fester.checkpoint.1',{chapter,objective});
}
