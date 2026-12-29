import { useMemo, useState } from 'react'
import { CapsuleLogo, EyeIcon, EyeOffIcon, SparkleIcon } from './Icons'

function getPasswordStrength(password) {
  if (!password) return { score: 0, label: '', tone: '' }
  let score = 0
  if (password.length >= 6) score += 1
  if (password.length >= 10) score += 1
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1
  const meta = [
    { label: '', tone: '' },
    { label: 'Weak', tone: 'weak' },
    { label: 'Fair', tone: 'fair' },
    { label: 'Good', tone: 'good' },
    { label: 'Strong', tone: 'strong' },
  ]
  return { score, ...meta[score] }
}

export default function AuthPage({
  mode,
  onSwitchMode,
  onLogin,
  onRegister,
  onDemoLogin,
  loading,
}) {
  const isRegister = mode === 'register'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const strength = useMemo(() => getPasswordStrength(password), [password])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (isRegister && password !== confirmPassword) {
      setError('Passwords do not match. Please double-check both fields.')
      return
    }

    try {
      if (isRegister) {
        await onRegister({ name, email, password })
      } else {
        await onLogin({ email, password })
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    }
  }

  const handleModeSwitch = (nextMode) => {
    setError('')
    onSwitchMode(nextMode)
  }

  return (
    <main className="auth-page">
      <div className="auth-shell">
        <aside className="auth-visual" aria-hidden="true">
          <div className="auth-visual-badge">
            <CapsuleLogo size={26} />
          </div>
          <h2>
            Every small moment
            <br />
            <em>deserves to stay.</em>
          </h2>
          <p>
            Store photographs, videos, journal entries, and future-dated time capsules in a
            serene pastel space built just for you.
          </p>
          <ul className="auth-highlights">
            <li>Save notes, photos &amp; video clips together</li>
            <li>Lock messages until a chosen future delivery date</li>
            <li>Search, edit &amp; revisit memories anytime</li>
          </ul>
          <div className="auth-orb auth-orb-a" />
          <div className="auth-orb auth-orb-b" />
        </aside>

        <section className="auth-card">
          <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={!isRegister}
              className={`auth-tab ${!isRegister ? 'active' : ''}`}
              onClick={() => handleModeSwitch('login')}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isRegister}
              className={`auth-tab ${isRegister ? 'active' : ''}`}
              onClick={() => handleModeSwitch('register')}
            >
              Register
            </button>
          </div>

          <div className="auth-header">
            <h1>{isRegister ? 'Create your vault' : 'Welcome back'}</h1>
            <p>
              {isRegister
                ? 'Start preserving your stories, photos, and future time capsules.'
                : 'Sign in to revisit your memories and sealed capsules.'}
            </p>
          </div>

          {error && (
            <div className="form-alert" role="alert">
              {error}
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {isRegister && (
              <div className="field">
                <label htmlFor="auth-name">Full name</label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  placeholder="e.g. Maya Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="auth-email">Email address</label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="auth-password">Password</label>
              <div className="password-wrap">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  placeholder={isRegister ? 'At least 6 characters' : 'Enter your password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOffIcon size={17} /> : <EyeIcon size={17} />}
                </button>
              </div>
              {isRegister && password && (
                <div className={`strength-meter tone-${strength.tone}`} aria-live="polite">
                  <div className="strength-bars">
                    {[1, 2, 3, 4].map((level) => (
                      <span key={level} className={strength.score >= level ? 'filled' : ''} />
                    ))}
                  </div>
                  <small>{strength.label}</small>
                </div>
              )}
            </div>

            {isRegister && (
              <div className="field">
                <label htmlFor="auth-confirm-password">Confirm password</label>
                <input
                  id="auth-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
              {loading
                ? isRegister
                  ? 'Creating account...'
                  : 'Signing in...'
                : isRegister
                  ? 'Create Account'
                  : 'Sign In'}
            </button>
          </form>

          <div className="auth-divider">
            <span>or explore instantly</span>
          </div>

          <button
            type="button"
            className="btn btn-soft btn-block"
            onClick={onDemoLogin}
            disabled={loading}
          >
            <SparkleIcon size={16} />
            <span>Try Demo Account (with sample memories)</span>
          </button>

          <p className="auth-footer-note">
            Firebase authentication is pre-wired for deployment. Until credentials are
            configured, accounts are stored locally in your browser.
          </p>
        </section>
      </div>
    </main>
  )
}
