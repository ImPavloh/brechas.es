import clave from './clave.json'
import { accionAviso, claveDePrueba, esLocal, origenTurnstile } from './data/turnstile'

import { idioma } from './data/idioma'
const { t, lang } = idioma(location)

interface Turnstile {
  render(caja: HTMLElement, opciones: Record<string, unknown>): string
  remove(id: string): void
}
const claveTurnstile = esLocal(location.hostname) ? claveDePrueba : '0x4AAAAAAG8FFrtFwADYrRql'
const turnstileDe = () => (window as unknown as { turnstile?: Turnstile }).turnstile
let guion: Promise<Turnstile> | undefined

// Se descarga al enviar: quien solo lee la página no se conecta a Turnstile.
const cargarTurnstile = () =>
  (guion ??= new Promise<Turnstile>((resolve, reject) => {
    const listo = () => {
      const turnstile = turnstileDe()
      if (turnstile) resolve(turnstile)
      else reject(Error('Turnstile no está disponible'))
    }
    if (turnstileDe()) return listo()
    const script = document.createElement('script')
    script.src = origenTurnstile + '/turnstile/v0/api.js?render=explicit'
    script.onload = listo
    script.onerror = () => reject(Error('No se ha podido cargar Turnstile'))
    document.head.append(script)
  }).catch((error: unknown) => {
    guion = undefined
    throw error
  }))

/** El código que demuestra al Worker que envía una persona. Solo sirve una vez y durante cinco minutos. */
async function comprobar(caja: HTMLElement, alPedirAyuda: () => void) {
  const turnstile = await cargarTurnstile()
  let id: string | undefined
  try {
    return await new Promise<string>((resolve, reject) => {
      const fallo = () => {
        reject(Error('Turnstile no ha dado el visto bueno'))
        return true
      }
      id = turnstile.render(caja, {
        sitekey: claveTurnstile,
        action: accionAviso,
        // Turnstile todavía no ofrece el catalán entre sus idiomas.
        language: 'es',
        theme: document.documentElement.dataset.tema === 'oscuro' ? 'dark' : 'light',
        size: 'flexible',
        appearance: 'interaction-only',
        retry: 'never',
        callback: resolve,
        'before-interactive-callback': alPedirAyuda,
        'error-callback': fallo,
        'timeout-callback': fallo,
        'unsupported-callback': fallo,
      })
    })
  } finally {
    if (id) turnstile.remove(id)
  }
}

const formato = new Intl.NumberFormat(lang, { useGrouping: 'always' })
const cifradoDisponible = !!globalThis.crypto?.subtle
const codificador = new TextEncoder()
let clavePublica: Promise<CryptoKey> | undefined
const obtenerClave = () =>
  (clavePublica ??= crypto.subtle.importKey('jwk', clave, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, [
    'wrapKey',
  ]))

const nodosPorForm = new WeakMap<
  HTMLFormElement,
  {
    button: HTMLButtonElement
    estado: HTMLElement
    ayuda: HTMLElement
    usados: HTMLElement
    sinScript: HTMLElement
  }
>()

function nodosDe(form: HTMLFormElement) {
  let nodos = nodosPorForm.get(form)
  if (!nodos) {
    nodos = {
      button: form.querySelector<HTMLButtonElement>('button[type="submit"]')!,
      estado: form.querySelector<HTMLElement>('#estado')!,
      ayuda: form.querySelector<HTMLElement>('#minimo')!,
      usados: form.querySelector<HTMLElement>('#usados')!,
      sinScript: form.querySelector<HTMLElement>('#sin-script')!,
    }
    nodosPorForm.set(form, nodos)
  }
  return nodos
}

function actualizar(texto: HTMLTextAreaElement) {
  const { button, estado, ayuda, usados, sinScript } = nodosDe(texto.form!)
  const mensaje = texto.value.trim()
  const faltan = texto.minLength - mensaje.length
  usados.textContent = formato.format(texto.value.length)
  if (!texto.value)
    ayuda.textContent = t(`Mínimo ${texto.minLength} caracteres`, `Mínim ${texto.minLength} caràcters`)
  else if (faltan > 0)
    ayuda.textContent =
      faltan === 1
        ? t('Falta 1 carácter', 'Falta 1 caràcter')
        : t(`Faltan ${faltan} caracteres`, `Falten ${faltan} caràcters`)
  else ayuda.textContent = t('Solo texto', 'Només text')

  button.disabled =
    !cifradoDisponible || texto.readOnly || faltan > 0 || texto.value.length > texto.maxLength
  if (!cifradoDisponible)
    estado.textContent = t(
      'Para cifrar el aviso, abre la web por HTTPS en un navegador compatible con Web Crypto.',
      'Per xifrar l’avís, obre el web per HTTPS en un navegador compatible amb Web Crypto.',
    )
  sinScript.hidden = true
  return { button, estado, mensaje }
}

