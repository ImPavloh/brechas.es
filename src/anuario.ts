import { elegirIdioma } from './data/idioma'

const t = elegirIdioma(document.documentElement.lang === 'ca')
const porId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const botones = (selector: string) => [...document.querySelectorAll<HTMLButtonElement>(selector)]
const escenas = [...document.querySelectorAll<HTMLElement>('#escenas > section')]
const mandos = porId('mandos')
const pasos = [...mandos.querySelectorAll<HTMLAnchorElement>('.progreso a')]
const anterior = porId<HTMLButtonElement>('anterior')
const siguiente = porId<HTMLButtonElement>('siguiente')
const reproducir = porId<HTMLButtonElement>('reproducir')
const idioma = porId<HTMLAnchorElement>('idioma')
const indice = porId<HTMLDialogElement>('indice')
let pagina = 0
let reloj: number | undefined
const ultima = escenas.length - 1
const desdeEnlace = () =>
  Math.max(
    0,
    escenas.findIndex((e) => '#' + e.id === location.hash),
  )

// El lector siempre elige si quiere que las pantallas avancen solas.
function pausar() {
  clearTimeout(reloj)
  reloj = undefined
  reproducir.setAttribute('aria-pressed', 'false')
  reproducir.setAttribute('aria-label', t('Reproducir', 'Reprodueix'))
  mandos.classList.remove('en-marcha')
}

function iniciar() {
  pausar()
  if (pagina === ultima) mostrar(0)
  reproducir.setAttribute('aria-pressed', 'true')
  reproducir.setAttribute('aria-label', t('Pausar', 'Pausa'))
  mandos.classList.add('en-marcha')
  reloj = window.setTimeout(() => {
    mostrar(pagina + 1)
    if (pagina < ultima) iniciar()
  }, 10000)
}

function enfocarEscena() {
  const escena = escenas[pagina]
  escena.tabIndex = -1
  escena.focus({ preventScroll: true })
}

function mostrar(destino: number, inicial = false) {
  pausar()
  pagina = Math.max(0, Math.min(ultima, destino))
  const escena = escenas[pagina]
  const teniaFoco = indice.open || porId('escenas').contains(document.activeElement)
  if (indice.open) indice.close()
  escenas.forEach((s, i) => {
    s.hidden = i !== pagina
    pasos[i].classList.toggle('pasado', i < pagina)
    if (i === pagina) pasos[i].setAttribute('aria-current', 'step')
    else pasos[i].removeAttribute('aria-current')
  })
  document.body.dataset.escena = escena.id
  porId('actual').textContent = String(pagina + 1)
  anterior.disabled = pagina === 0
  siguiente.setAttribute(
    'aria-label',
    pagina === ultima ? t('Volver a empezar', 'Torna a començar') : t('Siguiente', 'Següent'),
  )
  siguiente.classList.toggle('repetir', pagina === ultima)
  const hash = pagina ? '#' + escena.id : ''
  // La URL se puede compartir sin llenar el historial de ocho entradas.
  if (hash !== location.hash)
    history.replaceState(history.state, '', location.pathname + location.search + hash)
  idioma.hash = hash
  if (teniaFoco) enfocarEscena()
  else if (!inicial) porId('anuncio').textContent = pasos[pagina].getAttribute('aria-label')
  if (!inicial || hash) window.scrollTo(0, 0)
}
const avanzar = () => mostrar(pagina === ultima ? 0 : pagina + 1)
const retroceder = () => {
  if (pagina) mostrar(pagina - 1)
}

