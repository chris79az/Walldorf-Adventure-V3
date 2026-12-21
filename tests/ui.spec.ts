import {test,expect} from '@playwright/test'
test('Spiel startet, Aktionen sichtbar, Ziel antwortet',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
 await page.goto('/')
 await expect(page.locator('html')).toHaveAttribute('data-ready','1')
 await expect(page.locator('#actions button')).toHaveCount(4)
 await expect(page.locator('footer')).toBeInViewport({ratio:.99})
 const top=()=>page.locator('#actions').evaluate(e=>e.getBoundingClientRect().top),open=await top()
 for(const b of await page.locator('header button').all()){
  await b.click();await expect(page.locator('#line span')).toHaveText('Das kommt im nächsten Schritt.')
 }
 await page.locator('#line').click()
 await expect(page.locator('#line')).toBeHidden()
 expect(await top()).toBe(open)
 const before=await page.locator('#line span').textContent()
 await page.getByRole('button',{name:'Reden',exact:true}).click()
 await page.locator('#zones [role=button]').first().dispatchEvent('click')
 await expect(page.locator('#line span')).not.toHaveText(before!)
 expect(errors).toEqual([])
})
