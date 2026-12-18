import './headline.css'

// A primeira foto, o título e o formulário permanecem no HTML.
const slides = [
  {photo: 'polo', alt: 'Carro branco na estrada ao entardecer'},
  {photo: 'moto', alt: 'Motociclista em uma avenida arborizada'},
  {photo: 'cidade', alt: 'Carro em uma avenida da cidade'}
]
const interval = 5200
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const hero = document.querySelector('.hero')

if (hero) {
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
  const control = hero.querySelector('.markers')
  const markers = photos.map(() => document.createElement('span'))
  control.append(...markers)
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
    current = (target + photos.length) % photos.length
    photos.forEach((photo, i) => {
      const active = i === current
      photo.classList.toggle('active', active)
      photo.setAttribute('aria-hidden', !active)
      markers[i].classList.toggle('on', active)
    })
    schedule()
  }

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
  control.hidden = calm.matches
  calm.addEventListener('change', () => {
    control.hidden = calm.matches
    if (calm.matches) select(0)
    schedule()
  })
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    schedule()
  }).observe(hero)

  select(0)
}
