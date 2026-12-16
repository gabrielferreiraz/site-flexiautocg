import './motion.css'

// Só movimento: textos, links e eventos ficam em main.js, shared.js e carreiras.js.
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const ease = 'cubic-bezier(.22,.8,.24,1)'
const all = selector => [...document.querySelectorAll(selector)]

const targets = all(`.features button, .portrait, #como .tag, #como h2, #como li, #como .cta,
  #duvidas > div:first-child > *, #duvidas details, .place > *, .map, .final .wrap > *,
  .device, .member, #aplicativo .stores, .intro > *, #interesse`)

function countUp(element) {
  const [, before, total, after] = element.textContent.match(/^(\D*)(\d+)(.*)$/) ?? []
  if (!total) return
  const full = element.textContent
  const start = performance.now()
  requestAnimationFrame(function step(now) {
    const progress = Math.min(Math.max((now - start) / 1100, 0), 1)
    if (progress === 1) return element.textContent = full
    element.textContent = before + Math.max(1, Math.round(total * (1 - (1 - progress) ** 3))) + after
    requestAnimationFrame(step)
  })
}

function reveal(element, delay = 0) {
  if (!element.classList.contains('waiting')) return
  observer.unobserve(element)
  element.classList.remove('waiting')
  element.animate({opacity: [0, 1], translate: ['0 26px', '0 0']}, {duration: 650, delay, easing: ease, fill: 'backwards'})
  const number = element.querySelector('.stat strong')
  if (number) countUp(number)
}

const observer = new IntersectionObserver(entries => {
  entries.filter(entry => entry.isIntersecting)
    .forEach((entry, i) => reveal(entry.target, Math.min(i * 50, 200)))
}, {rootMargin: '0px 0px -7% 0px'})

// Espera os outros módulos: main.js copia os botões das lojas para a janela de ajuda.
document.addEventListener('DOMContentLoaded', () => {
  if (calm.matches) return
  // Mede tudo antes de alterar. O que já está na tela não é escondido.
  targets.filter(element => element.getBoundingClientRect().top > innerHeight).forEach(element => {
    element.classList.add('waiting')
    observer.observe(element)
  })
})
document.addEventListener('focusin', e => {
  const hidden = e.target.closest('.waiting')
  if (hidden) reveal(hidden)
})
calm.addEventListener('change', () => {
  if (calm.matches) all('.waiting').forEach(element => element.classList.remove('waiting'))
})

// Painel das coberturas: mede antes do clique e anima depois que main.js troca o conteúdo.
const panel = document.querySelector('.explanation')
if (panel) {
  const features = document.querySelector('.features')
  let previous = 0
  features.addEventListener('click', () => {
    previous = panel.getBoundingClientRect().height
  }, true)
  document.addEventListener('click', e => {
    if (calm.matches || !e.target.closest('.features button')) return
    panel.getAnimations().forEach(animation => animation.cancel())
    const timing = {duration: 380, easing: ease}
    if (panel.hidden) {
      if (previous) features.animate({marginBottom: [previous + 'px', '0px']}, timing)
      return
    }
    const height = panel.getBoundingClientRect().height + 'px'
    if (previous) panel.animate({height: [previous + 'px', height], overflow: ['clip', 'clip']}, timing)
    else panel.animate([{height: 0, paddingBlock: 0, overflow: 'clip'}, {height, overflow: 'clip'}], timing)
  })
}

// Perguntas: abre e fecha com altura contínua, inclusive se a pessoa clicar no meio.
all('details').forEach(item => {
  let running
  item.querySelector('summary').addEventListener('click', e => {
    if (calm.matches) return
    e.preventDefault()
    const from = item.getBoundingClientRect().height
    const opening = !item.open || item.classList.contains('closing')
    running?.cancel()
    item.open = opening
    const to = item.getBoundingClientRect().height
    item.open = true
    item.classList.toggle('closing', !opening)
    running = item.animate({height: [from + 'px', to + 'px'], overflow: ['clip', 'clip']}, {duration: 320, easing: ease})
    running.onfinish = () => {
      item.open = opening
      item.classList.remove('closing')
    }
  })
})
