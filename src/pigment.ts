import * as T from 'three';

export function pigment(material:T.MeshStandardMaterial, strength=.24, streak=1){
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vPigmentPosition;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvPigmentPosition=position;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vPigmentPosition;
      float pigmentHash(vec3 p){
        return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);
      }
      float pigmentNoise(vec3 p){
        vec3 i=floor(p);
        vec3 f=fract(p);
        f=f*f*(3.0-2.0*f);
        float a=mix(pigmentHash(i),pigmentHash(i+vec3(1,0,0)),f.x);
        float b=mix(pigmentHash(i+vec3(0,1,0)),pigmentHash(i+vec3(1,1,0)),f.x);
        float c=mix(pigmentHash(i+vec3(0,0,1)),pigmentHash(i+vec3(1,0,1)),f.x);
        float d=mix(pigmentHash(i+vec3(0,1,1)),pigmentHash(i+vec3(1,1,1)),f.x);
        return mix(mix(a,b,f.y),mix(c,d,f.y),f.z);
      }`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 grainPosition=vPigmentPosition*vec3(4.0,${streak.toFixed(2)},4.0);
        float wash=pigmentNoise(grainPosition);
        float granule=pigmentNoise(grainPosition*21.0);
        float seam=smoothstep(0.67,0.84,wash);
        diffuseColor.rgb*=1.0+${strength.toFixed(2)}*(wash+0.32*granule-0.55-0.47*seam);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(0.83,0.96,0.87),seam*0.53);`);
  };
  material.customProgramCacheKey=()=> 'pigment-'+strength+'-'+streak;
  return material;
}
