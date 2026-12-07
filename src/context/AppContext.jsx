import { useMemo, useState } from 'react'
import { ResumeIqContext } from './resumeIqContext'
import {
  readSessionStorage,
  readStorage,
  removeSessionStorage,
  removeStorage,
  writeSessionStorage,
  writeStorage,
} from '../utils/storage'

const STORAGE_KEYS = {
  user: 'resumeiq_user',
  reports: 'resumeiq_reports',
  settings: 'resumeiq_settings',
}

const DEFAULT_SETTINGS = {
  theme: 'light',
  emailUpdates: true,
  productUpdates: false,
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(() =>
    readStorage(STORAGE_KEYS.user, null) ?? readSessionStorage(STORAGE_KEYS.user, null),
  )
  const [rememberUser, setRememberUser] = useState(() => readStorage(STORAGE_KEYS.user, null) !== null)
  const [reports, setReports] = useState(() => readStorage(STORAGE_KEYS.reports, []))
  const [settings, setSettings] = useState(() =>
    readStorage(STORAGE_KEYS.settings, DEFAULT_SETTINGS),
  )
  const [activeReport, setActiveReport] = useState(null)

  const value = useMemo(
    () => ({
      user,
      reports,
      settings,
      activeReport,
      signIn(nextUser, remember = true) {
        setUser(nextUser)
        setRememberUser(remember)
        if (remember) {
          writeStorage(STORAGE_KEYS.user, nextUser)
          removeSessionStorage(STORAGE_KEYS.user)
        } else {
          writeSessionStorage(STORAGE_KEYS.user, nextUser)
          removeStorage(STORAGE_KEYS.user)
        }
      },
      signOut() {
        setUser(null)
        setRememberUser(true)
        removeStorage(STORAGE_KEYS.user)
        removeSessionStorage(STORAGE_KEYS.user)
      },
      updateProfile(profile) {
        const nextUser = { ...user, ...profile }
        setUser(nextUser)
        if (rememberUser) {
          writeStorage(STORAGE_KEYS.user, nextUser)
        } else {
          writeSessionStorage(STORAGE_KEYS.user, nextUser)
        }
      },
      updateSettings(changes) {
        const nextSettings = { ...settings, ...changes }
        setSettings(nextSettings)
        writeStorage(STORAGE_KEYS.settings, nextSettings)
      },
      saveAnalysis(report) {
        const nextReports = [report, ...reports]
        setReports(nextReports)
        setActiveReport(report)
        writeStorage(STORAGE_KEYS.reports, nextReports)
      },
      openReport(report) {
        setActiveReport(report)
      },
      deleteAnalysis(id) {
        const nextReports = reports.filter((report) => report.id !== id)
        setReports(nextReports)
        writeStorage(STORAGE_KEYS.reports, nextReports)
        if (activeReport?.id === id) setActiveReport(null)
      },
    }),
    [activeReport, rememberUser, reports, settings, user],
  )

  return <ResumeIqContext.Provider value={value}>{children}</ResumeIqContext.Provider>
}
