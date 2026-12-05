import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const destination = new URL('../pages/', import.meta.url);
await rm(destination,{recursive:true,force:true});
await mkdir(destination,{recursive:true});
await cp(new URL('../dist/',import.meta.url),destination,{recursive:true});
await writeFile(new URL('../.nojekyll',import.meta.url),'');
