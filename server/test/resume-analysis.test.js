import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import JSZip from 'jszip'
import { detectResumeFormat, extractResume, structureResume } from '../src/services/resumes/parser.js'
import { LocalResumeStorage } from '../src/services/resumes/storage.js'
import { scoreResume } from '../src/services/analysis/scoring.js'

async function makeDocx(text) {
  const zip = new JSZip()
  zip.file('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
  zip.file('_rels/.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>')
  zip.file('word/document.xml', `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${text.split('\n').map((line) => `<w:p><w:r><w:t>${line}</w:t></w:r></w:p>`).join('')}<w:sectPr/></w:body></w:document>`)
  return zip.generateAsync({ type: 'nodebuffer' })
}

function makePdf(text) {
  const escaped = text.replaceAll('\\', '\\\\').replaceAll('(', '\\(').replaceAll(')', '\\)')
  const stream = `BT /F1 12 Tf 72 720 Td (${escaped}) Tj ET`
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
  ]
  let pdf = '%PDF-1.4\n'
  const offsets = [0]
  for (const [index, object] of objects.entries()) {
    offsets.push(Buffer.byteLength(pdf))
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`
  }
  const xrefOffset = Buffer.byteLength(pdf)
  pdf += `xref\n0 ${offsets.length}\n0000000000 65535 f \n`
  pdf += offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')
  pdf += `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
  return Buffer.from(pdf)
}

test('DOCX parser extracts supplied text and sections without filling absent details', async () => {
  const buffer = await makeDocx('Alex Example\nalex@example.com\nSkills\nReact, TypeScript\nExperience\nBuilt a React application.')
  const format = await detectResumeFormat(buffer, 'resume.docx')
  const parsed = await extractResume(buffer, format.extension)
  assert.equal(parsed.content.fullName, 'Alex Example')
  assert.equal(parsed.content.email, 'alex@example.com')
  assert.deepEqual(parsed.content.skills, ['React', 'TypeScript'])
  assert.equal(parsed.content.phone, null)
  assert.match(parsed.text, /Built a React application/)
})

test('upload type validation rejects content that only claims a supported extension', async () => {
  await assert.rejects(detectResumeFormat(Buffer.from('this is not a PDF'), 'resume.pdf'), { code: 'INVALID_FILE_TYPE' })
})

test('PDF parser extracts text from a genuine PDF document', async () => {
  const pdf = makePdf('Alex Example - alex@example.com - React engineer')
  const format = await detectResumeFormat(pdf, 'resume.pdf')
  const parsed = await extractResume(pdf, format.extension)
  assert.match(parsed.text, /Alex Example/)
  assert.equal(parsed.content.email, 'alex@example.com')
})

test('section detection only returns content present in the source text', () => {
  const content = structureResume('Jane Example\nSkills\nReact, SQL\nEducation\nBSc Computer Science')
  assert.equal(content.fullName, 'Jane Example')
  assert.deepEqual(content.skills, ['React', 'SQL'])
  assert.equal(content.sections.experience, undefined)
})

test('ATS score uses the six fixed weights and returns literal evidence', () => {
  const resumeText = 'Experience\nBuilt React and TypeScript tools for 500 users. Improved delivery time by 25%.\nEducation\nBachelor degree.\nSkills\nReact, TypeScript\nProjects\nPortfolio app.'
  const resumeContent = structureResume(resumeText)
  const result = scoreResume({ resumeText, resumeContent, jobDescription: 'React TypeScript role with a bachelor degree and experience building software tools.' })
  assert.equal(result.scoreBreakdown.reduce((sum, item) => sum + item.max, 0), 100)
  assert.equal(result.score, result.scoreBreakdown.reduce((sum, item) => sum + item.score, 0))
  assert.ok(result.feedback.categories.some((item) => item.evidence.some((line) => line.includes('React'))))
  assert.match(result.feedback.disclaimer, /not a proprietary employer ATS score/i)
})

test('local storage uses opaque file keys and removes stored data', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'resumeiq-storage-'))
  try {
    const storage = new LocalResumeStorage(directory)
    const key = await storage.save(Buffer.from('resume bytes'), '.pdf')
    assert.deepEqual(await storage.read(key), Buffer.from('resume bytes'))
    await assert.rejects(storage.read('../outside.pdf'))
    await storage.remove(key)
    await assert.rejects(storage.read(key), { code: 'ENOENT' })
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
