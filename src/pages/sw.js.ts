import type { APIRoute } from 'astro'
import { codigoSw } from '../data/sw'

export const prerender = true

export const GET: APIRoute = () =>
  new Response(codigoSw(import.meta.env.BRECHAS_BUILD), {
    headers: { 'Content-Type': 'text/javascript; charset=utf-8' },
  })
