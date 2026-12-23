/** Imagen con los logos de todas las empresas. Al ser la misma para todos, no revela cuáles ha marcado nadie. */
export const rutaMosaico = '/logos/todos.avif'
export const columnas = 22

/** Posición del logo en `background-position`, según el puesto de la empresa en el registro. */
export function posicion(indice: number, total: number) {
  const filas = Math.ceil(total / columnas)
  const parte = (n: number, de: number) => (de > 1 ? (n / (de - 1)) * 100 : 0) + '%'
  return `${parte(indice % columnas, columnas)} ${parte(Math.floor(indice / columnas), filas)}`
}
