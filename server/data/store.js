import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DB_FILE = path.join(__dirname, 'db.json')

const DEFAULT_DATA = {
  users: [],
  memories: [],
  reminders: [],
}

let writeQueue = Promise.resolve()

export async function readStore() {
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8')
    const parsed = JSON.parse(raw)
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      memories: Array.isArray(parsed.memories) ? parsed.memories : [],
      reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
    }
  } catch (err) {
    if (err.code === 'ENOENT') {
      await writeStore(DEFAULT_DATA)
      return { users: [], memories: [], reminders: [] }
    }
    throw err
  }
}

/**
 * Serialized atomic write (temp file -> rename) to prevent JSON corruption
 * under concurrent requests.
 */
export function writeStore(data) {
  const payload = JSON.stringify(data, null, 2)
  const tempFile = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`

  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(path.dirname(DB_FILE), { recursive: true })
    await fs.writeFile(tempFile, payload, 'utf8')
    await fs.rename(tempFile, DB_FILE)
  })

  return writeQueue
}
