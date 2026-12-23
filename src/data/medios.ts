interface Medio {
  /** Nombre del logo en public/medios/<id>.svg. */
  id: string
  nombre: string
  titular: string
  url: string
  /** Tamaño del logo en píxeles. El alto se ajusta a ojo para que todos pesen lo mismo. */
  ancho: number
  alto: number
}

/** Noticias sobre brechas.es que enlaza la portada. */
export const medios: Medio[] = [
  {
    id: 'xataka',
    nombre: 'Xataka',
    titular:
      'España vive una oleada de ciberataques, así que un dev ha hecho un registro público para seguirlos todos',
    url: 'https://www.xataka.com/seguridad/espana-vive-oleada-ciberataques-asi-que-dev-ha-hecho-registro-publico-para-seguirlos-todos',
    ancho: 121,
    alto: 45,
  },
  {
    id: 'elespanol',
    nombre: 'El Español',
    titular:
      'Miguel Durán está harto de que se filtren sus datos: ha creado una web que registra todas las brechas de seguridad de España',
    url: 'https://www.elespanol.com/omicrono/tecnologia/20261222/miguel-duran-harto-filtren-datos-creado-web-registra-todas-brechas-seguridad-espana/1003744502338_0.html',
    ancho: 150,
    alto: 29,
  },
  {
    id: '20minutos',
    nombre: '20minutos',
    titular:
      'Un programador español crea una web para consultar qué empresas han sufrido ciberataques y los datos filtrados',
    url: 'https://www.20minutos.es/tecnologia/ciberseguridad/web-consultar-empresas-ciberataques-datos-personales-filtrados-brechas-espana_7076351_0.html',
    ancho: 51,
    alto: 52,
  },
  {
    id: 'larazon',
    nombre: 'La Razón',
    titular:
      'Así es la web española que recopila todas las empresas que han perdido datos por fallos de seguridad',
    url: 'https://www.larazon.es/economia/asi-es-la-web-espanola-que-recopila-todas-las-empresas-que-han-perdido-datos-por-fallos-de-seguridad_202612176b242264ca3ee244ee06b260.html',
    ancho: 150,
    alto: 28,
  },
  {
    id: 'eleconomista',
    nombre: 'elEconomista.es',
    titular:
      'Cómo saber qué ciberataques han ocurrido en España y comprobar si han filtrado tu DNI o datos bancarios',
    url: 'https://www.eleconomista.es/tecnologia/noticias/14037936/12/26/como-saber-que-ciberataques-han-ocurrido-en-espana-y-comprobar-si-han-filtrado-tu-dni-o-datos-bancarios.html',
    ancho: 184,
    alto: 21,
  },
  {
    id: 'expansion',
    nombre: 'Expansión',
    titular:
      '¿Cómo saber si le han robado los datos?: Guía para actuar ante la oleada de ciberataques',
    url: 'https://www.expansion.com/tecnologia/2026/12/21/le-han-robado-datos-guia-actuar-oleada-ciberataques.html',
    ancho: 137,
    alto: 29,
  },
  {
    id: 'eldebate',
    nombre: 'El Debate',
    titular:
      'De Renfe a Vox: el diciembre negro que ha puesto en jaque a la ciberseguridad española',
    url: 'https://www.eldebate.com/sociedad/20261222/renfe-vox-diciembre-negro-puesto-jaque-ciberseguridad-espanola_494053.html',
    ancho: 167,
    alto: 16,
  },
  {
    id: 'microsiervos',
    nombre: 'Microsiervos',
    titular:
      'Brechas.es, un inventario de empresas que han perdido nuestros datos por ahí por fallos de seguridad y filtraciones',
    url: 'https://www.microsiervos.com/archivo/seguridad/brechas-es-inventario-empresas-datos-perdidos.html',
    ancho: 159,
    alto: 21,
  },
]
