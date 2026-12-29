import {
  ArrowRightIcon,
  CalendarIcon,
  ClockIcon,
  ImageIcon,
  LockIcon,
  SearchIcon,
  ShieldIcon,
  SparkleIcon,
} from './Icons'

const FEATURES = [
  {
    icon: ImageIcon,
    title: 'Photos, Videos & Stories',
    description:
      'Keep your favorite photographs, short video clips, and heartfelt notes organized together inside one serene capsule.',
  },
  {
    icon: ClockIcon,
    title: 'Future Delivery Capsules',
    description:
      'Seal special letters until a chosen future date and watch the countdown until the moment is ready to open.',
  },
  {
    icon: SearchIcon,
    title: 'Instant Search & Filters',
    description:
      'Find any milestone, trip, or message in seconds by keyword, category, date, or time-lock status.',
  },
  {
    icon: ShieldIcon,
    title: 'Private Personal Vault',
    description:
      'Your memories stay neatly protected behind your personal account, ready for Firebase cloud sync anytime.',
  },
]

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Capture a Moment',
    description: 'Write a story, choose a meaningful date, and attach a favorite photo or video clip.',
  },
  {
    step: '02',
    title: 'Keep Open or Seal It',
    description: 'Save it for instant browsing, or lock it as a time capsule with a future delivery date.',
  },
  {
    step: '03',
    title: 'Revisit Forever',
    description: 'Search, filter by category, edit details, or switch to Timeline view whenever nostalgia calls.',
  },
]

export default function LandingPage({ onGetStarted, onSignIn, onTryDemo, demoLoading }) {
  return (
    <main className="landing">
      <section className="hero-section">
        <div className="hero-content">
          <div className="eyebrow-pill">
            <SparkleIcon size={14} />
            <span>Your serene space for cherished moments</span>
          </div>

          <h1 className="hero-title">
            Digital Memory
            <br />
            <span className="gradient-text">Capsule</span>
          </h1>

          <p className="hero-subtitle">
            Welcome to a quiet, pastel sanctuary for life&apos;s meaningful moments. Preserve
            photos, videos, stories, and heartfelt messages — or seal them as time capsules
            to be opened on a special future date.
          </p>

          <div className="hero-cta-group">
            <button type="button" className="btn btn-primary btn-lg" onClick={onGetStarted}>
              <span>Get Started Free</span>
              <ArrowRightIcon size={17} />
            </button>

            <button
              type="button"
              className="btn btn-soft btn-lg"
              onClick={onTryDemo}
              disabled={demoLoading}
            >
              <SparkleIcon size={16} />
              <span>{demoLoading ? 'Opening Demo...' : 'Explore Demo Vault'}</span>
            </button>
          </div>

          <p className="hero-login-link">
            Already have a capsule vault?{' '}
            <button type="button" className="inline-link-btn" onClick={onSignIn}>
              Sign in here
            </button>
          </p>
        </div>

        <div className="hero-showcase" aria-hidden="true">
          <div className="showcase-card showcase-main">
            <div className="showcase-art">
              <div className="art-sun" />
              <div className="art-hill art-hill-one" />
              <div className="art-hill art-hill-two" />
              <span className="showcase-tag">Travel</span>
            </div>
            <div className="showcase-body">
              <span className="showcase-meta">
                <CalendarIcon size={13} /> Oct 18, 2026
              </span>
              <h3>Sunset Picnic at Lavender Hill</h3>
              <p>
                &ldquo;We promised to remember the pink skies, warm laughter, and every
                dream we whispered that evening.&rdquo;
              </p>
            </div>
          </div>

          <div className="showcase-card showcase-float-top">
            <div className="float-icon lock">
              <LockIcon size={16} />
            </div>
            <div>
              <strong>Sealed Time Capsule</strong>
              <small>Unlocks in 182 days</small>
            </div>
          </div>

          <div className="showcase-card showcase-float-bottom">
            <div className="float-icon photo">
              <ImageIcon size={16} />
            </div>
            <div>
              <strong>Photos &amp; Videos Saved</strong>
              <small>Safe in your personal vault</small>
            </div>
          </div>
        </div>
      </section>

      <section className="features-section">
        <div className="section-heading">
          <p className="section-kicker">THOUGHTFULLY CRAFTED</p>
          <h2>Everything your memories deserve</h2>
          <p>
            Designed to replace scattered galleries and lost notes with one calm,
            organized home for the moments that matter most.
          </p>
        </div>

        <div className="features-grid">
          {FEATURES.map((feature) => {
            const Icon = feature.icon
            return (
              <article key={feature.title} className="feature-card">
                <span className="feature-icon">
                  <Icon size={20} />
                </span>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </article>
            )
          })}
        </div>
      </section>

      <section className="steps-section" aria-label="How Digital Memory Capsule works">
        <div className="section-heading">
          <p className="section-kicker">SIMPLE &amp; SERENE</p>
          <h2>How your time capsule works</h2>
        </div>
        <div className="steps-grid">
          {HOW_IT_WORKS.map((item) => (
            <div key={item.step} className="step-card">
              <span className="step-number">{item.step}</span>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="cta-banner">
        <div className="cta-banner-inner">
          <p className="section-kicker">START TODAY</p>
          <h2>Seal your first memory in under a minute</h2>
          <p>
            Write a note to your future self, attach a favorite photo or video, and pick
            when it unlocks.
          </p>
          <div className="hero-cta-group center">
            <button type="button" className="btn btn-primary btn-lg" onClick={onGetStarted}>
              <span>Create Your Capsule</span>
              <ArrowRightIcon size={17} />
            </button>
            <button type="button" className="btn btn-soft btn-lg" onClick={onSignIn}>
              <span>Sign In</span>
            </button>
          </div>
        </div>
      </section>
    </main>
  )
}
