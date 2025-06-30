import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import { Dashboard } from './components/Dashboard'
import { UrlRedirect } from './components/UrlRedirect'
import './App.css'

function App() {
  console.log('App component rendered')
  
  return (
    <Router>
      <Routes>
        {/* URL redirect route - accessible to everyone, no auth required */}
        <Route path="/:shortCode" element={<UrlRedirect />} />
        
        {/* Protected routes - require authentication */}
        <Route path="/" element={
          <AuthProvider>
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          </AuthProvider>
        } />
      </Routes>
    </Router>
  )
}

export default App 