anterior.addEventListener('click', retroceder)
siguiente.addEventListener('click', avanzar)
reproducir.addEventListener('click', () => (reloj === undefined ? iniciar() : pausar()))
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pausar()
})
window.addEventListener('pagehide', pausar)
window.addEventListener('hashchange', () => {
  if (!location.hash || location.hash.startsWith('#cap-')) mostrar(desdeEnlace())
})
document.addEventListener('click', (evento) => {
  const enlace = (evento.target as Element).closest<HTMLAnchorElement>(
    'a[href^="#cap-"], a[href="#contenido"]',
  )
  if (!enlace || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return
  evento.preventDefault()
  // Saltar la cabecera debe conservar el capítulo en la URL y en el selector de idioma.
  if (enlace.hash === '#contenido') {
    pausar()
    enfocarEscena()
    window.scrollTo(0, 0)
    return
  }
  mostrar(escenas.findIndex((e) => '#' + e.id === enlace.hash))
})

document.addEventListener('keydown', (evento) => {
  if (evento.ctrlKey || evento.metaKey || evento.altKey || document.querySelector('dialog[open]')) return
  if (evento.key === 'ArrowLeft') retroceder()
  else if (evento.key === 'ArrowRight') avanzar()
  else if (evento.key === 'Home') mostrar(0)
  else if (evento.key === 'End') mostrar(ultima)
  else return
  evento.preventDefault()
})

// Solo los gestos horizontales intencionados. Los bordes son del navegador.
let inicio: Touch | undefined
const panel = porId('escenas')
panel.addEventListener(
  'touchstart',
  (e) => {
    inicio = e.touches.length === 1 ? e.touches[0] : undefined
  },
  { passive: true },
)
panel.addEventListener(
  'touchmove',
  (e) => {
    if (e.touches.length > 1) inicio = undefined
  },
  { passive: true },
)
panel.addEventListener(
  'touchend',
  (e) => {
    const desde = inicio
    inicio = undefined
    if (!desde || desde.clientX < 24 || desde.clientX > innerWidth - 24) return
    const dx = e.changedTouches[0].clientX - desde.clientX
    const dy = e.changedTouches[0].clientY - desde.clientY
    if (Math.abs(dx) > Math.max(55, 1.6 * Math.abs(dy))) dx < 0 ? avanzar() : retroceder()
  },
  { passive: true },
)

// Los recuentos se calculan al compilar. El navegador solo cambia qué grupo se ve.
const meses = botones('[data-mes]')
function elegirMes(boton: HTMLButtonElement) {
  pausar()
  const { mes, nombre, total, texto } = boton.dataset
  for (const b of meses) b.setAttribute('aria-pressed', String(b === boton))
  porId('mes-total').textContent = total!
  porId('mes-nombre').textContent = texto!
  porId('titulo-mes').textContent = nombre + ' 2026'
  for (const grupo of document.querySelectorAll<HTMLElement>('[data-fichas]'))
    grupo.hidden = grupo.dataset.fichas !== mes
  document.querySelector<HTMLButtonElement>('[data-dialogo="avisos-mes"]')!.disabled = total === '0'
}
for (const b of meses) {
  b.disabled = false
  b.addEventListener('click', () => elegirMes(b))
}
elegirMes(meses.find((b) => b.getAttribute('aria-pressed') === 'true')!)

const niveles = botones('[data-nivel]')
for (const b of niveles) {
  b.disabled = false
  b.addEventListener('click', () => {
    pausar()
    const resaltar = b.getAttribute('aria-pressed') !== 'true'
    for (const n of niveles) n.setAttribute('aria-pressed', String(n === b && resaltar))
    for (const trazo of document.querySelectorAll<SVGUseElement>('use[data-riesgo]'))
      trazo.classList.toggle('atenuado', resaltar && trazo.dataset.riesgo !== b.dataset.nivel)
  })
}
const plazos = botones('[data-plazo]')
function elegirPlazo(boton: HTMLButtonElement) {
  pausar()
  for (const b of plazos) b.setAttribute('aria-pressed', String(b === boton))
  for (const bloque of document.querySelectorAll<HTMLElement>('[data-tiempo]'))
    bloque.hidden = bloque.dataset.tiempo !== boton.dataset.plazo
}
for (const b of plazos) {
  b.disabled = false
  b.addEventListener('click', () => elegirPlazo(b))
}
elegirPlazo(plazos[0])

// El enlace incluye el capítulo abierto y conserva el idioma. La imagen resume todo el año.
const url = porId<HTMLInputElement>('url-anual')
const confirmacion = porId('confirmacion')
for (const boton of botones('[data-dialogo]')) {
  const dialogo = porId<HTMLDialogElement>(boton.dataset.dialogo!)
  const cerrar = porId<HTMLTemplateElement>('cerrar-anual').content.firstElementChild!.cloneNode(
    true,
  ) as HTMLButtonElement
  const cabecera = document.createElement('div')
  cabecera.className = 'cabecera-dialogo'
  cabecera.append(dialogo.querySelector('h2')!, cerrar)
  const cuerpo = document.createElement('div')
  cuerpo.className = 'cuerpo-dialogo'
  // Permite desplazarse con el teclado en cuanto se abre el diálogo.
  cuerpo.tabIndex = -1
  cuerpo.autofocus = true
  cuerpo.append(...dialogo.childNodes)
  dialogo.append(cabecera, cuerpo)
  cerrar.addEventListener('click', () => dialogo.close())
  dialogo.addEventListener('click', (e) => {
    if (e.target !== dialogo) return
    const caja = dialogo.getBoundingClientRect()
    if (
      e.clientX < caja.left ||
      e.clientX > caja.right ||
      e.clientY < caja.top ||
      e.clientY > caja.bottom
    )
      dialogo.close()
  })
  boton.hidden = false
  boton.addEventListener('click', () => {
    pausar()
    if (dialogo.id === 'compartir') {
      url.value = location.origin + location.pathname + location.hash
      confirmacion.textContent = ''
    }
    dialogo.showModal()
    cuerpo.scrollTop = 0
  })
}
porId('copiar').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(url.value)
    confirmacion.textContent = t('Enlace copiado', 'Enllaç copiat')
  } catch {
    url.focus()
    url.select()
    confirmacion.textContent = t('Copia el enlace seleccionado.', 'Copia l’enllaç seleccionat.')
  }
})
const nativo = porId('nativo')
if (typeof navigator.share === 'function') {
  nativo.hidden = false
  nativo.addEventListener('click', async () => {
    try {
      await navigator.share({ title: document.title, url: url.value })
    } catch (e) {
      if ((e as Error).name !== 'AbortError')
        confirmacion.textContent = t('Puedes copiar el enlace.', 'Pots copiar l’enllaç.')
    }
  })
}
porId('imprimir').addEventListener('click', () => {
  indice.close()
  window.print()
})
mostrar(desdeEnlace(), true)
mandos.hidden = false
document.body.classList.add('presentacion')