function iniciar() {
  const texto = document.querySelector<HTMLTextAreaElement>('#aviso textarea#texto')
  if (texto) actualizar(texto)
}

function mostrarRecibo(form: HTMLFormElement, recibido: boolean) {
  const recibo = form.querySelector<HTMLElement>('#recibo')!
  const texto = form.querySelector<HTMLTextAreaElement>('#texto')!
  form.querySelector<HTMLElement>('#redaccion')!.hidden = recibido
  recibo.hidden = !recibido
  const destino = recibido ? recibo : texto
  destino.focus({ preventScroll: true })
  destino.scrollIntoView({ block: 'nearest' })
}

document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return
  const otro = event.target.closest<HTMLButtonElement>('#aviso #otro')
  if (otro?.form) mostrarRecibo(otro.form, false)
})

document.addEventListener('input', (event) => {
  const texto = event.target
  if (!(texto instanceof HTMLTextAreaElement) || !texto.matches('#aviso #texto')) return
  const { estado } = actualizar(texto)
  if (cifradoDisponible) estado.textContent = ''
})

document.addEventListener('submit', async (event) => {
  const form = event.target
  if (!(form instanceof HTMLFormElement) || form.id !== 'aviso') return
  event.preventDefault()
  const texto = form.querySelector<HTMLTextAreaElement>('#texto')!
  const { button, estado, mensaje } = actualizar(texto)
  if (button.disabled) return

  button.disabled = texto.readOnly = true
  button.setAttribute('aria-busy', 'true')
  estado.textContent = ''
  const sinComprobar = t(
    'No hemos podido comprobar que no eres un programa. Inténtalo de nuevo, desactiva los bloqueadores en esta página o escríbenos por correo.',
    'No hem pogut comprovar que no ets un programa. Torna-ho a provar, desactiva els blocadors en aquesta pàgina o escriu-nos per correu.',
  )
  try {
    const codigo = await comprobar(form.querySelector<HTMLElement>('#comprobacion')!, () => {
      estado.textContent = t(
        'Marca la casilla para terminar de enviar el aviso.',
        'Marca la casella per acabar d’enviar l’avís.',
      )
    }).catch(() => undefined)
    if (!codigo) {
      estado.textContent = sinComprobar
      return
    }
    estado.textContent = ''
    const [pub, key] = await Promise.all([
      obtenerClave(),
      crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']),
    ])
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const [wrapped, data] = await Promise.all([
      crypto.subtle.wrapKey('raw', key, pub, 'RSA-OAEP'),
      crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, codificador.encode(mensaje)),
    ])
    const res = await fetch('/api/aviso', {
      method: 'POST',
      credentials: 'omit',
      redirect: 'error',
      headers: { 'X-Turnstile': codigo },
      body: new Blob([wrapped, iv, data], { type: 'application/octet-stream' }),
    })
    // 409: el navegador ha repetido el envío y ya estaba guardado.
    if (res.status === 201 || res.status === 409) {
      texto.value = ''
      mostrarRecibo(form, true)
    } else {
      estado.textContent =
        res.status === 429
          ? t(
              'Demasiados intentos. Espera un minuto y vuelve a intentarlo.',
              'Massa intents. Espera un minut i torna-ho a provar.',
            )
          : res.status === 403
            ? sinComprobar
            : t(
                'No se pudo guardar el aviso. Vuelve a intentarlo más tarde.',
                'No s’ha pogut desar l’avís. Torna-ho a provar més tard.',
              )
    }
  } catch {
    estado.textContent = t(
      'No hemos podido confirmar el envío. Comprueba tu conexión e inténtalo de nuevo.',
      'No hem pogut confirmar l’enviament. Comprova la connexió i torna-ho a provar.',
    )
  } finally {
    button.removeAttribute('aria-busy')
    texto.readOnly = false
    actualizar(texto)
  }
})

iniciar()
window.addEventListener('pageshow', iniciar)

fetch('/api/correo')
  .then((res) => res.json())
  .then(({ activo }) => {
    if (!activo) {
      document.getElementById('correo')!.hidden = true
      document.getElementById('pendiente')!.hidden = false
    }
  })
  .catch(() => {})
