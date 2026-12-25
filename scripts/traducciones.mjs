// Las traducciones viven junto a las migraciones privadas. La clave es el texto
// original completo: una corrección nunca hereda una traducción desactualizada.
const campos = {
  brechas: ['resumen', 'titulo', 'hechos', 'datos', 'respuesta', 'consejo'],
  fuentes: ['titulo'],
  origenes: ['nombre', 'descripcion'],
  empresas: ['participacion_publica'],
  sanciones: ['nota'],
  certificaciones: ['nota', 'cubre'],
}

export function originales(registro) {
  const textos = new Set()
  for (const [tabla, nombres] of Object.entries(campos))
    for (const fila of registro[tabla])
      for (const nombre of nombres) if (fila[nombre]) textos.add(fila[nombre])
  return textos
}

export function comprobarTraduccion(es, ca) {
  if (typeof ca !== 'string' || !ca.trim() || ca !== ca.trim() || /\p{Cc}/u.test(ca))
    throw new Error('Traducción vacía o con caracteres de control: ' + es.slice(0, 60))
  // No se traducen importes, años, teléfonos, direcciones ni enlaces.
  const literales = (texto) =>
    (
      texto.match(
        /https?:\/\/[^\s)]+|[\w.%+-]*@[\w.-]+\.[a-z]{2,}|\b[\w-]+(?:\.[a-z-]+)+\b|\d+(?:[.,]\d+)*|[€%$]/gi,
      ) ?? []
    )
      .sort()
      .join(' ')
  if (literales(es) !== literales(ca))
    throw new Error('Han cambiado las cifras o los datos de contacto: ' + es + '\n' + ca)
}

export function traducirRegistro(registro) {
  const { traducciones } = registro
  const traducido = (texto) => {
    if (!texto) return texto
    const ca = traducciones.get(texto)
    if (!ca)
      throw new Error('Falta la traducción al catalán. Ejecuta bun run catala. ' + texto.slice(0, 60))
    return ca
  }
  const resultado = { ...registro }
  for (const [tabla, nombres] of Object.entries(campos))
    resultado[tabla] = registro[tabla].map((fila) => {
      const copia = { ...fila }
      for (const nombre of nombres) copia[nombre] = traducido(fila[nombre])
      return copia
    })
  resultado.historial = Map.groupBy(resultado.brechas, (b) => b.empresa)
  return resultado
}

export function comprobarTraducciones(registro) {
  const textos = originales(registro)
  const pendientes = [...textos].filter((texto) => !registro.traducciones.has(texto))
  if (pendientes.length)
    throw new Error(`Hay ${pendientes.length} textos pendientes de traducir. Ejecuta bun run catala.`)
  for (const es of textos) comprobarTraduccion(es, registro.traducciones.get(es))
  return textos.size
}
