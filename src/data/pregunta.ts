import { fecha } from './registro.ts'

export const modeloAepd = 'https://www.aepd.es/documento/formulario-derecho-de-acceso.pdf'
export const asunto = 'Solicitud de acceso a mis datos personales'

/**
 * Solicitud del derecho de acceso, resumida del modelo de la AEPD. Algunos programas de correo cortan
 * los enlaces de más de 2.000 caracteres: `pnpm test` avisa si se pasa.
 */
export function solicitud(entidad?: string, aviso?: string) {
  const brecha = aviso
    ? ` Les escribo por la brecha de seguridad de la que se avisó el ${fecha(aviso)}.`
    : ''
  return `A la persona responsable de protección de datos${entidad ? ' de ' + entidad : ''}:

Me llamo [nombre y apellidos].${brecha}

Según el artículo 15 del RGPD, pido que me faciliten gratis y en el plazo de un mes:

1. Si alguna brecha ha afectado a mis datos y a cuáles.
2. Una copia de los datos que tienen sobre mí.
3. Para qué los usan y con quién los comparten, también fuera de la UE.
4. Cuánto tiempo los van a guardar.
5. De dónde salieron, si no los di yo.
6. Si toman decisiones automáticas con ellos y cómo.

Me pueden identificar por este correo. Si necesitan algo más, díganme qué dato. No adjunto mi DNI porque no es necesario para esta solicitud.

Un saludo,
[nombre y apellidos]`
}

export const correo = (destino: string, texto: string) =>
  `mailto:${destino}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(texto.replaceAll('\n', '\r\n'))}`
