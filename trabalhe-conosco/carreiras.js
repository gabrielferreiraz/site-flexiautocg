import {createIcons, ArrowDown, ArrowUpRight, MapPin, Headset, Menu, X, Info, Handshake, MessagesSquare, Files, Compass} from 'lucide'
import {track} from '../shared.js'

createIcons({icons: {ArrowDown, ArrowUpRight, MapPin, Headset, Menu, X, Info, Handshake, MessagesSquare, Files, Compass}})

const form = document.querySelector('#interesse')
const customArea = form.querySelector('#area-livre')
function updateArea() {
  const other = form.elements.area.value === 'Outra área'
  customArea.disabled = !other
  customArea.parentElement.hidden = !other
}
form.querySelector('fieldset').addEventListener('change', updateArea)
window.addEventListener('pageshow', updateArea)

form.addEventListener('submit', event => {
  event.preventDefault()
  const name = form.querySelector('#nome').value.trim()
  const area = customArea.disabled ? form.elements.area.value : customArea.value.trim()
  const intro = form.querySelector('#sobre').value.trim()
  const message = [
    'Olá, FlexiAuto CG! Meu nome é ' + name + ' e tenho interesse em trabalhar com vocês em Campo Grande.',
    'Área de interesse: ' + area + '.',
    intro,
    'Há oportunidades no momento? Qual é o canal para enviar meu currículo?'
  ].filter(Boolean).join('\n\n')
  window.open(form.action + '?text=' + encodeURIComponent(message), '_blank', 'noopener,noreferrer')
  track('carreiras_whatsapp_click', 'trabalhe_conosco')
})
