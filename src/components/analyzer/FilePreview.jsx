import { CheckCircle2, FileText, LoaderCircle, X } from 'lucide-react'

function formatBytes(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function FilePreview({ file, parsing, text, onRemove }) {
  return (
    <div className="file-preview">
      <div className="file-type-icon"><FileText size={20} /></div>
      <div className="file-preview-copy"><strong title={file.name}>{file.name}</strong><span>{formatBytes(file.size)} · {file.name.toLowerCase().endsWith('.docx') ? 'DOCX document' : 'PDF document'}</span></div>
      {parsing ? <span className="file-status"><LoaderCircle className="spin" size={17} /> Reading</span> : <span className="file-status file-status-ready"><CheckCircle2 size={17} /> Ready</span>}
      <button aria-label="Remove uploaded resume" className="icon-button file-remove" disabled={parsing} onClick={onRemove} type="button"><X size={17} /></button>
      {text && <div className="file-text-preview"><span>EXTRACTED TEXT PREVIEW</span><p>{text.slice(0, 245)}{text.length > 245 ? '…' : ''}</p></div>}
    </div>
  )
}
