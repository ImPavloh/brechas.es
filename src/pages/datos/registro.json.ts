import type { APIRoute } from 'astro'
import { esCa } from '../../data/idioma'
import { registro } from 'virtual:registro-estatico'

export const prerender = true

export const GET: APIRoute = ({ url }) => Response.json(registro(esCa(url.pathname)).registroCliente)
