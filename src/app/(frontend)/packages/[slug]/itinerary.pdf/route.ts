import { getPackage, getPackages, getSiteSettings } from '@/lib/travel-data'

export async function generateStaticParams() {
  return (await getPackages()).map((item) => ({ slug: item.slug }))
}

const escapePDF = (text: string) =>
  text.replaceAll('\\', '\\\\').replaceAll('(', '\\(').replaceAll(')', '\\)')
const wrap = (text: string, limit = 88) => {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    if (`${line} ${word}`.trim().length > limit) {
      lines.push(line)
      line = word
    } else line = `${line} ${word}`.trim()
  }
  if (line) lines.push(line)
  return lines
}

function createPDF(lines: string[]) {
  const pages: string[][] = []
  for (let i = 0; i < lines.length; i += 42) pages.push(lines.slice(i, i + 42))
  const objects: string[] = ['']
  objects.push('<< /Type /Catalog /Pages 2 0 R >>')
  const pageIds = pages.map((_, index) => 4 + index * 2)
  objects.push(
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`,
  )
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')
  pages.forEach((page, index) => {
    const pageId = 4 + index * 2
    const contentId = pageId + 1
    objects[pageId] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>`
    const commands = page
      .map(
        (line, lineIndex) =>
          `BT /F1 ${lineIndex === 0 && index === 0 ? 18 : 10} Tf 48 ${794 - lineIndex * 17} Td (${escapePDF(line)}) Tj ET`,
      )
      .join('\n')
    objects[contentId] = `<< /Length ${commands.length} >>\nstream\n${commands}\nendstream`
  })
  let pdf = '%PDF-1.4\n'
  const offsets = [0]
  for (let i = 1; i < objects.length; i++) {
    offsets[i] = pdf.length
    pdf += `${i} 0 obj\n${objects[i]}\nendobj\n`
  }
  const xref = pdf.length
  pdf += `xref\n0 ${objects.length}\n0000000000 65535 f \n`
  for (let i = 1; i < objects.length; i++)
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`
  pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  return new TextEncoder().encode(pdf)
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const [item, settings] = await Promise.all([getPackage((await params).slug), getSiteSettings()])
  if (!item) return new Response('Not found', { status: 404 })
  const destination =
    item.destination && typeof item.destination === 'object' ? item.destination.name : ''
  const lines = [
    'ESCAPDE TRAVELS',
    settings.tagline,
    '',
    item.title,
    `${destination} | ${item.days} Days / ${item.nights} Nights`,
    `Package: ${item.identifier}`,
    '',
    ...item.itinerary.flatMap((day) => [
      `DAY ${String(day.day).padStart(2, '0')} - ${day.title.toUpperCase()} | ${day.location}`,
      ...wrap(day.description),
      ...(day.activities ?? []).flatMap((activity) => wrap(`- ${activity.text}`)),
      ...(day.meals?.length ? [`Meals: ${day.meals.join(', ')}`] : []),
      ...(day.transfer ? wrap(`Transfer: ${day.transfer}`) : []),
      ...(day.accommodation ? wrap(`Stay: ${day.accommodation}`) : []),
      '',
    ]),
    'INCLUSIONS',
    ...(item.inclusions ?? []).flatMap((entry) => wrap(`- ${entry.text}`)),
    '',
    'EXCLUSIONS',
    ...(item.exclusions ?? []).flatMap((entry) => wrap(`- ${entry.text}`)),
    '',
    'CONTACT',
    `${settings.phone} | ${settings.email}`,
    settings.address,
    'Illustrative package. Final quotation depends on dates, availability and preferences.',
  ]
  const filename = `${item.slug}-itinerary.pdf`
  return new Response(createPDF(lines), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  })
}
