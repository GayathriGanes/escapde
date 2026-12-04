import 'dotenv/config'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import {
  findImageKitAssetByFilename,
  getImageKitUrlEndpoint,
  IMAGEKIT_MEDIA_FOLDER,
  isImageKitConfigured,
  uploadMediaToImageKit,
} from '../src/lib/imagekit.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const BACKUP_MEDIA_DIR = path.resolve(__dirname, '../../../backups/media-assets')

const MIME_BY_EXT: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
}

async function main() {
  const dryRun = process.argv.includes('--dry-run')
  const overwrite = process.argv.includes('--overwrite')

  console.log('====================================================')
  console.log('  Escapde Travels – ImageKit Media Migration')
  console.log('====================================================\n')

  if (!fs.existsSync(BACKUP_MEDIA_DIR)) {
    console.error(`[migrate-media-imagekit] Source folder not found: ${BACKUP_MEDIA_DIR}`)
    process.exit(1)
  }

  if (!isImageKitConfigured()) {
    console.error('[migrate-media-imagekit] Missing required ImageKit environment variables.')
    console.error('Please set: IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, IMAGEKIT_URL_ENDPOINT')
    process.exit(1)
  }

  const endpoint = getImageKitUrlEndpoint()
  const files = fs
    .readdirSync(BACKUP_MEDIA_DIR)
    .filter((name) => Object.prototype.hasOwnProperty.call(MIME_BY_EXT, path.extname(name).toLowerCase()))
    .sort()

  if (files.length === 0) {
    console.error('[migrate-media-imagekit] No image files found in backups/media-assets/.')
    process.exit(1)
  }

  console.log(`Target ImageKit endpoint: ${endpoint}`)
  console.log(`Target ImageKit folder:   ${IMAGEKIT_MEDIA_FOLDER}`)
  console.log(`Source files found:       ${files.length}`)
  console.log(`Mode: ${dryRun ? 'DRY RUN (no uploads)' : overwrite ? 'OVERWRITE' : 'SKIP EXISTING'}\n`)

  let uploaded = 0
  let skipped = 0

  for (const filename of files) {
    const ext = path.extname(filename).toLowerCase()
    const mimeType = MIME_BY_EXT[ext]
    const filePath = path.join(BACKUP_MEDIA_DIR, filename)
    const buffer = fs.readFileSync(filePath)

    const existingUrl = await findImageKitAssetByFilename(filename)
    if (existingUrl && !overwrite) {
      console.log(`- SKIP ${filename} -> already exists (${existingUrl})`)
      skipped++
      continue
    }

    if (dryRun) {
      console.log(
        `- WOULD UPLOAD ${filename} (${Math.round(buffer.length / 1024)} KB, ${mimeType}) -> ${IMAGEKIT_MEDIA_FOLDER}/${filename}`,
      )
      uploaded++
      continue
    }

    const result = await uploadMediaToImageKit({
      fileName: filename,
      buffer,
      mimeType,
      folder: IMAGEKIT_MEDIA_FOLDER,
      useUniqueFileName: false,
      overwriteFile: overwrite,
    })
    console.log(`✓ UPLOADED ${filename} (${Math.round(buffer.length / 1024)} KB) -> ${result.url}`)
    uploaded++
  }

  console.log('\n----------------------------------------------------')
  console.log(`Summary: ${uploaded} uploaded${dryRun ? ' (dry-run)' : ''}, ${skipped} skipped.`)
  console.log('Database Media IDs, filenames, and URLs were NOT modified.')
  console.log('====================================================\n')
}

main().catch((err) => {
  console.error('[migrate-media-imagekit] Failed:', err instanceof Error ? err.message : err)
  process.exit(1)
})
