import './headline.css'

// Frases que se alternam na abertura, depois da que está no index.html.
// Cada linha deve ter até 20 caracteres para caber em uma linha no celular.
// Fale do que pode acontecer. "Bateu o carro?" sugere cobrir o que já aconteceu.
const slides = [
  {title: ['Na rua ou estrada,', 'proteja sua rotina.'], photo: 'polo', alt: 'Carro branco na estrada ao entardecer'},
  {title: ['De moto por aí?', 'Vá com proteção.'], photo: 'moto', alt: 'Motociclista em uma avenida arborizada'},
  {title: ['Precisou de ajuda?', 'Assistência 24h.'], photo: 'cidade', alt: 'Carro em uma avenida da cidade'}
]
const interval = 5200
const calm = matchMedia('(prefers-reduced-motion: reduce)')

function line(text, accent) {
  const outer = document.createElement(accent ? 'em' : 'span')
  const foil = document.createElement('span')
  outer.className = 'line'
  foil.className = 'foil'
  foil.textContent = text
  outer.append(foil)
  return outer
}
function phrase([first, second]) {
  const element = document.createElement('span')
  element.className = 'phrase'
  // O espaço separa as duas linhas para leitores de tela.
  element.append(line(first), ' ', line(second, true))
  return element
}

const title = document.querySelector('#titulo')
const accent = title.querySelector('em')
const original = phrase([title.firstChild.textContent.trim(), accent.textContent.trim()])
original.classList.add('on', 'first')
title.classList.add('laminated')
title.replaceChildren(original)

const hero = title.closest('.hero')
if (hero) {
  const items = [original, ...slides.map(slide => phrase(slide.title))]
  // Leitores de tela leem sempre a primeira frase, separada da troca visual.
  const stable = document.createElement('span')
  stable.className = 'stable-title'
  stable.textContent = original.textContent
  items.forEach(item => item.setAttribute('aria-hidden', 'true'))
  title.append(stable, ...items.slice(1))

  const form = hero.querySelector('form')
  const photos = [hero.querySelector('.scene')]
  for (const slide of slides) {
    const image = new Image()
    image.className = 'scene scene-' + slide.photo
    image.fetchPriority = 'low'
    image.alt = slide.alt
    image.setAttribute('aria-hidden', 'true')
    image.src = '/' + slide.photo + '.webp'
    photos.at(-1).after(image)
    photos.push(image)
  }

  // Só indica a foto atual. Não é um controle.
  const markers = items.map(() => document.createElement('span'))
  hero.querySelector('.markers').append(...markers)
  let current = 0
  let timer
  let onScreen = true

  function schedule() {
    clearTimeout(timer)
    const typing = form.contains(document.activeElement)
    if (!calm.matches && onScreen && !document.hidden && !typing) {
      timer = setTimeout(() => select(current + 1), interval)
    }
  }

  function select(target) {
    const previous = current
    current = (target + items.length) % items.length
    items.forEach((item, i) => {
      const active = i === current
      item.classList.toggle('on', active)
      item.classList.toggle('off', !calm.matches && !active && i === previous)
      item.classList.toggle('first', active && (current === previous || calm.matches))
      photos[i].classList.toggle('active', active)
      photos[i].setAttribute('aria-hidden', !active)
      markers[i].classList.toggle('on', active)
    })
    schedule()
  }

  // Quem escolhe carro ou moto vê a foto do próprio veículo.
  form.addEventListener('change', event => {
    if (event.target.name !== 'tipo') return
    const photo = {carro: 'polo', moto: 'moto'}[event.target.value]
    const target = slides.findIndex(slide => slide.photo === photo) + 1
    if (target !== current) select(target)
  })

  // O gesto fica fora dos campos para preservar a seleção de texto e a rolagem vertical.
  let start
  hero.addEventListener('touchstart', event => {
    start = event.touches.length === 1 && !event.target.closest('form,button,a') ? event.touches[0] : null
  }, {passive:true})
  hero.addEventListener('touchend', event => {
    if (!start) return
    const end = event.changedTouches[0]
    const dx = start.clientX - end.clientX
    const dy = start.clientY - end.clientY
    start = null
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) select(current + Math.sign(dx))
  }, {passive:true})

  form.addEventListener('focusin', schedule)
  form.addEventListener('focusout', () => setTimeout(schedule))
  document.addEventListener('visibilitychange', schedule)
  calm.addEventListener('change', () => {
    if (calm.matches) select(0)
    schedule()
  })
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    schedule()
  }).observe(hero)

  select(0)
}
