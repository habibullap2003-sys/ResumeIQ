import { useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { FileText, UploadCloud } from 'lucide-react'

export default function ResumeUploader({ onSelect, error, disabled, allowDocx = false }) {
  const onDrop = useCallback((acceptedFiles, rejectedFiles) => {
    if (rejectedFiles.length) {
      const tooLarge = rejectedFiles.some((item) => item.errors.some((issue) => issue.code === 'file-too-large'))
      error(tooLarge ? 'Your resume must be 8 MB or smaller.' : `Please choose a ${allowDocx ? 'PDF or DOCX' : 'PDF'} file.`)
      return
    }
    if (acceptedFiles[0]) {
      error('')
      onSelect(acceptedFiles[0])
    }
  }, [allowDocx, error, onSelect])
  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    accept: allowDocx
      ? { 'application/pdf': ['.pdf'], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'] }
      : { 'application/pdf': ['.pdf'] },
    maxSize: 8 * 1024 * 1024,
    maxFiles: 1,
    multiple: false,
    noClick: true,
    onDrop,
    disabled,
  })

  return (
    <div {...getRootProps({ className: `dropzone${isDragActive ? ' dropzone-active' : ''}${disabled ? ' dropzone-disabled' : ''}` })}>
      <input {...getInputProps({ 'aria-label': 'Upload PDF resume' })} />
      <div className="upload-icon"><UploadCloud size={23} /></div>
      <strong>{isDragActive ? 'Drop your resume here' : 'Drag and drop your resume'}</strong>
      <p>{allowDocx ? 'PDF or DOCX' : 'PDF only'} · Up to 8 MB</p>
      <button className="button button-secondary button-sm" disabled={disabled} onClick={open} type="button"><FileText size={15} /> Browse files</button>
    </div>
  )
}
