import { defineConfig } from '@playwright/test';
const port=4173;
export default defineConfig({
  testDir:'tests',
  timeout:160000,
  workers:1,
  use:{
    baseURL:'http://localhost:'+port,
    viewport:{width:720,height:480},
    launchOptions:{
      executablePath:process.env.FESTER_CHROMIUM,
      args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'],
    },
  },
  webServer:{
    command:'npm run dev -- --port '+port+' --strictPort --bypass-lock',
    url:'http://localhost:'+port,
    timeout:30000,
    reuseExistingServer:!process.env.CI,
  },
});
