import { useEffect, useState } from 'react'
import { MotionConfig } from 'motion/react'
import { CalculatorCentre } from './components/CalculatorCentre'
import { CardDirectory } from './components/CardDirectory'
import { CardFinder } from './components/CardFinder'
import { CardStudio } from './components/CardStudio'
import { Comparison } from './components/Comparison'
import { Connectivity } from './components/Connectivity'
import { DiscoveryHub } from './components/DiscoveryHub'
import { Header, HowItWorks, MobileCompareBar, Networks } from './components/Editorial'
import { Experience } from './components/Experience'
import { Closing, Costs, EducationCentre, Faq, Footer, Security } from './components/Guidance'
import { HolographicShowcase } from './components/HolographicShowcase'
import { IridescentShowcase } from './components/IridescentShowcase'
import { cards } from './data/cards'
import type { LocaleCode } from './i18n'
import { clearWorkspace, defaultWorkspaceState, loadWorkspace, saveWorkspace, type WorkspaceState } from './lib/workspace'
import './styles/experience.css'
import './styles/premiere.css'
import './styles/swipeiq.css'

export default function App() {
  const [workspace, setWorkspace] = useState<WorkspaceState>(defaultWorkspaceState)
  const [locale, setLocale] = useState<LocaleCode>('en-IN')

  useEffect(() => {
    const loaded = loadWorkspace()
    try {
      const cmp = new URLSearchParams(window.location.search).get('cmp')
      if (cmp) {
        const ids = cmp.split(',').filter((id) => cards.some((c) => c.id === id)).slice(0, 4)
        if (ids.length >= 2) {
          setWorkspace({ ...loaded, compareCardIds: ids })
          return
        }
      }
    } catch {
      // Ignore query string errors.
    }
    setWorkspace(loaded)
  }, [])

  function updateWorkspace(updater: (prev: WorkspaceState) => WorkspaceState) {
    setWorkspace((prev) => {
      const next = updater(prev)
      saveWorkspace(next)
      return next
    })
  }

  function toggleCompare(cardId: string) {
    updateWorkspace((prev) => {
      const exists = prev.compareCardIds.includes(cardId)
      if (exists) {
        if (prev.compareCardIds.length <= 2) return prev
        return { ...prev, compareCardIds: prev.compareCardIds.filter((id) => id !== cardId) }
      }
      const next = [...prev.compareCardIds, cardId]
      return { ...prev, compareCardIds: next.length > 4 ? next.slice(next.length - 4) : next }
    })
  }

  function addCompare(cardId: string) {
    updateWorkspace((prev) => {
      if (prev.compareCardIds.includes(cardId)) return prev
      const next = [...prev.compareCardIds, cardId]
      return { ...prev, compareCardIds: next.length > 4 ? next.slice(next.length - 4) : next }
    })
  }

  function toggleFavorite(cardId: string) {
    updateWorkspace((prev) => ({
      ...prev,
      favoriteCardIds: prev.favoriteCardIds.includes(cardId)
        ? prev.favoriteCardIds.filter((id) => id !== cardId)
        : [...prev.favoriteCardIds, cardId],
    }))
  }

  function trackExplored(cardId: string) {
    updateWorkspace((prev) => ({
      ...prev,
      recentlyExploredIds: [cardId, ...prev.recentlyExploredIds.filter((id) => id !== cardId)].slice(0, 8),
    }))
  }

  function saveComparison(name: string, ids: readonly string[]) {
    updateWorkspace((prev) => ({
      ...prev,
      savedComparisons: [
        {
          id: `${Date.now()}`,
          name,
          cardIds: [...ids],
          savedAtIso: new Date().toISOString(),
        },
        ...prev.savedComparisons,
      ].slice(0, 8),
    }))
  }

  function handleClearWorkspace() {
    clearWorkspace()
    setWorkspace(defaultWorkspaceState)
  }

  function handleExportWorkspace() {
    try {
      const blob = new Blob([JSON.stringify(workspace, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'swipeiq-workspace.json'
      link.click()
      URL.revokeObjectURL(url)
    } catch {
      // Download unsupported in restricted contexts.
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <a className="skip-link" href="#main">Skip to content</a>
      <Header />
      <Experience />
      <main id="main" tabIndex={-1}>
        <CardStudio />
        <IridescentShowcase />
        <HolographicShowcase
          onAddToCompare={addCompare}
          onToggleFavorite={toggleFavorite}
          favoriteIds={workspace.favoriteCardIds}
          compareIds={workspace.compareCardIds}
        />
        <Networks />
        <HowItWorks />
        <CardDirectory
          compareIds={workspace.compareCardIds}
          favoriteIds={workspace.favoriteCardIds}
          onToggleCompare={toggleCompare}
          onToggleFavorite={toggleFavorite}
          onInspectCard={trackExplored}
        />
        <Costs />
        <Comparison
          compareIds={workspace.compareCardIds}
          spendingProfile={workspace.spendingProfile}
          onChangeCompareIds={(ids) => updateWorkspace((prev) => ({ ...prev, compareCardIds: ids }))}
          onSaveComparison={saveComparison}
        />
        <CalculatorCentre />
        <CardFinder />
        <DiscoveryHub
          workspace={workspace}
          onToggleFavorite={toggleFavorite}
          onLoadComparison={(ids) => {
            updateWorkspace((prev) => ({ ...prev, compareCardIds: ids }))
            document.getElementById('compare-arena')?.scrollIntoView({ behavior: 'smooth' })
          }}
          onClearWorkspace={handleClearWorkspace}
          onExportWorkspace={handleExportWorkspace}
        />
        <Connectivity />
        <Security />
        <EducationCentre />
        <Faq />
        <Closing />
      </main>
      <Footer locale={locale} onChangeLocale={setLocale} />
      <MobileCompareBar />
    </MotionConfig>
  )
}
