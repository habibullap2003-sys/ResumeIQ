import { useEffect, useMemo, useState } from 'react'
import { ResumeIqContext } from './resumeIqContext'
import {
  readSessionStorage,
  readStorage,
  removeSessionStorage,
  removeStorage,
  writeSessionStorage,
  writeStorage,
} from '../utils/storage'
import { authApiEnabled, deleteProfileWithApi, getApiSession, logoutFromApi, updateProfileWithApi } from '../services/authApi'
import { deleteAnalysisWithApi, getAllAnalysesWithApi } from '../services/resumeApi'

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
  const [user, setUser] = useState(() => authApiEnabled ? null : readStorage(STORAGE_KEYS.user, null) ?? readSessionStorage(STORAGE_KEYS.user, null))
  const [authLoading, setAuthLoading] = useState(authApiEnabled)
  const [rememberUser, setRememberUser] = useState(() => readStorage(STORAGE_KEYS.user, null) !== null)
  const [reports, setReports] = useState(() => authApiEnabled ? [] : readStorage(STORAGE_KEYS.reports, []))
  const [reportsLoading, setReportsLoading] = useState(authApiEnabled)
  const [settings, setSettings] = useState(() =>
    readStorage(STORAGE_KEYS.settings, DEFAULT_SETTINGS),
  )
  const [activeReport, setActiveReport] = useState(null)

  useEffect(() => {
    if (!authApiEnabled) return undefined
    let active = true
    getApiSession()
      .then(({ user: sessionUser }) => { if (active) setUser(sessionUser) })
      .catch(() => { if (active) setUser(null) })
      .finally(() => { if (active) setAuthLoading(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!authApiEnabled || authLoading) return undefined
    let active = true
    if (!user) {
      Promise.resolve().then(() => {
        if (active) {
          setReports([])
          setReportsLoading(false)
        }
      })
      return () => { active = false }
    }
    Promise.resolve().then(() => {
      if (!active) return
      setReportsLoading(true)
      return getAllAnalysesWithApi()
        .then((items) => { if (active) setReports(items) })
        .catch((error) => { if (active) console.error('Unable to load saved analyses.', error) })
        .finally(() => { if (active) setReportsLoading(false) })
    })
    return () => { active = false }
  }, [authLoading, user])

  const value = useMemo(
    () => ({
      user,
      authLoading,
      reports,
      reportsLoading,
      settings,
      activeReport,
      signIn(nextUser, remember = true) {
        setUser(nextUser)
        if (authApiEnabled) return
        setRememberUser(remember)
        if (remember) {
          writeStorage(STORAGE_KEYS.user, nextUser)
          removeSessionStorage(STORAGE_KEYS.user)
        } else {
          writeSessionStorage(STORAGE_KEYS.user, nextUser)
          removeStorage(STORAGE_KEYS.user)
        }
      },
      async signOut() {
        if (authApiEnabled) {
          await logoutFromApi()
        }
        setUser(null)
        setRememberUser(true)
        removeStorage(STORAGE_KEYS.user)
        removeSessionStorage(STORAGE_KEYS.user)
      },
      async deleteAccount(password) {
        if (authApiEnabled) await deleteProfileWithApi(password)
        setUser(null)
        setReports([])
        setActiveReport(null)
        setSettings(DEFAULT_SETTINGS)
        setRememberUser(true)
        removeStorage(STORAGE_KEYS.user)
        removeStorage(STORAGE_KEYS.reports)
        removeStorage(STORAGE_KEYS.settings)
        removeSessionStorage(STORAGE_KEYS.user)
      },
      async updateProfile(profile) {
        if (authApiEnabled) {
          const { profile: savedProfile } = await updateProfileWithApi(profile)
          setUser(savedProfile)
          return
        }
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
        if (!authApiEnabled) writeStorage(STORAGE_KEYS.reports, nextReports)
      },
      openReport(report) {
        setActiveReport(report)
      },
      async deleteAnalysis(id) {
        if (authApiEnabled) await deleteAnalysisWithApi(id)
        const nextReports = reports.filter((report) => report.id !== id)
        setReports(nextReports)
        if (!authApiEnabled) writeStorage(STORAGE_KEYS.reports, nextReports)
        if (activeReport?.id === id) setActiveReport(null)
      },
    }),
    [activeReport, authLoading, rememberUser, reports, reportsLoading, settings, user],
  )

  return <ResumeIqContext.Provider value={value}>{children}</ResumeIqContext.Provider>
}
