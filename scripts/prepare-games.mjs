import { cp, mkdir, readdir, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const source = join(root, 'games')
const target = join(root, 'apps/portal/public/bundles')
const entries = await readdir(source, { withFileTypes: true })

await rm(target, { force: true, recursive: true })
await mkdir(target, { recursive: true })
for (const entry of entries) {
  if (entry.isDirectory()) await cp(join(source, entry.name, 'dist'), join(target, entry.name), { recursive: true })
}
