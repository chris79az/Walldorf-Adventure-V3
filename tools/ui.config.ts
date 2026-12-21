import {defineConfig} from '@playwright/test'
export default defineConfig({
  testDir:'../tests',testMatch:'ui.spec.ts',workers:1,timeout:14000,
  use:{baseURL:'http://127.0.0.1:4367',browserName:'webkit'},
  webServer:{command:'npm run ui:preview -- --host 127.0.0.1 --port 4367 --strictPort',url:'http://127.0.0.1:4367',reuseExistingServer:false},
  projects:[{name:'iPhone',use:{viewport:{width:390,height:844},hasTouch:true,isMobile:true}},
    {name:'Laptop',use:{viewport:{width:1366,height:768}}}]
})
