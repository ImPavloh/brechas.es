const entidadesHtml: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#x27;',
}
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => entidadesHtml[c])
