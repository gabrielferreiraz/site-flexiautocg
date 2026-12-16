import '@fontsource-variable/manrope/index.css'
import './motion.js'
import './headline.js'

const $ = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]

const menu = $('.menu')
function toggleMenu(show) {
  $('nav').classList.toggle('visible', show)
  menu.setAttribute('aria-expanded', show)
}
menu.onclick = () => toggleMenu(!$('nav').classList.contains('visible'))
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) toggleMenu(false)
})
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('nav.visible')) {
    toggleMenu(false)
    menu.focus()
  }
})
$('header').addEventListener('focusout', e => {
  if (!e.currentTarget.contains(e.relatedTarget)) toggleMenu(false)
})

// Fila local para uma futura integração. Nenhum dado do veículo entra nos eventos.
export function track(event, origem) {
  window.dataLayer ??= []
  window.dataLayer.push({event, origem})
}

all('a[href^="tel:"]').forEach(link => {
  link.addEventListener('click', () => track('telefone_click', link.closest('dialog') ? 'assistencia' : 'rodape'))
})

all('[data-open]').forEach(button => {
  button.onclick = () => document.getElementById(button.dataset.open).showModal()
})
all('dialog').forEach(dialog => {
  dialog.querySelector('.close').onclick = () => dialog.close()
  dialog.onclick = e => {
    if (e.target !== dialog) return
    const rect = dialog.getBoundingClientRect()
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close()
  }
})

