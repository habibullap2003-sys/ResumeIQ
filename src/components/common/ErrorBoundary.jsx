import { Component } from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    console.error('ResumeIQ encountered an unexpected rendering error.', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="error-screen">
          <div className="error-card">
            <span><AlertTriangle size={22} /></span>
            <h1>Something didn’t load as expected.</h1>
            <p>Your saved demo data is still in this browser. You can try reloading the page.</p>
            <button className="button button-primary" onClick={() => window.location.reload()} type="button"><RotateCcw size={16} /> Reload page</button>
          </div>
        </main>
      )
    }
    return this.props.children
  }
}
