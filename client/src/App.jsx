import { useCallback, useEffect, useState } from 'react'
import './App.css'
import AuthPage from './components/AuthPage'
import ConfirmDialog from './components/ConfirmDialog'
import Dashboard from './components/Dashboard'
import Footer from './components/Footer'
import LandingPage from './components/LandingPage'
import MemoryFormModal from './components/MemoryFormModal'
import MemoryViewModal from './components/MemoryViewModal'
import Navbar from './components/Navbar'
import Toast from './components/Toast'
import {
  createMemory,
  deleteMemoryById,
  fetchMemories,
  getActiveDataMode,
  loginDemoUser,
  loginUser,
  logoutUser,
  registerUser,
  restoreSession,
  seedStarterMemoriesForUser,
  updateMemory,
} from './services/memoryService'

const VALID_VIEWS = new Set(['landing', 'login', 'register', 'dashboard'])

function getHashView() {
  const raw = window.location.hash.replace(/^#\/?/, '').trim()
  return VALID_VIEWS.has(raw) ? raw : 'landing'
}

function App() {
  const [view, setView] = useState('landing') // 'landing' | 'login' | 'register' | 'dashboard'
  const [user, setUser] = useState(null)
  const [bootstrapping, setBootstrapping] = useState(true)
  const [authLoading, setAuthLoading] = useState(false)

  const [memories, setMemories] = useState([])
  const [memoriesLoading, setMemoriesLoading] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  const [formOpen, setFormOpen] = useState(false)
  const [editingMemory, setEditingMemory] = useState(null)
  const [viewingMemory, setViewingMemory] = useState(null)
  const [deletingMemory, setDeletingMemory] = useState(null)

  const [toast, setToast] = useState(null)
  const dataMode = getActiveDataMode()

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() })
  }, [])

  const dismissToast = useCallback(() => {
    setToast(null)
  }, [])

  // Keep time-capsule countdowns and unlock state fresh every 30s
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(interval)
  }, [])

  const syncHash = useCallback((nextView) => {
    const targetHash = `#${nextView}`
    if (window.location.hash !== targetHash) {
      window.location.hash = nextView
    }
  }, [])

  const loadUserMemories = useCallback(
    async (userId, activeUser) => {
      setMemoriesLoading(true)
      try {
        const list = await fetchMemories(userId, activeUser)
        setMemories(list)
      } catch (err) {
        showToast(err.message || 'Could not load your memories.', 'error')
      } finally {
        setMemoriesLoading(false)
      }
    },
    [showToast],
  )

  useEffect(() => {
    let active = true
    async function init() {
      const session = await restoreSession()
      if (!active) return
      const hashView = getHashView()
      if (session) {
        setUser(session)
        setView('dashboard')
        syncHash('dashboard')
        await loadUserMemories(session.id, session)
      } else {
        const initialView = hashView === 'login' || hashView === 'register' ? hashView : 'landing'
        setView(initialView)
      }
      setBootstrapping(false)
    }
    init()
    return () => {
      active = false
    }
  }, [loadUserMemories, syncHash])

  useEffect(() => {
    const handleHashChange = () => {
      const next = getHashView()
      if (next === 'dashboard' && !user) {
        setView('login')
        syncHash('login')
        return
      }
      setView(next)
    }
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [user, syncHash])

  const handleNavigate = (nextView) => {
    if (nextView === 'dashboard' && !user) {
      setView('login')
      syncHash('login')
      return
    }
    setView(nextView)
    syncHash(nextView)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleLogin = async (credentials) => {
    setAuthLoading(true)
    try {
      const loggedInUser = await loginUser(credentials)
      setUser(loggedInUser)
      setView('dashboard')
      syncHash('dashboard')
      await loadUserMemories(loggedInUser.id, loggedInUser)
      showToast(`Welcome back, ${loggedInUser.name.split(' ')[0]}!`)
    } finally {
      setAuthLoading(false)
    }
  }

  const handleRegister = async (details) => {
    setAuthLoading(true)
    try {
      const newUser = await registerUser(details)
      setUser(newUser)
      setMemories([])
      setView('dashboard')
      syncHash('dashboard')
      showToast('Your Digital Memory Capsule vault is ready!')
    } finally {
      setAuthLoading(false)
    }
  }

  const handleDemoLogin = async () => {
    setAuthLoading(true)
    try {
      const demoUser = await loginDemoUser()
      setUser(demoUser)
      setView('dashboard')
      syncHash('dashboard')
      await loadUserMemories(demoUser.id, demoUser)
      showToast('Opened the Demo Vault with sample memories.')
    } catch (err) {
      showToast(err.message || 'Could not open demo vault.', 'error')
    } finally {
      setAuthLoading(false)
    }
  }

  const handleLogout = async () => {
    await logoutUser()
    setUser(null)
    setMemories([])
    setFormOpen(false)
    setEditingMemory(null)
    setViewingMemory(null)
    setDeletingMemory(null)
    setView('landing')
    syncHash('landing')
    showToast('You have been logged out safely.')
  }

  const handleOpenAddModal = () => {
    setEditingMemory(null)
    setFormOpen(true)
  }

  const handleOpenEditModal = (memory) => {
    setEditingMemory(memory)
    setFormOpen(true)
  }

  const handleSaveMemory = async (payload) => {
    if (!user) return
    if (editingMemory) {
      const updated = await updateMemory(editingMemory, payload, user)
      setMemories((prev) => prev.map((m) => (m.id === updated.id ? updated : m)))
      showToast('Memory updated successfully.')
    } else {
      const created = await createMemory(user.id, payload, user)
      setMemories((prev) => [created, ...prev])
      showToast(
        created.deliveryDate
          ? 'Time capsule sealed and saved!'
          : 'New memory added to your vault!',
      )
    }
    setFormOpen(false)
    setEditingMemory(null)
  }

  const handleConfirmDelete = async () => {
    if (!deletingMemory) return
    try {
      await deleteMemoryById(deletingMemory.id, user)
      setMemories((prev) => prev.filter((m) => m.id !== deletingMemory.id))
      showToast('Memory deleted from your vault.')
    } catch (err) {
      showToast(err.message || 'Failed to delete memory.', 'error')
    } finally {
      setDeletingMemory(null)
    }
  }

  const handleAddSampleMemories = async () => {
    if (!user) return
    try {
      const samples = await seedStarterMemoriesForUser(user.id, user)
      setMemories((prev) => [...samples, ...prev])
      showToast('Added 3 sample memories to help you explore.')
    } catch (err) {
      showToast(err.message || 'Could not add sample memories.', 'error')
    }
  }

  return (
    <div className="app-shell">
      <div className="ambient-orb orb-pink" aria-hidden="true" />
      <div className="ambient-orb orb-lavender" aria-hidden="true" />

      <Navbar
        user={user}
        dataMode={dataMode}
        onNavigate={handleNavigate}
        onAddMemory={handleOpenAddModal}
        onLogout={handleLogout}
      />

      <div className="app-content">
        {bootstrapping ? (
          <main className="loading-state full-page">
            <span className="spinner" aria-hidden="true" />
            <p>Preparing your Digital Memory Capsule...</p>
          </main>
        ) : view === 'dashboard' && user ? (
          <Dashboard
            user={user}
            memories={memories}
            now={now}
            loading={memoriesLoading}
            onAddMemory={handleOpenAddModal}
            onViewMemory={setViewingMemory}
            onEditMemory={handleOpenEditModal}
            onDeleteMemory={setDeletingMemory}
            onAddSampleMemories={handleAddSampleMemories}
          />
        ) : view === 'login' || view === 'register' ? (
          <AuthPage
            mode={view}
            loading={authLoading}
            onSwitchMode={handleNavigate}
            onLogin={handleLogin}
            onRegister={handleRegister}
            onDemoLogin={handleDemoLogin}
          />
        ) : (
          <LandingPage
            demoLoading={authLoading}
            onGetStarted={() => handleNavigate('register')}
            onSignIn={() => handleNavigate('login')}
            onTryDemo={handleDemoLogin}
          />
        )}
      </div>

      <Footer />

      {formOpen && (
        <MemoryFormModal
          key={editingMemory?.id || 'new-memory'}
          initialMemory={editingMemory}
          onClose={() => {
            setFormOpen(false)
            setEditingMemory(null)
          }}
          onSave={handleSaveMemory}
        />
      )}

      <MemoryViewModal
        memory={viewingMemory}
        now={now}
        onClose={() => setViewingMemory(null)}
        onEdit={handleOpenEditModal}
        onDelete={setDeletingMemory}
      />

      <ConfirmDialog
        open={Boolean(deletingMemory)}
        title="Delete this memory?"
        description={
          deletingMemory
            ? `“${deletingMemory.title}” will be permanently removed from your vault.`
            : ''
        }
        confirmLabel="Yes, Delete"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingMemory(null)}
      />

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  )
}

export default App
