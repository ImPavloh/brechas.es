const sinTildes = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function esProveedorAjeno(
  origen: { id: string; nombre: string } | undefined,
  empresaId: string,
  nombreEmpresa: string,
) {
  return Boolean(
    origen && origen.id !== empresaId && !sinTildes(origen.nombre).startsWith(sinTildes(nombreEmpresa)),
  )
}
