import { test, expect } from '@playwright/test';
import { chapters } from '../src/campaign';

test.beforeEach(async({page})=>{
  await page.addInitScript(()=>{
    HTMLElement.prototype.requestPointerLock=()=>Promise.resolve();
    if(!localStorage.getItem('fester.settings.1')){
      localStorage.setItem('fester.settings.1',JSON.stringify({quality:.65}));
    }
  });
});

test('moves from the boat, interacts and restores a checkpoint',async({page})=>{
  const errors:Error[]=[];
  page.on('pageerror',error=>errors.push(error));
  await page.goto('/');
  const media=page.waitForResponse(response=>response.url().endsWith('/voice/prologue.mp3'));
  await page.getByRole('button',{name:'Novo jogo'}).click();
  expect((await media).ok()).toBeTruthy();
  await page.getByRole('button',{name:'Avançar para 2004'}).click();
  await page.getByRole('button',{name:'Entrar na sequência'}).click();
  await expect(page.locator('#objective')).toHaveText(chapters[0].objectives[0].title);
  await page.keyboard.down('KeyW');
  try{
    await expect(page.locator('#prompt')).toHaveText('E · Caixa de instrumentos',{timeout:45000});
  }finally{await page.keyboard.up('KeyW');}
  await page.keyboard.press('KeyE');
  await expect(page.getByRole('heading',{name:'Caixa de instrumentos'})).toBeVisible();
  await page.reload();
  await page.getByRole('button',{name:'Continuar'}).click();
  await expect(page.locator('#objective')).toHaveText(chapters[0].objectives[1].title);
  expect(errors).toEqual([]);
});

test('follows each chapter and investigation choice through the credits',async({page})=>{
  const errors:Error[]=[];
  page.on('pageerror',error=>errors.push(error));
  await page.route(/\/src\/main\.ts(?:\?|$)/,async route=>{
    const response=await route.fetch();
    const script=await response.text();
    await route.fulfill({response,body:script+`
      window.reachTargetForTest=() => {
        const target=world.targets[objectiveIndex].position;
        const spot=[[0,.9],[.9,0],[0,-.9],[-.9,0]].find(([dx,dz]) =>
          canOccupy(target.x+dx,target.z+dz,world.obstacles) &&
          clearPath(target.clone().set(target.x+dx,0,target.z+dz),target,world.obstacles));
        if(!spot)throw Error('Objective has no interaction space');
        player.position.x=target.x+spot[0];
        player.position.z=target.z+spot[1];
      };

    `});
  });
  await page.goto('/');
  await page.getByRole('button',{name:'Novo jogo'}).click();
  await page.getByRole('button',{name:'Avançar para 2004'}).click();
  for(let i=0;i<chapters.length;i++){
    const chapter=chapters[i];
    await expect(page.getByRole('heading',{name:chapter.name})).toBeVisible();
    await page.getByRole('button',{name:'Entrar na sequência'}).click();
    for(let j=0;j<chapter.objectives.length;j++){
      const objective=chapter.objectives[j];
      await expect(page.locator('#objective')).toHaveText(objective.title);
      await page.evaluate(()=>Reflect.get(window,'reachTargetForTest')());
      await page.keyboard.press('KeyE');
      await expect(page.getByRole('heading',{name:objective.name})).toBeVisible();
      if(objective.choices){
        await page.getByRole('button',{name:objective.choices[1-objective.answer!],exact:true}).click();
        await expect(page.locator('#body')).toContainText('entra em conflito');
        await page.getByRole('button',{name:objective.choices[objective.answer!],exact:true}).click();
      }
      const last=j===chapter.objectives.length-1;
      await page.getByRole('button',{name:last?(i===5?'Abrir o relatório':'Prosseguir'):'Retomar a exploração'}).click();
    }
  }
  await expect(page.getByRole('heading',{name:'Epílogo · O relatório'})).toBeVisible();
  await page.getByRole('button',{name:'Ver créditos'}).click();
  await expect(page.getByRole('heading',{name:'Créditos'})).toBeVisible();
  await page.reload();
  await page.getByRole('button',{name:'Continuar'}).click();
  await expect(page.getByRole('heading',{name:'Epílogo · O relatório'})).toBeVisible();
  expect(errors).toEqual([]);
});

test('offers recovery after capture and retains accessibility settings',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('fester.checkpoint.1',JSON.stringify({chapter:5,objective:1})));
  await page.route(/\/src\/main\.ts(?:\?|$)/,async route=>{
    const response=await route.fetch();
    await route.fulfill({response,body:(await response.text())+`
      window.encounterForTest=()=> {
        const pos=pulka.root.position;
        player.position.set(pos.x,pos.y,pos.z+.36);
      };
    `});
  });
  await page.goto('/');
  await page.getByRole('button',{name:'Configurações'}).click();
  await page.getByLabel('Reduzir flashes').uncheck();
  await page.getByRole('button',{name:'Voltar',exact:true}).click();
  await page.getByRole('button',{name:'Continuar'}).click();
  await page.evaluate(()=>Reflect.get(window,'encounterForTest')());
  await expect(page.getByRole('heading',{name:'Pulka encontrou você'})).toBeVisible();
  await page.getByRole('button',{name:'Reiniciar do último checkpoint'}).click();
  await expect(page.locator('#objective')).toHaveText(chapters[5].objectives[1].title);
  await page.reload();
  await page.getByRole('button',{name:'Configurações'}).click();
  await expect(page.getByLabel('Reduzir flashes')).not.toBeChecked();
});
