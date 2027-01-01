import { useMemo, useState } from 'react'
import { getGreeting, isMemoryLocked, parseLocalDate } from '../utils/dateUtils'
import {
  CapsuleLogo,
  CloseIcon,
  GridIcon,
  PlusIcon,
  SearchIcon,
  SparkleIcon,
  TimelineIcon,
} from './Icons'
import MemoryCard from './MemoryCard'
import RemindersPanel from './RemindersPanel'
import StatsBar from './StatsBar'

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'unlocked', label: 'Open' },
  { id: 'locked', label: 'Time-Locked' },
  { id: 'media', label: 'Photos & Videos' },
]

export default function Dashboard({
  user,
  memories,
  reminders = [],
  now,
  loading,
  onAddMemory,
  onCreateCapsule,
  onViewMemory,
  onEditMemory,
  onDeleteMemory,
  onAddSampleMemories,
  onAddReminder,
  onDismissReminder,
  onDeleteReminder,
}) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [viewMode, setViewMode] = useState('grid') // 'grid' | 'timeline'

  const stats = useMemo(() => {
    const unlocked = memories.filter((m) => !isMemoryLocked(m, now)).length
    const locked = memories.length - unlocked
    const withMedia = memories.filter((m) => m.photoUrl || m.videoUrl).length
    return { total: memories.length, unlocked, locked, withMedia }
  }, [memories, now])

  const categories = useMemo(() => {
    const set = new Set()
    memories.forEach((m) => {
      if (m.category) set.add(m.category)
    })
    return ['all', ...Array.from(set).sort()]
  }, [memories])

  const filteredMemories = useMemo(() => {
    const q = query.trim().toLowerCase()

    const list = memories.filter((memory) => {
      const locked = isMemoryLocked(memory, now)
      if (filter === 'unlocked' && locked) return false
      if (filter === 'locked' && !locked) return false
      if (filter === 'media' && !memory.photoUrl && !memory.videoUrl) return false
      if (categoryFilter !== 'all' && memory.category !== categoryFilter) return false

      if (!q) return true
      const haystack = [
        memory.title,
        memory.category,
        memory.date,
        locked ? '' : memory.description,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })

    return [...list].sort((a, b) => {
      const aDate = parseLocalDate(a.date || a.createdAt)?.getTime() || 0
      const bDate = parseLocalDate(b.date || b.createdAt)?.getTime() || 0
      if (sortBy === 'oldest') {
        return aDate - bDate
      }
      if (sortBy === 'delivery') {
        const aTime = a.deliveryDate
          ? parseLocalDate(a.deliveryDate)?.getTime() || Number.MAX_SAFE_INTEGER
          : Number.MAX_SAFE_INTEGER
        const bTime = b.deliveryDate
          ? parseLocalDate(b.deliveryDate)?.getTime() || Number.MAX_SAFE_INTEGER
          : Number.MAX_SAFE_INTEGER
        return aTime - bTime
      }
      return bDate - aDate
    })
  }, [memories, query, filter, categoryFilter, sortBy, now])

  const firstName = user?.name?.split(' ')[0] || 'Friend'

  return (
    <main className="dashboard">
      <section className="dashboard-hero">
        <div>
          <p className="section-kicker">PERSONAL MEMORY VAULT</p>
          <h1>
            {getGreeting()}, <span className="gradient-text">{firstName}</span>
          </h1>
          <p className="dashboard-subtitle">
            Revisit your favorite chapters, upload photos &amp; videos, or seal a new time
            capsule for the future.
          </p>
        </div>

        <div className="dashboard-hero-actions">
          <button type="button" className="btn btn-soft" onClick={onAddMemory}>
            <PlusIcon size={16} />
            <span>Quick Memory</span>
          </button>
          <button type="button" className="btn btn-primary btn-lg" onClick={onCreateCapsule}>
            <SparkleIcon size={17} />
            <span>Create Memory Capsule</span>
          </button>
        </div>
      </section>

      <StatsBar
        total={stats.total}
        unlocked={stats.unlocked}
        locked={stats.locked}
        withMedia={stats.withMedia}
      />

      <RemindersPanel
        reminders={reminders}
        memories={memories}
        now={now}
        onAddReminder={onAddReminder}
        onDismissReminder={onDismissReminder}
        onDeleteReminder={onDeleteReminder}
        onOpenMemory={onViewMemory}
      />

      <div className="capsules-section-header">
        <div>
          <p className="section-kicker">SAVED MEMORIES</p>
          <h2>My Capsules</h2>
        </div>
        <span className="capsule-total-pill">
          {filteredMemories.length} {filteredMemories.length === 1 ? 'capsule' : 'capsules'}
        </span>
      </div>

      <section className="toolbar" aria-label="Search and filter memories">
        <div className="search-wrap">
          <SearchIcon size={17} />
          <input
            type="search"
            placeholder="Search by title, description, category, or date..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search memories"
          />
          {query && (
            <button
              type="button"
              className="search-clear"
              onClick={() => setQuery('')}
              aria-label="Clear search"
            >
              <CloseIcon size={14} />
            </button>
          )}
        </div>

        <div className="toolbar-controls">
          <div className="filter-pills" role="tablist" aria-label="Filter memories by status">
            {FILTERS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={filter === item.id}
                className={`filter-pill ${filter === item.id ? 'active' : ''}`}
                onClick={() => setFilter(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <select
            className="sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort memories"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="delivery">Delivery Date</option>
          </select>

          <div className="view-toggle" role="group" aria-label="Layout view">
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={() => setViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              title="Card grid view"
              aria-label="Card grid view"
            >
              <GridIcon size={16} />
            </button>
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'timeline' ? 'active' : ''}`}
              onClick={() => setViewMode('timeline')}
              aria-pressed={viewMode === 'timeline'}
              title="Timeline view"
              aria-label="Timeline view"
            >
              <TimelineIcon size={16} />
            </button>
          </div>
        </div>
      </section>

      {categories.length > 2 && (
        <div className="category-filter-row" aria-label="Filter memories by category">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`category-chip ${categoryFilter === cat ? 'active' : ''}`}
              onClick={() => setCategoryFilter(cat)}
            >
              {cat === 'all' ? 'All Categories' : cat}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="loading-state">
          <span className="spinner" aria-hidden="true" />
          <p>Opening your memory vault...</p>
        </div>
      ) : memories.length === 0 ? (
        <div className="empty-vault">
          <div className="empty-vault-icon" aria-hidden="true">
            <CapsuleLogo size={36} />
          </div>
          <h2>Your capsule vault is empty</h2>
          <p>
            Capture your first photograph, video clip, or letter to your future self — or load
            a few sample memories to explore how everything looks.
          </p>
          <div className="empty-vault-actions">
            <button type="button" className="btn btn-primary btn-lg" onClick={onAddMemory}>
              <PlusIcon size={18} />
              <span>Add Your First Memory</span>
            </button>
            <button type="button" className="btn btn-soft btn-lg" onClick={onAddSampleMemories}>
              <SparkleIcon size={16} />
              <span>Load Sample Memories</span>
            </button>
          </div>
        </div>
      ) : filteredMemories.length === 0 ? (
        <div className="empty-vault compact">
          <h3>No matching memories found</h3>
          <p>Try a different keyword or switch back to viewing all memories.</p>
          <button
            type="button"
            className="btn btn-soft"
            onClick={() => {
              setQuery('')
              setFilter('all')
              setCategoryFilter('all')
            }}
          >
            Reset Search &amp; Filters
          </button>
        </div>
      ) : (
        <section
          className={viewMode === 'timeline' ? 'memory-timeline' : 'memory-grid'}
          aria-label="Saved memories"
        >
          {filteredMemories.map((memory) => (
            <div
              key={memory.id}
              className={viewMode === 'timeline' ? 'timeline-item' : 'grid-item'}
            >
              {viewMode === 'timeline' && <span className="timeline-dot" aria-hidden="true" />}
              <MemoryCard
                memory={memory}
                now={now}
                viewMode={viewMode}
                onView={onViewMemory}
                onEdit={onEditMemory}
                onDelete={onDeleteMemory}
              />
            </div>
          ))}
        </section>
      )}
    </main>
  )
}
