import { existsSync } from 'node:fs'
import { assets, raiz } from './navegador'

/** Arranca el Worker en un puerto libre y devuelve cómo cerrarlo. */
export async function arrancar() {
  if (!existsSync(assets)) throw new Error('No hay compilación: ejecuta antes bun run build')
  const libre = Bun.serve({ hostname: 'localhost', port: 0, fetch: () => new Response() })
  const puerto = String(libre.port)
  await libre.stop(true)
  const servidor = Bun.spawn(
    ['node', 'node_modules/astro/bin/astro.mjs', 'preview', '--ignore-lock', '--port', puerto],
    { cwd: raiz, stdout: 'ignore', env: { ...process.env, TURNSTILE: 'local' } },
  )
  const parar = async () => {
    if (servidor.exitCode === null) servidor.kill()
    await servidor.exited
  }
  // Bun.fetch no admite el AbortSignal de happy-dom. El plazo cubre todo el arranque.
  const limite = setTimeout(() => servidor.kill(), 20_000)
  try {
    while (servidor.exitCode === null) {
      const res = await Bun.fetch('http://localhost:' + puerto + '/robots.txt', {
        redirect: 'error',
      }).catch(() => null)
      await res?.body?.cancel()
      if (res?.ok) return { puerto, parar }
      await Bun.sleep(25)
    }
    throw new Error('La vista previa no ha arrancado en el puerto ' + puerto)
  } catch (error) {
    await parar()
    throw error
  } finally {
    clearTimeout(limite)
  }
}

if (import.meta.main) {
  const { puerto, parar } = await arrancar()
  try {
    const pruebas = Bun.spawn([process.execPath, 'test', '--isolate', ...Bun.argv.slice(2)], {
      cwd: raiz,
      stdio: ['inherit', 'inherit', 'inherit'],
      env: { ...process.env, BRECHAS_PUERTO_E2E: puerto },
    })
    process.exitCode = await pruebas.exited
  } finally {
    await parar()
  }
}
