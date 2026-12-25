/** Lee como máximo el límite real, incluso sin Content-Length y con el cuerpo fragmentado. */
export async function leerCuerpo(mensaje: Request | Response, limite: number) {
  const lector = mensaje.body?.getReader()
  if (!lector) return new Uint8Array()
  try {
    // Los mensajes normales llegan en un solo bloque. Si hay más, el búfer crece hasta el límite.
    const primero = await lector.read()
    if (primero.done) return new Uint8Array()
    let total = primero.value.byteLength
    let bytes: Uint8Array<ArrayBuffer> | undefined
    while (total <= limite) {
      const { done, value } = await lector.read()
      if (done) {
        if (bytes) return bytes.subarray(0, total)
        return primero.value.buffer instanceof ArrayBuffer
          ? new Uint8Array(primero.value.buffer, primero.value.byteOffset, total)
          : primero.value.slice()
      }
      if (total + value.byteLength > limite) break
      if (!bytes || bytes.byteLength < total + value.byteLength) {
        const capacidad = Math.max(4096, total * 2, total + value.byteLength)
        const nuevo = new Uint8Array(Math.min(limite, capacidad))
        nuevo.set(bytes ?? primero.value)
        bytes = nuevo
      }
      bytes.set(value, total)
      total += value.byteLength
    }
    await lector.cancel()
    return null
  } finally {
    lector.releaseLock()
  }
}

/** Acota también las respuestas de proveedores antes de decodificar el JSON. */
export async function leerJson(respuesta: Response, limite: number): Promise<unknown> {
  const bytes = await leerCuerpo(respuesta, limite)
  if (!bytes) throw Error('La respuesta supera el tamaño permitido')
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
}
