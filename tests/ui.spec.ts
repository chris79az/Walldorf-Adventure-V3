import {test,expect} from '@playwright/test'
test('Original-GUI, Aufnahme, Inventar und Ortswechsel',async({page,isMobile},info)=>{
  page.on('pageerror',e=>console.error(e.message))
  await page.goto('/')
  const act=async(name:string)=>{
    const b=page.getByRole('button',{name,exact:true})
    if(isMobile)await b.tap()
    else await b.click()
  }
  await expect(page.locator('.verbs button')).toHaveCount(9)
  await page.evaluate(()=>document.fonts.ready)
  if(process.env.UI_CAPTURE)await page.screenshot({path:'/tmp/'+info.project.name+'.png'})
  for(const area of ['.verbs','.tab-content','.game-footer']){
    await expect(page.locator(area)).toBeInViewport({ratio:0.99})
  }
  await act('Nehmen')
  await act('Abholmarke')
  const item=page.locator('#inventory .item')
  await expect(item).toHaveText('Abholmarke')
  await expect(item).toBeInViewport({ratio:0.99})
  await expect(page.locator('#zones [aria-label="Abholmarke"]')).toHaveCount(0)
  await act('Abholmarke')
  await expect(page.locator('#dialogText')).toContainText('Chani abgeben')
  await act('Ladeparkplatz')
  await expect(page.locator('#placeName')).toContainText('LADEPARKPLATZ')
  await act('Ansehen'); await act('Heckklappe')
  await expect(page.locator('#dialogText')).toContainText('Heckklappe')
  await act('Ansehen'); await act('Hinterrad')
  await expect(page.locator('#dialogText')).toContainText('Hinterrad')
  await expect(item).toHaveText('Abholmarke')
})
