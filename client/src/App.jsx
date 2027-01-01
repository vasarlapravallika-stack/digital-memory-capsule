import { useCallback, useEffect, useRef, useState } from 'react'
import './App.css'
import AuthPage from './components/AuthPage'
import ConfirmDialog from './components/ConfirmDialog'
import CreateCapsulePage from './components/CreateCapsulePage'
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
  requestPasswordReset,
  restoreSession,
  seedStarterMemoriesForUser,
  updateMemory,
} from './services/memoryService'
import {
  deleteReminderById,
  dismissReminderById,
  fetchReminders,
  saveReminder,
  syncReminderForMemory,
} from './services/reminderService'
import { isReminderDue } from './utils/dateUtils'

const VALID_VIEWS = new Set(['landing', 'login', 'register', 'dashboard', 'create'])

function getHashView() {
  const raw = window.location.hash.replace(/^#\/?/, '').trim()
  return VALID_VIEWS.has(raw) ? raw : 'landing'
}

function App() {
  const [view, setView] = useState('landing') // 'landing' | 'login' | 'register' | 'dashboard' | 'create'
  const [user, setUser] = useState(null)
  const [bootstrapping, setBootstrapping] = useState(true)
  const [authLoading, setAuthLoading] = useState(false)

  const [memories, setMemories] = useState([])
  const [reminders, setReminders] = useState([])
  const [memoriesLoading, setMemoriesLoading] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  const [formOpen, setFormOpen] = useState(false)
  const [editingMemory, setEditingMemory] = useState(null)
  const [viewingMemory, setViewingMemory] = useState(null)
  const [deletingMemory, setDeletingMemory] = useState(null)

  const [toast, setToast] = useState(null)
  const notifiedReminderIdsRef = useRef(new Set())
  const dataMode = getActiveDataMode()

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() })
  }, [])

  const dismissToast = useCallback(() => {
    setToast(null)
  }, [])

  // Keep time-capsule countdowns, unlock state, and reminder checks fresh every 30s
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(interval)
  }, [])

  // Trigger in-app toast notifications whenever reminders become due
  useEffect(() => {
    if (!user || reminders.length === 0) return
    const newlyDue = reminders.filter(
      (r) => !r.dismissed && isReminderDue(r, now) && !notifiedReminderIdsRef.current.has(r.id),
    )
    if (newlyDue.length > 0) {
      newlyDue.forEach((r) => notifiedReminderIdsRef.current.add(r.id))
      const first = newlyDue[0]
      const extra = newlyDue.length > 1 ? ` (+${newlyDue.length - 1} more)` : ''
      showToast(`Reminder due: "${first.title}"${extra}`, 'info')
    }
  }, [user, reminders, now, showToast])

  const syncHash = useCallback((nextView) => {
    const targetHash = `#${nextView}`
    if (window.location.hash !== targetHash) {
      window.location.hash = nextView
    }
  }, [])

  const loadUserData = useCallback(
    async (userId, activeUser) => {
      setMemoriesLoading(true)
      try {
        const [memList, remList] = await Promise.all([
          fetchMemories(userId, activeUser),
          fetchReminders(userId, activeUser).catch(() => []),
        ])
        setMemories(memList)
        setReminders(remList)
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
        const nextView = hashView === 'create' ? 'create' : 'dashboard'
        setView(nextView)
        syncHash(nextView)
        await loadUserData(session.id, session)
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
  }, [loadUserData, syncHash])

  useEffect(() => {
    const handleHashChange = () => {
      const next = getHashView()
      if ((next === 'dashboard' || next === 'create') && !user) {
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
    if ((nextView === 'dashboard' || nextView === 'create') && !user) {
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
      notifiedReminderIdsRef.current.clear()
      setUser(loggedInUser)
      setView('dashboard')
      syncHash('dashboard')
      await loadUserData(loggedInUser.id, loggedInUser)
      showToast(`Welcome back, ${loggedInUser.name.split(' ')[0]}!`)
    } finally {
      setAuthLoading(false)
    }
  }

  const handleRegister = async (details) => {
    setAuthLoading(true)
    try {
      const newUser = await registerUser(details)
      notifiedReminderIdsRef.current.clear()
      setUser(newUser)
      setMemories([])
      setReminders([])
      setView('dashboard')
      syncHash('dashboard')
      showToast('Your Digital Memory Capsule vault is ready!')
    } finally {
      setAuthLoading(false)
    }
  }

  const handleResetPassword = async (email) => requestPasswordReset(email)

  const handleDemoLogin = async () => {
    setAuthLoading(true)
    try {
      const demoUser = await loginDemoUser()
      notifiedReminderIdsRef.current.clear()
      setUser(demoUser)
      setView('dashboard')
      syncHash('dashboard')
      await loadUserData(demoUser.id, demoUser)
      showToast('Opened the Demo Vault with sample memories & reminders.')
    } catch (err) {
      showToast(err.message || 'Could not open demo vault.', 'error')
    } finally {
      setAuthLoading(false)
    }
  }

  const handleLogout = async () => {
    await logoutUser()
    notifiedReminderIdsRef.current.clear()
    setUser(null)
    setMemories([])
    setReminders([])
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

  const handleSaveMemory = async (payload, navigateAfter = false) => {
    if (!user) return
    if (editingMemory && !navigateAfter) {
      const updated = await updateMemory(editingMemory, payload, user)
      setMemories((prev) => prev.map((m) => (m.id === updated.id ? updated : m)))
      try {
        const nextReminders = await syncReminderForMemory(user.id, updated, reminders, user)
        setReminders(nextReminders)
      } catch (remErr) {
        showToast(remErr.message || 'Memory saved, but reminder sync failed.', 'error')
      }
      showToast('Memory updated successfully.')
    } else {
      const created = await createMemory(user.id, payload, user)
      setMemories((prev) => [created, ...prev])
      if (created.reminderDate) {
        try {
          const nextReminders = await syncReminderForMemory(user.id, created, reminders, user)
          setReminders(nextReminders)
        } catch (remErr) {
          showToast(remErr.message || 'Capsule saved, but reminder could not sync.', 'error')
        }
      }
      showToast(
        created.deliveryDate
          ? created.reminderDate
            ? 'Time capsule sealed and reminder saved!'
            : 'Time capsule sealed and saved!'
          : 'New memory added to your vault!',
      )
    }
    setFormOpen(false)
    setEditingMemory(null)
    if (navigateAfter) {
      handleNavigate('dashboard')
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingMemory) return
    try {
      await deleteMemoryById(deletingMemory.id, user)
      setMemories((prev) => prev.filter((m) => m.id !== deletingMemory.id))

      const linkedReminders = reminders.filter((r) => r.memoryId === deletingMemory.id)
      if (linkedReminders.length > 0) {
        await Promise.all(
          linkedReminders.map((r) => deleteReminderById(r.id, user).catch(() => {})),
        )
        setReminders((prev) => prev.filter((r) => r.memoryId !== deletingMemory.id))
      }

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

  const handleAddReminder = async (payload) => {
    if (!user) return
    const saved = await saveReminder(user.id, payload, user)
    setReminders((prev) =>
      [...prev.filter((r) => r.id !== saved.id), saved].sort(
        (a, b) => new Date(a.reminderDate).getTime() - new Date(b.reminderDate).getTime(),
      ),
    )
    showToast('Reminder saved!')
  }

  const handleDismissReminder = async (reminder) => {
    if (!user || !reminder) return
    try {
      const updated = await dismissReminderById(reminder, user)
      setReminders((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
      showToast('Reminder marked as seen.')
    } catch (err) {
      showToast(err.message || 'Could not dismiss reminder.', 'error')
    }
  }

  const handleMarkAllRemindersRead = async (dueList) => {
    if (!user || !dueList?.length) return
    try {
      const updatedItems = await Promise.all(dueList.map((r) => dismissReminderById(r, user)))
      const updatedMap = new Map(updatedItems.map((u) => [u.id, u]))
      setReminders((prev) => prev.map((r) => updatedMap.get(r.id) || r))
      showToast('All due reminders marked as read.')
    } catch (err) {
      showToast(err.message || 'Could not update reminders.', 'error')
    }
  }

  const handleDeleteReminder = async (reminderId) => {
    if (!user || !reminderId) return
    try {
      await deleteReminderById(reminderId, user)
      setReminders((prev) => prev.filter((r) => r.id !== reminderId))
      showToast('Reminder deleted.')
    } catch (err) {
      showToast(err.message || 'Could not delete reminder.', 'error')
    }
  }

  return (
    <div className="app-shell">
      <div className="ambient-orb orb-pink" aria-hidden="true" />
      <div className="ambient-orb orb-lavender" aria-hidden="true" />

      <Navbar
        user={user}
        reminders={reminders}
        now={now}
        dataMode={dataMode}
        onNavigate={handleNavigate}
        onCreateCapsule={() => handleNavigate('create')}
        onDismissReminder={handleDismissReminder}
        onMarkAllRemindersRead={handleMarkAllRemindersRead}
        onLogout={handleLogout}
      />

      <div className="app-content">
        {bootstrapping ? (
          <main className="loading-state full-page">
            <span className="spinner" aria-hidden="true" />
            <p>Preparing your Digital Memory Capsule...</p>
          </main>
        ) : view === 'create' && user ? (
          <CreateCapsulePage
            onSave={(payload) => handleSaveMemory(payload, true)}
            onCancel={() => handleNavigate('dashboard')}
          />
        ) : view === 'dashboard' && user ? (
          <Dashboard
            user={user}
            memories={memories}
            reminders={reminders}
            now={now}
            loading={memoriesLoading}
            onAddMemory={handleOpenAddModal}
            onCreateCapsule={() => handleNavigate('create')}
            onViewMemory={setViewingMemory}
            onEditMemory={handleOpenEditModal}
            onDeleteMemory={setDeletingMemory}
            onAddSampleMemories={handleAddSampleMemories}
            onAddReminder={handleAddReminder}
            onDismissReminder={handleDismissReminder}
            onDeleteReminder={handleDeleteReminder}
          />
        ) : view === 'login' || view === 'register' ? (
          <AuthPage
            mode={view}
            loading={authLoading}
            onSwitchMode={handleNavigate}
            onLogin={handleLogin}
            onRegister={handleRegister}
            onResetPassword={handleResetPassword}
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
          onSave={(payload) => handleSaveMemory(payload, false)}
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
