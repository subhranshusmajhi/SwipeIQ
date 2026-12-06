import type { MonthlyCategorySpend } from './calculators'

export interface SavedComparison {
  id: string
  name: string
  cardIds: string[]
  savedAtIso: string
}

export interface WorkspaceState {
  favoriteCardIds: string[]
  compareCardIds: string[]
  recentlyExploredIds: string[]
  savedComparisons: SavedComparison[]
  spendingProfile: MonthlyCategorySpend
}

const STORAGE_KEY = 'swipeiq-workspace-v1'

export const defaultSpendingProfile: MonthlyCategorySpend = {
  onlineShopping: 12000,
  diningGroceries: 8000,
  utilitiesBills: 4000,
  upiMerchants: 6000,
  fuel: 3000,
  travelPortal: 5000,
  generalOffline: 4000,
  excludedSpend: 0,
}

export const defaultWorkspaceState: WorkspaceState = {
  favoriteCardIds: [],
  compareCardIds: ['hdfc-millennia', 'sbi-cashback', 'icici-amazon-pay', 'hdfc-tata-neu-infinity'],
  recentlyExploredIds: [],
  savedComparisons: [],
  spendingProfile: defaultSpendingProfile,
}

export function loadWorkspace(): WorkspaceState {
  if (typeof window === 'undefined') return defaultWorkspaceState
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultWorkspaceState
    const parsed = JSON.parse(raw) as Partial<WorkspaceState>
    return {
      favoriteCardIds: Array.isArray(parsed.favoriteCardIds) ? parsed.favoriteCardIds.filter((x) => typeof x === 'string') : [],
      compareCardIds: Array.isArray(parsed.compareCardIds) && parsed.compareCardIds.length
        ? parsed.compareCardIds.filter((x) => typeof x === 'string').slice(0, 4)
        : defaultWorkspaceState.compareCardIds,
      recentlyExploredIds: Array.isArray(parsed.recentlyExploredIds) ? parsed.recentlyExploredIds.filter((x) => typeof x === 'string').slice(0, 8) : [],
      savedComparisons: Array.isArray(parsed.savedComparisons) ? parsed.savedComparisons.slice(0, 10) : [],
      spendingProfile: parsed.spendingProfile ? { ...defaultSpendingProfile, ...parsed.spendingProfile } : defaultSpendingProfile,
    }
  } catch {
    return defaultWorkspaceState
  }
}

export function saveWorkspace(state: WorkspaceState): boolean {
  if (typeof window === 'undefined') return false
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

export function clearWorkspace(): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Non-fatal.
  }
}
