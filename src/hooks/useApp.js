import { useContext } from 'react'
import { ResumeIqContext } from '../context/resumeIqContext'

export function useApp() {
  const context = useContext(ResumeIqContext)
  if (!context) throw new Error('useApp must be used within AppProvider.')
  return context
}
