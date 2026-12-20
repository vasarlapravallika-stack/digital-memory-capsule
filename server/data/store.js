import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DB_FILE = path.join(__dirname, 'db.json')

const DEFAULT_DATA = {
  users: [],
  memories: [],
}

export async function readStore() {
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8')
    const parsed = JSON.parse(raw)
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      memories: Array.isArray(parsed.memories) ? parsed.memories : [],
    }
  } catch (err) {
    if (err.code === 'ENOENT') {
      await writeStore(DEFAULT_DATA)
      return { ...DEFAULT_DATA }
    }
    throw err
  }
}

export async function writeStore(data) {
  await fs.mkdir(path.dirname(DB_FILE), { recursive: true })
  await fs.writeFile(DB_FILE, JSON.stringify(data, null, 2), 'utf8')
}
