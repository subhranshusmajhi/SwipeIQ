import { useCallback, useEffect, useState } from 'react'
import { getLocale, type LocaleCode } from './i18n'
import { getRouteMeta, parseRoute, type RouteKind } from './lib/router'
import { clearWorkspace, defaultWorkspaceState, loadWorkspace, saveWorkspace } from './lib/workspace'
import { SiteFooter, SiteHeader } from './components/SiteChrome'
import { CalculatorsPage } from './pages/CalculatorsPage'
import { CardDetailPage } from './pages/CardDetailPage'
import { ComparePage } from './pages/ComparePage'
import { DirectoryPage } from './pages/DirectoryPage'
import { HomePage } from './pages/HomePage'
import { IssuersPage } from './pages/IssuersPage'
import { LegalPage } from './pages/LegalPage'
import { LoungesPage } from './pages/LoungesPage'
import { MerchantsPage } from './pages/MerchantsPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { PointsPage } from './pages/PointsPage'
import { SwipePage } from './pages/SwipePage'
import { ChangesRadarPage, LearnPage } from './pages/ToolBridgePage'
import { WalletPage } from './pages/WalletPage'
import { XRayPage } from './pages/XRayPage'

export interface AppProps {
  initialPath?: string
}

export default function App({ initialPath = '/' }: AppProps) {
  const [pathname, setPathname] = useState<string>(() => {
    if (typeof window !== 'undefined') return window.location.pathname
    return initialPath
  })
  const [workspace, setWorkspace] = useState(defaultWorkspaceState)
  const [locale, setLocale] = useState<LocaleCode>('en-IN')

  useEffect(() => {
    setWorkspace(loadWorkspace())
    const syncPath = () => setPathname(window.location.pathname)
    window.addEventListener('popstate', syncPath)
    window.addEventListener('swipeiq:navigate', syncPath)
    return () => {
      window.removeEventListener('popstate', syncPath)
      window.removeEventListener('swipeiq:navigate', syncPath)
    }
  }, [])

  const route: RouteKind = parseRoute(pathname)

  useEffect(() => {
    if (typeof document === 'undefined') return
    const meta = getRouteMeta(route)
    document.title = meta.title
    const descEl = document.querySelector('meta[name="description"]')
    if (descEl) descEl.setAttribute('content', meta.description)
  }, [route])

  const handleToggleCompare = useCallback((cardId: string) => {
    setWorkspace((prev) => {
      const exists = prev.compareCardIds.includes(cardId)
      const nextIds = exists
        ? prev.compareCardIds.filter((id) => id !== cardId)
        : prev.compareCardIds.length >= 4
          ? [...prev.compareCardIds.slice(1), cardId]
          : [...prev.compareCardIds, cardId]
      const updated = { ...prev, compareCardIds: nextIds }
      saveWorkspace(updated)
      return updated
    })
  }, [])

  const handleSetCompareIds = useCallback((ids: string[]) => {
    setWorkspace((prev) => {
      const updated = { ...prev, compareCardIds: ids.slice(0, 4) }
      saveWorkspace(updated)
      return updated
    })
  }, [])

  const handleSaveComparison = useCallback((cardIds: string[]) => {
    setWorkspace((prev) => {
      const entry = {
        id: `cmp-${Date.now()}`,
        name: cardIds.slice(0, 2).join(' vs '),
        cardIds,
        savedAtIso: new Date().toISOString(),
      }
      const updated = { ...prev, savedComparisons: [entry, ...prev.savedComparisons].slice(0, 8) }
      saveWorkspace(updated)
      return updated
    })
  }, [])

  const handleToggleFavorite = useCallback((cardId: string) => {
    setWorkspace((prev) => {
      const exists = prev.favoriteCardIds.includes(cardId)
      const nextIds = exists ? prev.favoriteCardIds.filter((id) => id !== cardId) : [...prev.favoriteCardIds, cardId]
      const updated = { ...prev, favoriteCardIds: nextIds }
      saveWorkspace(updated)
      return updated
    })
  }, [])

  const handleClearWorkspace = useCallback(() => {
    clearWorkspace()
    setWorkspace(defaultWorkspaceState)
  }, [])

  let pageNode: React.ReactNode
  switch (route.name) {
    case 'home':
      pageNode = <HomePage />
      break
    case 'directory':
      pageNode = (
        <DirectoryPage
          compareIds={workspace.compareCardIds}
          favoriteIds={workspace.favoriteCardIds}
          onToggleCompare={handleToggleCompare}
          onToggleFavorite={handleToggleFavorite}
        />
      )
      break
    case 'card-detail':
      pageNode = (
        <CardDetailPage
          card={route.card}
          compareIds={workspace.compareCardIds}
          savedIds={workspace.favoriteCardIds}
          onToggleCompare={handleToggleCompare}
          onToggleSaved={handleToggleFavorite}
        />
      )
      break
    case 'issuers':
      pageNode = <IssuersPage />
      break
    case 'changes':
      pageNode = <ChangesRadarPage />
      break
    case 'learn':
      pageNode = <LearnPage />
      break
    case 'legal':
      pageNode = <LegalPage topic={route.topic} />
      break
    case 'compare':
      pageNode = (
        <ComparePage
          compareIds={workspace.compareCardIds}
          onSetCompareIds={handleSetCompareIds}
          onSaveComparison={handleSaveComparison}
        />
      )
      break
    case 'swipe':
      pageNode = (
        <SwipePage
          savedIds={workspace.favoriteCardIds}
          compareIds={workspace.compareCardIds}
          onToggleSaved={handleToggleFavorite}
        />
      )
      break
    case 'merchants':
      pageNode = <MerchantsPage />
      break
    case 'wallet':
      pageNode = (
        <WalletPage
          savedIds={workspace.favoriteCardIds}
          compareIds={workspace.compareCardIds}
          onToggleSaved={handleToggleFavorite}
          onClearLocalWorkspace={handleClearWorkspace}
        />
      )
      break
    case 'calculators':
      pageNode = <CalculatorsPage />
      break
    case 'xray':
      pageNode = <XRayPage />
      break
    case 'lounges':
      pageNode = <LoungesPage />
      break
    case 'points':
      pageNode = <PointsPage />
      break
    case 'not-found':
      pageNode = <NotFoundPage path={route.path} />
      break
  }

  return (
    <div lang={locale} dir={getLocale(locale).dir}>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <SiteHeader route={route} compareCount={workspace.compareCardIds.length} />
      {pageNode}
      <SiteFooter locale={locale} onChangeLocale={setLocale} />
    </div>
  )
}
