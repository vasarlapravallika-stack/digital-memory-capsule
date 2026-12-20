import { useMemo, useState } from 'react'
import { getGreeting, isMemoryLocked } from '../utils/dateUtils'
import { CapsuleLogo, CloseIcon, PlusIcon, SearchIcon, SparkleIcon } from './Icons'
import MemoryCard from './MemoryCard'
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
  loading,
  onAddMemory,
  onViewMemory,
  onEditMemory,
  onDeleteMemory,
  onAddSampleMemories,
}) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')

  const stats = useMemo(() => {
    const unlocked = memories.filter((m) => !isMemoryLocked(m)).length
    const locked = memories.length - unlocked
    const withMedia = memories.filter((m) => m.photoUrl || m.videoUrl).length
    return { total: memories.length, unlocked, locked, withMedia }
  }, [memories])

  const filteredMemories = useMemo(() => {
    const q = query.trim().toLowerCase()

    const list = memories.filter((memory) => {
      const locked = isMemoryLocked(memory)
      if (filter === 'unlocked' && locked) return false
      if (filter === 'locked' && !locked) return false
      if (filter === 'media' && !memory.photoUrl && !memory.videoUrl) return false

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
      if (sortBy === 'oldest') {
        return new Date(a.date || a.createdAt) - new Date(b.date || b.createdAt)
      }
      if (sortBy === 'delivery') {
        const aTime = a.deliveryDate ? new Date(a.deliveryDate).getTime() : Number.MAX_SAFE_INTEGER
        const bTime = b.deliveryDate ? new Date(b.deliveryDate).getTime() : Number.MAX_SAFE_INTEGER
        return aTime - bTime
      }
      return new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt)
    })
  }, [memories, query, filter, sortBy])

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

        <button type="button" className="btn btn-primary btn-lg" onClick={onAddMemory}>
          <PlusIcon size={18} />
          <span>Add Memory</span>
        </button>
      </section>

      <StatsBar
        total={stats.total}
        unlocked={stats.unlocked}
        locked={stats.locked}
        withMedia={stats.withMedia}
      />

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
          <div className="filter-pills" role="tablist" aria-label="Filter memories">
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
        </div>
      </section>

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
            }}
          >
            Reset Search &amp; Filters
          </button>
        </div>
      ) : (
        <section className="memory-grid" aria-label="Saved memories">
          {filteredMemories.map((memory) => (
            <MemoryCard
              key={memory.id}
              memory={memory}
              onView={onViewMemory}
              onEdit={onEditMemory}
              onDelete={onDeleteMemory}
            />
          ))}
        </section>
      )}
    </main>
  )
}
