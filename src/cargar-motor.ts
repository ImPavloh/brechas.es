import type { RegistroCliente } from 'virtual:registro-estatico'

// Al interactuar con el buscador, el índice y el módulo se piden en paralelo.
// La promesa se captura de inmediato por si falla la red antes de que llegue el JS.
export async function prepararMotor(modulo: Promise<typeof import('./registro-motor')>) {
  const indice = fetch(
    `${document.documentElement.lang === 'ca' ? '/ca' : ''}/datos/registro.json?v=${import.meta.env.BRECHAS_BUILD}`,
  )
    .then((res) => (res.ok ? (res.json() as Promise<RegistroCliente>) : null))
    .catch(() => null)
  const motor = await modulo
  motor.iniciar(indice)
  return motor
}
