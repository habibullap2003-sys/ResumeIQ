import { Suspense, lazy, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import DashboardLayout from './components/layout/DashboardLayout'
import { useApp } from './hooks/useApp'
import Loader from './components/common/Loader'

const Analyzer = lazy(() => import('./pages/Analyzer'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const History = lazy(() => import('./pages/History'))
const Landing = lazy(() => import('./pages/Landing'))
const Login = lazy(() => import('./pages/Login'))
const NotFound = lazy(() => import('./pages/NotFound'))
const Results = lazy(() => import('./pages/Results'))
const Settings = lazy(() => import('./pages/Settings'))
const Signup = lazy(() => import('./pages/Signup'))

function ProtectedRoute({ children }) {
  const { user } = useApp()
  const location = useLocation()
  if (!user) return <Navigate replace state={{ from: location }} to="/login" />
  return children
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<Loader />}>
        <Routes>
          <Route element={<Landing />} path="/" />
          <Route element={<Login />} path="/login" />
          <Route element={<Signup />} path="/signup" />
          <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
            <Route element={<Dashboard />} path="/dashboard" />
            <Route element={<Analyzer />} path="/analyzer" />
            <Route element={<History />} path="/history" />
            <Route element={<Settings />} path="/settings" />
            <Route element={<Results />} path="/results/:id" />
          </Route>
          <Route element={<NotFound />} path="*" />
        </Routes>
      </Suspense>
    </>
  )
}
