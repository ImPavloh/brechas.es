// Shell mínimo de /brechas/ y /empresas/ (~1 KB): el motor de búsqueda y el índice JSON
// solo se descargan si el visitante enfoca el buscador o interactúa con filtros, pestañas u orden.
const buscador = document.querySelector<HTMLFormElement>('#buscador')!
const campo = <T extends HTMLElement>(id: string) => buscador.querySelector<T>('#' + id)!
const buscar = campo<HTMLInputElement>('buscar')
const filtrar = campo('filtrar')
const panel = campo('filtros')
const filtrosSelect = [...panel.querySelectorAll<HTMLSelectElement>('select')]
const reiteradas = campo<HTMLInputElement>('repite')

type Motor = typeof import('./registro-motor')
let motor: Promise<Motor> | undefined
const cargar = () =>
  (motor ??= import('./registro-motor').catch((error: unknown) => {
    motor = undefined
    throw error
  }))
const precargar = () => void cargar().catch(() => {})

// Cada despliegue borra los archivos del anterior. Una página abierta antes pide un motor que ya no
// existe: entonces busca en el servidor, que redirige a la URL canónica y responde con la versión nueva.
const enServidor = () => buscador.submit()
const usar = (accion: (m: Motor) => unknown, sinMotor = enServidor) =>
  void cargar().then(accion, sinMotor)

let espera: ReturnType<typeof setTimeout>

const borrar = () => {
  buscar.value = ''
  usar((m) => m.actualizar(true))
  buscar.focus()
}

buscar.addEventListener('focus', precargar, { once: true })
filtrar.addEventListener('pointerenter', precargar, { once: true })
document.getElementById('vistas')!.addEventListener('pointerenter', precargar, { once: true })

buscador.addEventListener('submit', (event) => {
  event.preventDefault()
  clearTimeout(espera)
  usar((m) => m.actualizar())
})
buscar.addEventListener('input', () => {
  clearTimeout(espera)
  precargar()
  espera = setTimeout(() => usar((m) => m.actualizar(true)), 80)
})
panel.addEventListener('change', () => usar((m) => m.actualizar()))
campo('borrar').addEventListener('click', borrar)
campo<HTMLButtonElement>('limpiar').addEventListener('click', () => {
  for (const f of filtrosSelect) f.value = ''
  reiteradas.checked = false
  usar((m) => m.actualizar())
})
filtrar.addEventListener('click', () => {
  precargar()
  panel.dataset.animar = ''
  panel.hidden = !panel.hidden
  filtrar.setAttribute('aria-expanded', String(!panel.hidden))
})

// Cambiar de pestaña (Brechas ↔ Empresas) u orden (por fecha o por riesgo) en cliente sin tocar el Worker.
document.addEventListener('click', (event) => {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
    return
  if (!(event.target instanceof Element)) return
  const enlace = event.target.closest<HTMLAnchorElement>('#vistas a, .orden')
  if (!enlace) return
  event.preventDefault()
  usar(
    (m) => m.navegarEnlace(enlace.href),
    () => location.assign(enlace.href),
  )
})

window.addEventListener('popstate', () =>
  usar(
    (m) => m.alVolver(),
    () => location.reload(),
  ),
)

document.addEventListener('keydown', (event) => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.isComposing)
    return
  if (event.key === 'Escape' && event.target === buscar) {
    event.preventDefault()
    if (buscar.value) borrar()
    else buscar.blur()
  }
  if (event.key === '/' && !document.activeElement?.matches('input,textarea,select,[contenteditable]')) {
    event.preventDefault()
    buscar.focus()
  }
})

// Botón «volver arriba» del listado, fusionado aquí para ahorrar una petición JS extra.
const boton = document.getElementById('arriba')
const ancla = document.getElementById('ancla-arriba')
if (boton && ancla) {
  new IntersectionObserver(
    ([entrada]) => {
      boton.classList.toggle('visible', !entrada.isIntersecting && entrada.boundingClientRect.top < 0)
    },
    { rootMargin: '200% 0px 0px 0px' },
  ).observe(ancla)
  boton.addEventListener('click', () => {
    const titulo = document.getElementById('titulo')!
    const suave = !matchMedia('(prefers-reduced-motion: reduce)').matches
    titulo.scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'start' })
    titulo.tabIndex = -1
    titulo.focus({ preventScroll: true })
  })
}

export {}
