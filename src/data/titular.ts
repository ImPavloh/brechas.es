const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Lo que puede venir detrás del nombre sin que la frase quede coja: el final, una palabra en minúscula que
// no sea una conjunción («Movistar y O2») o una coma seguida de un complemento, nunca de una aposición.
const fin = String.raw`(?=$| (?!(?:y|e|i|o|u|ni) )\p{Ll}|, (?:con|sin|en|a|ya|tras|amb|sense|ja|posiblemente|possiblement|abiert[oa]s?|expuest[oa]s?|obert[ae]?s?|exposa(?:t|ts|da|des)|\p{Ll}+(?:ad|id)[oa]s?|\p{Ll}+(?:ades|ats)) )`
const articulo = String.raw`(?:la|el|los|las|els|les) `
// Palabras que piden un nombre detrás: «corredurías que usan MPM Software».
const pideNombre =
  'y|e|i|o|u|por|per|con|amb|para|contra|desde|des|sobre|entre|que|usan?|utilizan?|utilitzen?|servir|la|el|los|las|els|les|un|una|mi|my|de|del|en|a|al'

/** Quita de un titular el nombre de la empresa cuando ya lo encabeza. Si la frase quedaría coja, no lo toca. */
export function sinNombre(titulo: string, nombre: string) {
  const n = escapar(nombre)
  if (
    titulo.split(nombre).length !== 2 ||
    new RegExp(`en nom(?:bre)? (?:de |del |d’)(?:la )?${n}`, 'u').test(titulo)
  )
    return titulo
  const reglas: [RegExp, string | ((...m: string[]) => string)][] = [
    // «sistemas de ZeroTier, el servicio para…» → «sistemas del servicio para…»
    [
      new RegExp(String.raw` (de |en |a |d[’'])${n}, (el |la |los |las |els |les |un |una |l[’'])`, 'u'),
      (_, p, art) => {
        const prep = p.startsWith('d') ? 'de ' : p
        const contraida = art === 'el ' && prep !== 'en ' ? (prep === 'a ' ? 'al ' : 'del ') : prep + art
        return ' ' + (art === 'els ' && prep !== 'en ' ? (prep === 'a ' ? 'als ' : 'dels ') : contraida)
      },
    ],
    // «clientes de Olistic en un proveedor» → «clientes en un proveedor»
    [
      new RegExp(String.raw` (?:(?:de |en |a )(?:${articulo}|l[’'])?|del |al |d[’'])${n}${fin}`, 'u'),
      '',
    ],
    // «la agencia de viajes Destinia» → «la agencia de viajes»
    [new RegExp(String.raw`(?<= (?!(?:${pideNombre}) )[\p{Ll}·]+) ${n}${fin}`, 'u'), ''],
  ]
  for (const [regla, cambio] of reglas) {
    const corto = titulo.replace(regla, cambio as string)
    if (corto !== titulo) return corto.split(' ').length >= 4 ? corto : titulo
  }
  return titulo
}
