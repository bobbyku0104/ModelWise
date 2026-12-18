import { SiteHeader } from './components/SiteHeader'
import { HomePage } from './pages/HomePage'
import { SharedReportPage } from './pages/SharedReportPage'

// Only two pages, so a path check is simpler than a router library.
const sharedReportId = window.location.pathname.match(/^\/r\/([A-Za-z0-9_-]+)\/?$/)?.[1]

function App() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      {sharedReportId ? <SharedReportPage id={sharedReportId} /> : <HomePage />}
    </div>
  )
}

export default App
