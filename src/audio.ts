import type { Vector3 } from 'three';
export class Sound {
  private context?:AudioContext;
  private noise?:AudioBuffer;
  private master?:GainNode;
  private ambient?:GainNode;
  private effects?:GainNode;
  private music?:GainNode;
  private voice?:GainNode;
  private dialogue?:HTMLAudioElement;
  private reverb?:ConvolverNode;
  private level=1;
  private room=.12;

  start(){
    if(this.context){void this.context.resume().catch(()=>{});return;}
    const context=new AudioContext();
    this.context=context;
    this.master=context.createGain();
    this.ambient=context.createGain();
    this.effects=context.createGain();
    this.music=context.createGain();
    this.voice=context.createGain();
    const reverb=context.createConvolver();
    this.reverb=reverb;
    const wet=context.createGain();
    wet.gain.value=.23;
    reverb.connect(wet).connect(this.master);
    this.master.connect(context.destination);
    for(const bus of [this.ambient,this.effects,this.music,this.voice]) bus.connect(this.master);
    const impulse=context.createBuffer(2,Math.floor(context.sampleRate*1.4),context.sampleRate);
    for(let ch=0;ch<2;ch++){
      const response=impulse.getChannelData(ch);
      for(let i=0;i<response.length;i++)response[i]=(Math.random()*2-1)*Math.pow(1-i/response.length,4)*.56;
    }
    reverb.buffer=impulse;
    const noise=context.createBuffer(1,context.sampleRate*3,context.sampleRate);
    const samples=noise.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    this.noise=noise;
    const wind=context.createBufferSource();
    wind.buffer=noise;
    wind.loop=true;
    const filter=context.createBiquadFilter();
    filter.type='lowpass';filter.frequency.value=290;
    const gain=context.createGain();
    gain.gain.value=.36;
    wind.connect(filter).connect(gain).connect(this.ambient);
    wind.start();
    void context.resume().catch(()=>{});
  }

  levels(master:number,ambient:number,effects:number,music:number,voices:number){
    if(!this.context)return;
    this.level=master;
    const now=this.context.currentTime;
    this.master!.gain.setTargetAtTime(master,now,.08);
    this.ambient!.gain.setTargetAtTime(ambient,now,.08);
    this.effects!.gain.setTargetAtTime(effects,now,.08);
    this.music!.gain.setTargetAtTime(music,now,.08);
    this.voice!.gain.setTargetAtTime(voices,now,.08);
  }

  speak(name:string){
    const context=this.context;
    if(!context)return;
    if(!this.dialogue){
      this.dialogue=new Audio();
      context.createMediaElementSource(this.dialogue).connect(this.voice!);
    }
    this.dialogue.src=import.meta.env.BASE_URL+'voice/'+name+'.mp3';
    void this.dialogue.play().catch(()=>{});
  }

  stopVoice(){
    this.dialogue?.pause();
  }

  space(position:Vector3,direction:Vector3,indoors:boolean){
    if(!this.context)return;
    const l=this.context.listener;
    l.positionX.value=position.x;l.positionY.value=position.y;l.positionZ.value=position.z;
    l.forwardX.value=direction.x;l.forwardY.value=direction.y;l.forwardZ.value=direction.z;
    this.room=indoors?.7:.12;
  }

  cue(kind:'step'|'radio'|'branch'|'pulka'|'rain'|'bird'|'latch'|'collapse',position?:Vector3,surface='soil',occluded=false){
    const c=this.context;
    if(!c || this.level===0)return;
    const index={step:[.22,.14,surface==='wood'?400:surface==='rock'?980:surface==='water'?690:510],radio:[.7,.15,1430],branch:[.22,.13,1800],pulka:[.88,.36,118],rain:[1.1,.13,840],bird:[.25,.046,2350],latch:[.15,.23,1120],collapse:[2.5,.53,140]}[kind];
    const [duration, volume, band]=index;
    const source=c.createBufferSource();
    source.buffer=this.noise!;
    source.playbackRate.value=.82+Math.random()*.36;
    const filter=c.createBiquadFilter();
    filter.type=kind==='pulka'||kind==='collapse'?'lowpass':'bandpass';
    filter.frequency.value=occluded?Math.min(band,280):band*(.8+Math.random()*.4);
    filter.Q.value=kind==='bird'?12:.65;
    const gain=c.createGain();
    gain.gain.setValueAtTime(.001,c.currentTime);
    gain.gain.exponentialRampToValueAtTime(volume,c.currentTime+.027);
    gain.gain.exponentialRampToValueAtTime(.001,c.currentTime+duration);
    source.connect(filter).connect(gain);
    const bus=kind==='bird'||kind==='rain'?this.ambient!:this.effects!;
    if(position){
      const pan=new PannerNode(c,{panningModel:'HRTF',distanceModel:'inverse',refDistance:1.8,rolloffFactor:.78,positionX:position.x,positionY:position.y,positionZ:position.z});
      gain.connect(pan).connect(bus);
      const send=c.createGain();
      send.gain.value=this.room;
      pan.connect(send).connect(this.reverb!);
      source.onended=()=>{pan.disconnect();send.disconnect();};
    } else gain.connect(bus);
    source.start(0,Math.random()*.35);
    source.stop(c.currentTime+duration);
  }

  tension(){
    const c=this.context;
    if(!c)return;
    const gain=c.createGain();
    gain.gain.setValueAtTime(.001,c.currentTime);
    gain.gain.exponentialRampToValueAtTime(.12,c.currentTime+.8);
    gain.gain.exponentialRampToValueAtTime(.001,c.currentTime+4);
    gain.connect(this.music!);
    for(const frequency of [49,73.4,77.1]){
      const voice=c.createOscillator();
      voice.type='sine';voice.frequency.value=frequency;
      voice.connect(gain);voice.start();voice.stop(c.currentTime+4);
    }
  }
}
