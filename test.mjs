import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

await mkdir('screenshots',{recursive:true})
const server = await preview({preview:{port:0,open:false,host:'127.0.0.1'}})
const browser = await chromium.launch({channel:'chrome'})
try {
  const page = await browser.newPage({reducedMotion:'reduce'})
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  page.setDefaultTimeout(4500)
  await page.addInitScript(() => {window.open = url => window.testUrl = url})
  const widths = [1440,390,820,320,1024,768,1280,1920,1101,900,741,375,430]
  for (const width of widths) {
    await page.setViewportSize({width,height:width < 390 ? 640 : 900})
    await page.goto(server.resolvedUrls.local[0])
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map(image => {
        image.loading = 'eager'
        return image.decode()
      }))
    })
    const checkWidth = async () => assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth), 'overflow ' + width)
    await checkWidth()
    await page.mouse.move(0,0)
    await page.screenshot({path:'screenshots/'+width+'.png',fullPage:true})
    const primary = page.locator('.primary')
    const position = await primary.boundingBox()
    assert(position.y + position.height < page.viewportSize().height, 'CTA fora da primeira tela em ' + width)
    assert(await page.isHidden('.sticky'))
    assert(await page.isHidden('#rateio'))
    assert.equal(await page.locator('#como + #duvidas').count(),1)
    await primary.click()
    const empty = new URL(await page.evaluate(() => window.testUrl))
    assert.equal(empty.origin + empty.pathname,'https://wa.me/556791312030')
    assert.equal(empty.searchParams.get('text'),'Olá! Quero uma cotação de proteção veicular.')
    assert(await page.locator('.terms').isVisible())
    assert.match(await page.locator('.terms').innerText(), /não é seguro/)
    assert(await page.locator('[data-contact][href]').evaluateAll(links => links.every(link => new URL(link.href).searchParams.get('text'))))
    await page.click('.terms')
    assert(await page.isVisible('#rateio[open]'))
    await page.click('#rateio .close')
    assert(await page.isHidden('#rateio'))
    await page.evaluate(() => scrollTo(0,0))
    await page.check('[name=tipo][value=carro]')
    await page.fill('#modelo','Civic & Cia')
    await page.fill('#ano','1890')
    assert.equal(await page.evaluate(() => document.querySelector('form').checkValidity()),false)
    await page.fill('#ano','2024')
    await primary.click()
    const url = new URL(await page.evaluate(() => window.testUrl))
    assert.equal(url.origin + url.pathname,'https://wa.me/556791312030')
    assert(url.searchParams.get('text').includes('Civic & Cia, ano 2024'))
    assert(url.searchParams.get('text').includes('benefícios e valores'))
    assert(url.searchParams.get('text').includes('meu carro'))
    await page.click('.help')
    await page.waitForSelector('#ajuda[open]')
    assert.equal(await page.locator('#ajuda a[href^="https"]').count(),2)
    await page.click('#ajuda .close')
    if(width <= 1100) {
      await page.click('.menu')
      await page.waitForSelector('nav.visible')
    }
    await page.click('nav a[href="#beneficios"]')
    assert.equal(await page.locator('nav.visible').count(),0)
    if(width <= 740) {
      await page.waitForSelector('.sticky a')
      if(width===390) await page.screenshot({path:'screenshots/whatsapp.png'})
      assert(await page.evaluate(() => {
        const rect = document.querySelector('.sticky').getBoundingClientRect()
        return Math.round(rect.bottom) === innerHeight
      }))
    }
    for (const id of ['roubo','colisao','terceiros','incendio']){
      await page.click('[aria-controls="'+id+'"]')
      assert(await page.isVisible('#'+id))
      assert.equal(await page.locator('.features [aria-expanded=true]').count(),1)
      await checkWidth()
    }
    // Cancela a navegação externa após os ouvintes da página prepararem o destino.
    await page.evaluate(() => document.addEventListener('click', e => {
      if(e.target.closest('[data-contact]')) e.preventDefault()
    }))
    await page.click('.explanation a')
    const topic = new URL(await page.evaluate(() => window.testUrl))
    assert(topic.searchParams.get('text').includes('incêndio'))
    assert(topic.searchParams.get('text').includes('Civic & Cia'))
    await page.click('[aria-controls=incendio]')
    assert(await page.isHidden('.explanation'))
    for(const [contact, key] of [['valor','estimativa mensal']]){
      const button = page.locator('[data-contact="'+contact+'"]')
      if (!await button.isVisible()) await button.locator('..').locator('summary').click()
      await button.click()
      const message = new URL(await page.evaluate(() => window.testUrl)).searchParams.get('text')
      assert(message.includes('Civic & Cia, ano 2024'))
      assert(message.includes(key))
      await checkWidth()
    }
    for (const link of await page.locator('[data-route], footer .legal a').all()) {
      assert.equal(new URL(await link.getAttribute('href')).searchParams.get('destination'),'Av. Toros Puxian, 1019 - Vila Morumbi, Campo Grande - MS, 79052-030')
    }
    assert.match(await page.locator('address').innerText(),/Av\. Toros Puxian, 1019[\s\S]*79052-030/)
    await page.locator('.final a').scrollIntoViewIfNeeded()
    await page.waitForSelector('.sticky',{state:'hidden'})
    await page.click('.final a')
    const events = await page.evaluate(() => window.dataLayer)
    assert.deepEqual(events.filter(item => item.event === 'whatsapp_click').map(item => item.origem),['topo','topo','beneficio','faq','final'])
    assert.equal(events.filter(item => item.event === 'cotacao_iniciada').length,1)
    assert.doesNotMatch(JSON.stringify(events),/Civic|2024|Cia/)
    await page.check('[value=moto]')
    assert(await page.isChecked('[value=moto]'))
    assert.equal(await page.inputValue('#modelo'),'')
    assert.equal(await page.inputValue('#ano'),'')
    assert.match(await page.getAttribute('#modelo','placeholder'),/Honda/)
    await primary.click()
    assert.match(decodeURIComponent(await page.evaluate(() => window.testUrl)),/minha moto/)
    await page.fill('#modelo','Honda CG 160')
    await page.fill('#ano','2023')
    await page.check('[value=carro]')
    assert.equal(await page.inputValue('#modelo'),'Civic & Cia')
    assert.equal(await page.inputValue('#ano'),'2024')
    await page.check('[value=moto]')
    for (const selector of ['.primary','[data-contact=passos]','[data-contact=final]']) {
      await page.click(selector)
      const message = new URL(await page.evaluate(() => window.testUrl)).searchParams.get('text')
      assert.match(message,/minha moto Honda CG 160, ano 2023/)
      assert.doesNotMatch(message,/carro|Civic/)
    }
    await checkWidth()
    assert.equal(await page.getAttribute('footer a[href="/trabalhe-conosco/"]','href'),'/trabalhe-conosco/')
    if (width <= 1100) await page.click('.menu')
    await page.click('nav a[href="/trabalhe-conosco/"]')
    await page.waitForURL('**/trabalhe-conosco/')
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map(img => img.decode()))
    })
    await checkWidth()
    assert.equal(await page.locator('nav [aria-current=page]').innerText(),'Trabalhe conosco')
    assert.match(await page.locator('#contato').textContent(),/pouco sobre/)
    if ([1440,390,820,320].includes(width)) {
      await page.screenshot({path:'screenshots/carreiras-'+width+'.png',fullPage:true})
    }
    await page.click('.careers-hero a')
    await page.click('#interesse button')
    assert.equal(await page.evaluate(() => window.testUrl),undefined)
    await page.check('[value="Outra área"]')
    await page.fill('#area-livre','Comunicação')
    await page.fill('#nome','Júlia')
    await page.fill('#sobre','Atendimento & vendas.')
    await page.click('#interesse button')
    const careerUrl = new URL(await page.evaluate(() => window.testUrl))
    assert.equal(careerUrl.origin + careerUrl.pathname, 'https://wa.me/556791312030')
    const careerMessage = careerUrl.searchParams.get('text')
    assert.match(careerMessage,/Júlia.*Comunicação.*Atendimento & vendas.*currículo/s)
    assert.doesNotMatch(careerMessage,/cotação/)
    await page.check('[value="Comercial"]')
    assert(await page.isHidden('#area-livre'))
    await page.click('#interesse button')
    const updated = new URL(await page.evaluate(() => window.testUrl))
    assert.match(updated.searchParams.get('text'),/Comercial/)
    assert.doesNotMatch(updated.searchParams.get('text'),/Comunicação/)
    const careerEvents = await page.evaluate(() => window.dataLayer)
    assert.deepEqual(careerEvents,Array(2).fill({event:'carreiras_whatsapp_click',origem:'trabalhe_conosco'}))
    await page.click('.help')
    await page.waitForSelector('#ajuda[open]')
    await page.keyboard.press('Escape')
    await checkWidth()
    if (width <= 1100) await page.click('.menu')
    await page.click('nav a[href="/#beneficios"]')
    await page.waitForURL('**/#beneficios')
    await page.goto('about:blank')
    console.log(width,'ok')
  }
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
  await server.close()
}
