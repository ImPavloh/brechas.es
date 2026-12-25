import { articleData, fecha } from './registro.ts'

export const modeloAepd = 'https://www.aepd.es/documento/formulario-derecho-de-acceso.pdf'
export const modeloSupresion = 'https://www.aepd.es/documento/formulario-derecho-de-supresion.pdf'
export const asunto = 'Solicitud de acceso a mis datos personales'
export const asuntoSupresion = 'Solicitud de supresión de mis datos personales'

export const asuntoCa = 'Sol·licitud d’accés a les meves dades personals'
export const asuntoSupresionCa = 'Sol·licitud de supressió de les meves dades personals'

const salutacio = (entitat?: string, avis?: string) =>
  `A l’atenció de la persona responsable de protecció de dades${entitat ? ' (' + entitat + ')' : ''}:

Em dic [nom i cognoms].${avis ? ` Us escric per la bretxa de seguretat de què es va avisar ${articleData(avis)}${fecha(avis, false, true)}.` : ''}`

const signatura = `Em podeu identificar per aquest correu. Si us cal res més, digueu-me quina dada necessiteu. No adjunto el DNI perquè no és necessari per a aquesta sol·licitud.

Atentament,
[nom i cognoms]`

const saludo = (entidad?: string, aviso?: string) =>
  `A la persona responsable de protección de datos${entidad ? ' de ' + entidad : ''}:

Me llamo [nombre y apellidos].${aviso ? ` Les escribo por la brecha de seguridad de la que se avisó el ${fecha(aviso)}.` : ''}`

const firma = `Me pueden identificar por este correo. Si necesitan algo más, díganme qué dato. No adjunto mi DNI porque no es necesario para esta solicitud.

Un saludo,
[nombre y apellidos]`

/**
 * Solicitud del derecho de acceso, resumida del modelo de la AEPD, con la información que el artículo 34
 * del RGPD exige dar a los afectados por una brecha. Algunos programas de correo cortan los enlaces de más
 * de 2.000 caracteres: `bun run verificar` avisa si se pasa.
 */
export function solicitud(entidad?: string, aviso?: string, ca = false) {
  if (ca)
    return `${salutacio(entidad, aviso)}

D’acord amb l’article 15 del RGPD, us demano que em faciliteu gratuïtament i en el termini d’un mes:

1. Si alguna bretxa ha afectat les meves dades i quines.
2. Una còpia de les dades que teniu sobre mi.
3. Per a què les feu servir i amb qui les compartiu, també fora de la UE.
4. Quant de temps les conservareu.
5. D’on les heu obtingudes, si no us les he donat jo.
6. Si preneu decisions automàtiques amb aquestes dades i com ho feu.

Si una bretxa ha afectat les meves dades, també us demano la informació de l’article 34 del RGPD: què ha passat, quines conseqüències pot tenir per a mi i quines mesures heu pres o prendreu per reduir-les.

${signatura}`
  return `${saludo(entidad, aviso)}

Según el artículo 15 del RGPD, pido que me faciliten gratis y en el plazo de un mes:

1. Si alguna brecha ha afectado a mis datos y a cuáles.
2. Una copia de los datos que tienen sobre mí.
3. Para qué los usan y con quién los comparten, también fuera de la UE.
4. Cuánto tiempo los van a guardar.
5. De dónde salieron, si no los di yo.
6. Si toman decisiones automáticas con ellos y cómo.

Si una brecha ha afectado a mis datos, pido también la información que recoge el artículo 34 del RGPD: qué ocurrió, qué consecuencias puede tener para mí y qué medidas han tomado o van a tomar para reducirlas.

${firma}`
}

/** Solicitud del derecho de supresión, resumida del modelo de la AEPD, para quien ya no es cliente. */
export function supresion(entidad?: string, aviso?: string, ca = false) {
  if (ca)
    return `${salutacio(entidad, aviso)} Ja no soc client ni tinc cap relació amb vosaltres.

D’acord amb l’article 17 del RGPD, us demano que suprimiu les meves dades personals, perquè ja no són necessàries per a la finalitat per a la qual les vau recollir, i que em confirmeu el resultat en el termini d’un mes.

Si la llei us obliga a conservar alguna dada, digueu-me quina, per què i fins quan. Mentrestant l’heu de bloquejar, com exigeix l’article 32 de la Llei orgànica 3/2018. Si heu comunicat les meves dades a altres entitats, us demano que els comuniqueu la supressió i em digueu quines són (article 19 del RGPD).

${signatura}`
  return `${saludo(entidad, aviso)} Ya no soy cliente ni tengo ninguna relación con ustedes.

Según el artículo 17 del RGPD, pido que borren mis datos personales, porque ya no son necesarios para el fin con el que los recogieron, y que me confirmen el resultado en el plazo de un mes.

Si la ley les obliga a guardar alguno, díganme cuál, por qué y hasta cuándo. Mientras tanto, deben bloquearlo, como exige el artículo 32 de la Ley Orgánica 3/2018. Si han comunicado mis datos a otras entidades, pido que les comuniquen la supresión y me digan cuáles son (artículo 19 del RGPD).

${firma}`
}

export const correo = (destino: string, texto: string, tema = asunto) =>
  `mailto:${destino}?subject=${encodeURIComponent(tema)}&body=${encodeURIComponent(texto.replaceAll('\n', '\r\n'))}`
