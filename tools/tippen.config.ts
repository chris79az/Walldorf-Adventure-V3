import {defineConfig} from '@playwright/test'
// Echte Tipps im Browser für jedes Kapitel. Braucht einen fertigen Bau: npm run tippen
export default defineConfig({
  testDir:'../tests',testMatch:['tippen.spec.ts','geraete.spec.ts'],workers:1,timeout:300000,reporter:'list',
  use:{baseURL:'http://127.0.0.1:4368',browserName:'chromium',channel:'chrome',hasTouch:true,
    viewport:{width:390,height:664},contextOptions:{reducedMotion:'reduce'}},
  // Das zweite ist das ganze Spiel mit Passwort, Datenbank und erfundenen Spielern.
  webServer:[{command:'npm run ui:preview -- --host 127.0.0.1 --port 4368 --strictPort',url:'http://127.0.0.1:4368',reuseExistingServer:false},
    {command:'node tools/server.mts --probe --port 4369',cwd:import.meta.dirname+'/..',url:'http://127.0.0.1:4369',reuseExistingServer:false}]
})
