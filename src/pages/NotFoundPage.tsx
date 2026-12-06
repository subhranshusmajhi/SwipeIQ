import { RouteLink } from '../components/SiteChrome'

export function NotFoundPage({ path }: { path: string }) {
  return (
    <main id="main-content" className="sq-container" style={{ paddingBlock: '64px 96px', maxWidth: 680 }}>
      <span className="sq-eyebrow">404 · Page Not Found</span>
      <h1 className="sq-h1" style={{ fontSize: 'clamp(30px, 4vw, 48px)' }}>
        We couldn&apos;t find that SwipeIQ route.
      </h1>
      <p className="sq-muted" style={{ marginBottom: 24 }}>
        The path <code>{path}</code> does not match an active card record or tool route in our current verified catalog.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        <RouteLink to="/cards" className="sq-btn">
          Browse Verified Cards
        </RouteLink>
        <RouteLink to="/" className="sq-btn sq-btn--secondary">
          Return to Homepage
        </RouteLink>
      </div>
    </main>
  )
}
