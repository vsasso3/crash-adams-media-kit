import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { execFileSync } from 'node:child_process'
import process from 'node:process'

const url = 'https://github.com/vsasso3/crash-adams-media-kit/releases/download/partner-kit-media-dec22/partner-kit-media.tar'
const expected = 'e6cd5748cd756e37337266abf9df130d53f37de6a748f2210ca29cf3b00358c3'
const files = Object.entries(JSON.parse(await readFile('media-manifest.json', 'utf8')))

async function checksum(path) {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(path)) hash.update(chunk)
  return hash.digest('hex')
}

async function ready() {
  for (const [name, hash] of files) {
    try {
      if (await checksum(join('public', name)) !== hash) return false
    } catch (error) {
      if (error.code === 'ENOENT') return false
      throw error
    }
  }
  return true
}

// Only the build fetches the archive. Visitors stream individual files from the site.
if (!(await ready())) {
  const temp = await mkdtemp(join(tmpdir(), 'partner-media-'))
  try {
    const archive = process.env.KIT_MEDIA_ARCHIVE || join(temp, 'kit.tar')
    if (!process.env.KIT_MEDIA_ARCHIVE) {
      const response = await fetch(url, { signal: AbortSignal.timeout(900000) })
      if (!response.ok) throw Error('Media download failed, HTTP ' + response.status)
      await pipeline(response.body, createWriteStream(archive))
    }
    if (await checksum(archive) !== expected) throw Error('Incomplete or unexpected media archive')
    execFileSync('tar', ['-xf', archive, '-C', 'public'])
    if (!(await ready())) throw Error('Missing or invalid kit assets')
  } finally {
    await rm(temp, {recursive: true, force: true})
  }
}
console.log('Verified', files.length, 'partner kit assets')
