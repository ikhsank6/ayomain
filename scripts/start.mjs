import { createServer } from 'node:http'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import sirv from 'sirv'

const root = fileURLToPath(new URL('../apps/portal/dist/', import.meta.url))
if (!existsSync(new URL('../apps/portal/dist/index.html', import.meta.url))) {
  throw new Error('Jalankan bun run build sebelum menjalankan server.')
}

const staticFiles = sirv(root, { etag: true })
const portal = sirv(root, { etag: true, single: true })
const host = process.env.HOST ?? '127.0.0.1'
const port = Number(process.env.PORT ?? 5173)

createServer((request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return
  }
  const missing = () => response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Halaman tidak ditemukan.')
  staticFiles(request, response, () => {
    const path = request.url.split('?')[0]
    if (!request.headers.accept?.includes('text/html') || /^\/(?:bundles|assets|art|api)(?:\/|$)/.test(path)) return missing()
    portal(request, response, missing)
  })
}).listen(port, host, () => console.log(`AyoMain tersedia di http://${host}:${port}`))
