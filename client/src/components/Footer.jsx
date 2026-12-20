import { CapsuleLogo, HeartIcon } from './Icons'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <span className="footer-logo">
            <CapsuleLogo size={16} />
          </span>
          <span>Digital Memory Capsule</span>
        </div>
        <p className="footer-note">
          Made with <HeartIcon size={13} /> to preserve stories, photos, videos &amp; future wishes.
        </p>
      </div>
    </footer>
  )
}
