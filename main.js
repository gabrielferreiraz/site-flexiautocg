import {track} from './shared.js'
import {
  createIcons, ArrowRight, ArrowUpRight, MapPin, Headset, Menu, X,
  ShieldCheck, Flame, UsersRound, CarFront, Car, Motorbike, Info, MessageCircle, Navigation
} from 'lucide'

const $ = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]

$('#ajuda .stores').replaceWith($('#aplicativo .stores').cloneNode(true))
createIcons({icons: {
  ArrowRight, ArrowUpRight, MapPin, Headset, Menu, X, ShieldCheck,
  Flame, UsersRound, CarFront, Car, Motorbike, Info, MessageCircle, Navigation
}})

const links = all('nav a[href^="#"]')
const sections = links.map(link => $(link.hash))
const sticky = $('.sticky')
// Estes contatos têm mensagem própria no link e não são pedidos de cotação.
const isQuote = link => !['duvidas', 'localizacao'].includes(link.dataset.contact)
const actions = all('main [data-contact]').filter(isQuote)
function highlightSection() {
  const line = $('header').offsetHeight + 95
  const pastForm = $('.primary').getBoundingClientRect().bottom <= line - 95
  const otherQuoteVisible = actions.some(action => {
    const rect = action.getBoundingClientRect()
    return rect.height && rect.top >= line - 95 && rect.bottom <= innerHeight
  })
  sticky.hidden = !pastForm || otherQuoteVisible
  // Depois das dúvidas vêm seções sem item no menu.
  const pastMenu = sections.at(-1).getBoundingClientRect().bottom <= line
  const index = pastMenu ? -1 : sections.findLastIndex(section => section.getBoundingClientRect().top <= line)
  links.forEach((link, i) => {
    if (index === i) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  })
}
window.addEventListener('scroll', highlightSection, {passive:true})
window.addEventListener('resize', highlightSection)
document.fonts.ready.then(highlightSection)
new ResizeObserver(highlightSection).observe($('main'))
highlightSection()


const form = $('form')
const model = $('#modelo')
const year = $('#ano')
const types = form.elements.tipo
const examples = {carro: 'Ex. Chevrolet Onix', moto: 'Ex. Honda CG 160'}
const drafts = new Map()
let activeType = types.value
function updateVehicle() {
  if (activeType && activeType !== types.value) {
    drafts.set(activeType, [model.value, year.value])
    const previous = drafts.get(types.value)
    model.value = previous?.[0] ?? ''
    year.value = previous?.[1] ?? ''
  }
  activeType = types.value
  model.placeholder = examples[activeType] ?? 'Ex. Onix ou CG 160'
  validateYear()
}
$('.vehicle-type').addEventListener('change', updateVehicle)
window.addEventListener('pageshow', updateVehicle)
const benefitLink = $('.explanation a')
// Destino usado pelo botão de conversa do perfil comercial da unidade.
const whatsapp = form.action
function buildQuote(topic = '', question = '') {
  const description = model.value.trim()
  const date = year.value
  if (!types.value && !description && !date && !topic && !question) return whatsapp + '?text=' + encodeURIComponent(form.elements.text.value)
  const vehicle = {moto:'minha moto', carro:'meu carro'}[types.value] || 'meu veículo'
  const followUp = question || (topic ? 'Quero saber as condições para ' + topic.toLowerCase() + '.' : 'Quais são os benefícios e valores?')
  const message = 'Olá, FlexiAuto CG! Quero uma cotação de proteção veicular para ' + vehicle +
    (description ? ' ' + description : '') +
    (date ? ', ano ' + date : '') + '. ' + followUp
  return whatsapp + '?text=' + encodeURIComponent(message)
}

$('.small').onclick = () => model.focus({preventScroll:true})
form.addEventListener('input', () => track('cotacao_iniciada', 'topo'), {once:true})
year.addEventListener('input', validateYear)
function validateYear() {
  const invalid = year.value && (!/^\d{4}$/.test(year.value) || Number(year.value) < 1900 || Number(year.value) > new Date().getFullYear() + 2)
  year.setCustomValidity(invalid ? 'Confira o ano. Use quatro números, como 2022.' : '')
}
// O ano é opcional, mas um ano errado é avisado antes de qualquer cotação.
function canQuote() {
  if (form.checkValidity()) return true
  year.scrollIntoView({block:'center', behavior:'instant'})
  form.reportValidity()
  return false
}
form.onsubmit = e => {
  e.preventDefault()
  const url = buildQuote()
  window.open(url, '_blank', 'noopener')
  track('whatsapp_click', 'topo')
}

all('[data-contact]').forEach(link => {
  link.addEventListener('click', e => {
    const {contact, topic, question} = link.dataset
    if (isQuote(link)) {
      e.preventDefault()
      if (!canQuote()) return
      window.open(buildQuote(topic, question), '_blank', 'noopener')
    }
    track('whatsapp_click', question ? 'faq' : contact)
  })
})
$('[data-route]').addEventListener('click', () => track('rota_click', 'localizacao'))

const benefits = all('.features button')
benefits.forEach(button => {
  button.onclick = () => {
    const show = button.getAttribute('aria-expanded') !== 'true'
    $('.explanation').hidden = !show
    benefits.forEach(item => {
      const active = show && item === button
      item.setAttribute('aria-expanded', active)
      document.getElementById(item.getAttribute('aria-controls')).hidden = !active
    })
    if (show) {
      benefitLink.dataset.topic = button.querySelector('span').firstChild.textContent
      track('beneficio_aberto', button.getAttribute('aria-controls'))
      $('.explanation').scrollIntoView({block:'nearest'})
    }
    highlightSection()
  }
})
