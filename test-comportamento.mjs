// Comportamentos que dependem de movimento, rolagem ou foco. Roda depois de test.mjs.
import * as playwright from 'playwright'
import {preview} from 'vite'
import assert from 'node:assert/strict'

const server = await preview({preview:{port:0,open:false,host:'127.0.0.1'}})
// Uso opcional: node test-comportamento.mjs firefox
const engine = process.argv[2] ?? 'chromium'
const browser = await playwright[engine].launch(engine === 'chromium' ? {channel:'chrome'} : {})
let failures = 0
async function check(name, run, options = {}) {
  const page = await browser.newPage({viewport:{width:390,height:780},...options})
  page.setDefaultTimeout(4500)
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  try {
    await page.addInitScript(() => {window.open = url => window.testUrl = url})
    await page.clock.install()
    await page.goto(server.resolvedUrls.local[0])
    await page.evaluate(() => document.fonts.ready)
    await run(page)
    assert.deepEqual(errors,[])
    console.log(name,'ok')
  } catch (err) {
    failures++
    console.log(name,'FALHOU:',err.message.split('\n')[0])
  } finally {
    await page.close()
  }
}
const jump = (page, selector, block = 'center') => page.evaluate(([selector, block]) => {
  document.querySelector(selector).scrollIntoView({block,behavior:'instant'})
}, [selector, block])
const activePhoto = page => page.locator('.scene.active').getAttribute('src')
const frames = page => page.waitForTimeout(300)

try {
  await check('só as fotos mudam na abertura', async page => {
    const heading = page.getByRole('heading',{level:1,name:'Proteja seu carro ou sua moto.',exact:true})
    assert.equal(await page.locator('.copy .tag').count(),0)
    const copy = await page.locator('.copy').innerHTML()
    for (const photo of ['carro-e-moto','polo','moto','cidade','carro-e-moto']) {
      assert(await heading.isVisible())
      assert.equal(await page.locator('.copy').innerHTML(),copy)
      assert.equal(await page.getAttribute('#modelo','placeholder'),'Ex. Onix ou CG 160')
      assert.equal(await activePhoto(page),'/' + photo + '.webp')
      assert.equal(await page.locator('.markers .on').count(),1)
      await page.clock.runFor(5300)
    }
  })
  await check('traços só indicam a foto, sem controle de pausa', async page => {
    assert.equal(await page.locator('.hero button:not(.primary,.terms)').count(),0)
    assert.equal(await page.getAttribute('.markers','aria-hidden'),'true')
  })
  await check('troca preserva a cotação e aguarda o preenchimento', async page => {
    await page.clock.runFor(10600)
    await page.fill('#modelo','CG 160')
    await page.fill('#ano','2024')
    const formPosition = () => page.locator('form').evaluate(element => {
      const rect = element.getBoundingClientRect()
      return [rect.left + scrollX, rect.top + scrollY, rect.width, rect.height]
    })
    await page.locator('form').evaluate(element => Promise.all(element.getAnimations().map(animation => animation.finished)))
    const before = await formPosition()
    await page.clock.runFor(11000)
    assert.equal(await page.locator('.scene.active').getAttribute('src'),'/moto.webp')
    await page.evaluate(() => document.activeElement.blur())
    await page.clock.runFor(5400)
    assert.equal(await page.locator('.scene.active').getAttribute('src'),'/cidade.webp')
    assert.deepEqual(await formPosition(), before)
    await page.click('.primary')
    assert.match(decodeURIComponent(await page.evaluate(() => window.testUrl)),/meu veículo CG 160, ano 2024/)
  })
  await check('reduzir movimento volta à primeira foto e suspende o carrossel', async page => {
    await page.clock.runFor(5300)
    assert.equal(await activePhoto(page),'/polo.webp')
    await page.emulateMedia({reducedMotion:'reduce'})
    await frames(page)
    assert.equal(await activePhoto(page),'/carro-e-moto.webp')
    assert(await page.isHidden('.markers'))
    await page.clock.runFor(11000)
    assert.equal(await activePhoto(page),'/carro-e-moto.webp')
    await page.emulateMedia({reducedMotion:'no-preference'})
    await frames(page)
    await page.clock.runFor(5300)
    assert.equal(await activePhoto(page),'/polo.webp')
  })
  await check('ano inválido é avisado em todos os botões de cotação', async page => {
    for (const contact of ['beneficio','passos','valor','final','barra']) {
      await page.fill('#modelo','Onix')
      await page.fill('#ano','202')
      await page.evaluate(contact => {
        window.testUrl = undefined
        document.querySelector('[data-contact="' + contact + '"]').click()
      }, contact)
      assert.equal(await page.evaluate(() => window.testUrl),undefined,contact)
      assert.equal(await page.evaluate(() => document.activeElement.id),'ano',contact)
      await page.waitForFunction(() => {
        const rect = document.querySelector('#ano').getBoundingClientRect()
        return rect.top > document.querySelector('header').offsetHeight && rect.bottom < innerHeight
      })
      await page.fill('#ano','2022')
      await page.evaluate(contact => document.querySelector('[data-contact="' + contact + '"]').click(), contact)
      assert.match(new URL(await page.evaluate(() => window.testUrl)).searchParams.get('text'),/Onix, ano 2022/,contact)
    }
  })
  await check('barra aparece com o campo ainda em foco', async page => {
    await page.focus('#modelo')
    assert(await page.isHidden('.sticky'))
    await jump(page,'.features','start')
    await frames(page)
    assert.equal(await page.evaluate(() => document.activeElement.id),'modelo')
    assert(await page.isVisible('.sticky'))
  })
  await check('barra continua ao lado de Confirmar horário', async page => {
    await jump(page,'[data-contact=localizacao]')
    await frames(page)
    assert(await page.isVisible('.sticky'))
    await jump(page,'.final .cta')
    await frames(page)
    assert(await page.isHidden('.sticky'))
  })
  await check('menu não marca Dúvidas fora das dúvidas', async page => {
    const current = () => page.locator('nav [aria-current]').allTextContents()
    await jump(page,'#duvidas','start')
    await frames(page)
    assert.deepEqual(await current(),['Dúvidas'])
    for (const id of ['#localizacao','.final','#aplicativo']) {
      await jump(page,id,'start')
      await frames(page)
      assert.deepEqual(await current(),[],id)
    }
    await jump(page,'#como','start')
    await frames(page)
    assert.deepEqual(await current(),['Como funciona'])
  }, {viewport:{width:1440,height:900}})
} finally {
  await browser.close()
  await server.close()
}
process.exitCode = failures ? 1 : 0
