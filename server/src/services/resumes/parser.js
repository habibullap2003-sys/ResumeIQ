import mammoth from 'mammoth'
import JSZip from 'jszip'
import { fileTypeFromBuffer } from 'file-type'

const HEADING_PATTERNS = [
  ['summary', /^(professional summary|summary|profile|objective)$/i],
  ['experience', /^(work experience|professional experience|employment history|experience)$/i],
  ['education', /^(education|academic background|qualifications)$/i],
  ['skills', /^(technical skills|core skills|skills|technologies)$/i],
  ['projects', /^(projects|selected projects|project experience)$/i],
  ['certifications', /^(certifications|certificates|licenses)$/i],
  ['achievements', /^(achievements|awards|accomplishments)$/i],
  ['languages', /^(languages)$/i],
]
const MAX_PDF_PAGES = 100
const MAX_EXTRACTED_TEXT_LENGTH = 200_000

export function structureResume(text) {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  const sections = {}
  let current = 'other'
  for (const line of lines) {
    const heading = HEADING_PATTERNS.find(([, pattern]) => pattern.test(line.replace(/:$/, '')))
    if (heading) {
      current = heading[0]
      sections[current] ??= []
    } else {
      sections[current] ??= []
      sections[current].push(line)
    }
  }
  const compactSections = Object.fromEntries(Object.entries(sections).map(([key, value]) => [key, value.join('\n').trim()]).filter(([, value]) => value))
  const firstLine = lines[0] ?? ''
  const email = text.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i)?.[0] ?? null
  const phone = text.match(/(?:\+?\d[\d ().-]{7,}\d)/)?.[0]?.trim() ?? null
  const fullName = firstLine && firstLine.length <= 100 && !firstLine.includes('@') && !/^resume|curriculum vitae$/i.test(firstLine) ? firstLine : null
  const skills = compactSections.skills
    ? compactSections.skills.split(/[\n,;|•]/).map((skill) => skill.trim()).filter(Boolean).slice(0, 80)
    : []

  return { fullName, email, phone, sections: compactSections, skills }
}

async function extractPdf(buffer) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const task = pdfjs.getDocument({ data: new Uint8Array(buffer), isEvalSupported: false, useSystemFonts: true })
  try {
    const document = await task.promise
    if (document.numPages > MAX_PDF_PAGES) {
      throw Object.assign(new Error('The PDF exceeds the 100-page parsing limit.'), { code: 'DOCUMENT_TOO_LARGE' })
    }
    const pages = []
    let extractedLength = 0
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber)
      const content = await page.getTextContent()
      const text = content.items.map((item) => `${'str' in item ? item.str : ''}${item.hasEOL ? '\n' : ' '}`).join('').trim()
      extractedLength += text.length
      if (extractedLength > MAX_EXTRACTED_TEXT_LENGTH) {
        throw Object.assign(new Error('The document contains more than the 200,000-character parsing limit.'), { code: 'DOCUMENT_TOO_LARGE' })
      }
      pages.push(text)
    }
    return pages.join('\n').replace(/[ \t]+/g, ' ').trim()
  } finally {
    await task.destroy().catch(() => {})
  }
}

async function extractDocx(buffer) {
  const archive = await JSZip.loadAsync(buffer, { checkCRC32: false, createFolders: false })
  const entries = Object.values(archive.files).filter((entry) => !entry.dir)
  const expandedBytes = entries.reduce((total, entry) => total + (entry._data?.uncompressedSize ?? 0), 0)
  if (entries.length > 1500 || expandedBytes > 25 * 1024 * 1024) {
    throw Object.assign(new Error('The DOCX archive exceeds safe parsing limits.'), { code: 'DOCUMENT_TOO_LARGE' })
  }
  if (!archive.file('[Content_Types].xml') || !archive.file('word/document.xml')) {
    throw Object.assign(new Error('The ZIP file is not a valid DOCX document.'), { code: 'DOCUMENT_PARSE_FAILED' })
  }
  const result = await mammoth.extractRawText({ buffer })
  return result.value
}

export async function extractResume(buffer, extension) {
  let text
  if (extension === '.pdf') {
    text = await extractPdf(buffer)
  } else if (extension === '.docx') {
    text = await extractDocx(buffer)
  } else {
    throw Object.assign(new Error('Only PDF and DOCX resumes are supported.'), { code: 'UNSUPPORTED_FILE' })
  }

  if (text.length > MAX_EXTRACTED_TEXT_LENGTH) {
    throw Object.assign(new Error('The document contains more than the 200,000-character parsing limit.'), { code: 'DOCUMENT_TOO_LARGE' })
  }
  const normalizedText = [...text].filter((character) => character.charCodeAt(0) !== 0).join('').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim()
  if (normalizedText.length < 30) {
    throw Object.assign(new Error('The document did not contain enough extractable text.'), { code: 'EMPTY_DOCUMENT' })
  }
  return { text: normalizedText, content: structureResume(normalizedText) }
}

export async function detectResumeFormat(buffer, originalName) {
  const extension = originalName.toLowerCase().slice(originalName.lastIndexOf('.'))
  const detectedType = await fileTypeFromBuffer(buffer)
  if (extension === '.pdf' && detectedType?.mime === 'application/pdf' && buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
    return { extension, mimeType: 'application/pdf' }
  }
  if (extension === '.docx' && detectedType?.mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    return { extension, mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }
  }
  throw Object.assign(new Error('The file content does not match a supported PDF or DOCX document.'), { code: 'INVALID_FILE_TYPE' })
}
