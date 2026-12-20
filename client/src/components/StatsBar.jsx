import { CapsuleLogo, ImageIcon, LockIcon, UnlockIcon } from './Icons'

export default function StatsBar({ total, unlocked, locked, withMedia }) {
  const items = [
    {
      label: 'Total Memories',
      value: total,
      icon: CapsuleLogo,
      tone: 'lavender',
    },
    {
      label: 'Ready to View',
      value: unlocked,
      icon: UnlockIcon,
      tone: 'mint',
    },
    {
      label: 'Time-Locked',
      value: locked,
      icon: LockIcon,
      tone: 'pink',
    },
    {
      label: 'Photos & Videos',
      value: withMedia,
      icon: ImageIcon,
      tone: 'rose',
    },
  ]

  return (
    <section className="stats-grid" aria-label="Memory vault summary">
      {items.map((item) => {
        const Icon = item.icon
        return (
          <div key={item.label} className="stat-card">
            <span className={`stat-icon tone-${item.tone}`} aria-hidden="true">
              <Icon size={20} />
            </span>
            <div>
              <strong className="stat-value">{item.value}</strong>
              <span className="stat-label">{item.label}</span>
            </div>
          </div>
        )
      })}
    </section>
  )
}
