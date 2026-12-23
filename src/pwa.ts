// Instalación como aplicación: registra el service worker y muestra el botón del menú solo si se puede instalar.
interface EventoInstalar extends Event {
  prompt(): Promise<unknown>
}

if (import.meta.env.PROD) navigator.serviceWorker?.register('/sw.js').catch(() => {})

const boton = document.getElementById('instalar') as HTMLButtonElement
const ayuda = document.getElementById('instalar-ayuda')!
let evento: EventoInstalar | undefined

addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  evento = e as EventoInstalar
  boton.hidden = false
})
addEventListener('appinstalled', () => {
  boton.hidden = true
})

// iOS no deja abrir el diálogo desde la web: se explica cómo hacerlo. Solo allí existe «standalone».
const { standalone } = navigator as Navigator & { standalone?: boolean }
if (standalone === false && navigator.maxTouchPoints > 1) {
  boton.hidden = false
  boton.setAttribute('aria-expanded', 'false')
  boton.setAttribute('aria-controls', ayuda.id)
}

boton.addEventListener('click', () => {
  if (evento) {
    // Cada evento sirve para una sola vez. Si se puede volver a instalar, el navegador lanza otro.
    evento.prompt().catch(() => {})
    evento = undefined
    boton.hidden = true
    return
  }
  ayuda.hidden = !ayuda.hidden
  boton.setAttribute('aria-expanded', String(!ayuda.hidden))
})
