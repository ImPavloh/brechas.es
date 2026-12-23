import { codigoDatos, type Dato } from './guias.ts'

// Se buscan en el texto en minúsculas y sin tildes.
const patrones: [letra: string, patron: RegExp][] = [
  [
    'n',
    /\bnombres?\b(?! de usuario| y clave de la red)|\bapellidos?\b|datos identificativos|datos (basicos|de (identidad|identificacion))/,
  ],
  [
    'g',
    /(copias?|imagen|imagenes|fotocopias?|fotos?|fotografias?) (escaneadas? )?(de los?|del|de) (dni|documento|pasaporte)|documentos? de identidad escaneados?|el documento escaneado|\bdni( o nie)? (y su archivo|\([^)]*imagen)/,
  ],
  [
    'h',
    /\bfoto(grafia)?s?\b(?! (de los?|del|de) (dni|documento|pasaporte))|\bselfie?s?\b|imagen del rostro/,
  ],
  ['f', /(fecha|ano|lugar) (y el lugar )?de nacimiento/],
  ['e', /\bcorreos?\b(?! postal)/],
  ['o', /\btelefonos?\b|\bmoviles\b|\bmovil\b/],
  ['a', /\bdireccion(es)?\b(?! (ip|de correo|del? correo|electronica|profesional))|\bdomicilios?\b/],
  ['q', /seguridad social/],
  ['x', /\bsexo\b|(?<!violencia de )\bgenero\b|\bnacionalidad\b|estado civil/],
  [
    'l',
    /\bnominas?\b(?! de (empleados|la plantilla))|salariales|laborales|\bpuestos?\b|curriculos?|\bprofesion\b|situacion laboral|academicos?|\bnotas?\b(?! guardadas| de sesion)|curso realizado|demandante de empleo|perfil profesional/,
  ],
  ['k', /\bpolizas?\b|\bcontratos?\b|\bcups\b|comercializadora|productos? contratados?/],
  [
    'p',
    /\bpedidos?\b|(?<!tarjeta para )\bcompras?\b|comprados|precio del producto|(?<!se cobran las )\bfacturas?\b|historial de facturacion/,
  ],
  [
    'r',
    /\breservas?\b|\bestancia\b|\bbilletes?\b|\btrayectos\b|\bhotel(es)?\b|\bviajes\b|alojamiento|datos de vuelos/,
  ],
  ['v', /\bmatriculas?\b|bastidor/],
]

const sinTildes = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
/** Desde aquí, la frase dice qué queda fuera, qué se ignora o qué asegura solo el atacante. */
const descarte =
  /\b(no|ni|sin|exclu\w+|descart\w+|niega|nego|atacantes? (dicen?|afirm\w+|asegur\w+)|qilin afirma|los atacantes aseguran)\b.*/
const sinConfirmar = /^(no hay datos afectados confirmados|sin confirmar|no ha confirmado)/

/**
 * Letras de `cruzables` que cita el texto de una ficha. Los datos con guía salen de `expuestos`, que se
 * revisa a mano. El resto se busca en el texto, sin lo que la entidad excluye.
 */
export function detallar(texto: string, expuestos: Dato[]) {
  const limpio = sinTildes(texto)
  const afirmado = sinConfirmar.test(limpio)
    ? ''
    : limpio
        // Lo que sigue a «De la plantilla» es de empleados, y la lista es de clientes.
        .replace(/(^|\. )de la plantilla.*/, '')
        .split(/[.;:]\s+/)
        .filter((frase) => !frase.includes('fue un error'))
        .map((frase) => frase.replace(descarte, ''))
        .join('. ')
  const contacto = expuestos.includes('contacto')
  const letras = patrones
    .filter(([letra, patron]) => (contacto || !'eoa'.includes(letra)) && patron.test(afirmado))
    .map(([letra]) => letra)
  const detallado = letras.some((letra) => 'eoa'.includes(letra))
  const guias = codigoDatos(expuestos.filter((dato) => dato !== 'contacto' || !detallado))
  return guias + letras.join('')
}
