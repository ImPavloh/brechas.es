// Cada archivo recibe su propio DOM y sus propios módulos, incluso si comparte la vista previa.
import { afterAll } from 'bun:test'
import type { Window } from 'happy-dom'
import { arrancar } from './previa'

// Los scripts se importan de la compilación y happy-dom no descarga CSS.
const { happyDOM } = window as unknown as Window
happyDOM.settings.handleDisabledFileLoadingAsSuccess = true

let puerto = process.env.BRECHAS_PUERTO_E2E
if (!puerto) {
  // Conserva el uso directo de bun test para ejecutar un solo archivo.
  const previa = await arrancar()
  afterAll(previa.parar)
  puerto = previa.puerto
}
if (!/^\d{1,5}$/.test(puerto) || Number(puerto) < 1 || Number(puerto) > 65535)
  throw new Error('El puerto de la vista previa no es válido')
process.env.E2E_URL = 'http://localhost:' + puerto
