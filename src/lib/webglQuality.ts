export type QualityTier = 'auto' | 'performance' | 'balanced' | 'high'

export interface ResolvedQualityProfile {
  tier: QualityTier
  maxDpr: number
  shadows: boolean
  particleScale: number
  geometryDetail: 'compact' | 'standard' | 'high'
  allowAmbientLoop: boolean
}

const STORAGE_KEY = 'swipeiq-quality-tier-v1'

export function getSavedQualityTier(): QualityTier {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === 'auto' || raw === 'performance' || raw === 'balanced' || raw === 'high') return raw
  } catch {
    // Storage unavailable in private browsing or SSR.
  }
  return 'auto'
}

export function saveQualityTier(tier: QualityTier): void {
  try {
    localStorage.setItem(STORAGE_KEY, tier)
  } catch {
    // Non-fatal.
  }
  document.dispatchEvent(new CustomEvent('swipeiq:quality-change', { detail: tier }))
}

export function resolveQualityProfile(tier: QualityTier, viewportWidth: number, reducedMotion: boolean): ResolvedQualityProfile {
  const isMobile = viewportWidth < 768
  if (reducedMotion) {
    return {
      tier,
      maxDpr: isMobile ? 1.2 : 1.5,
      shadows: false,
      particleScale: 0.4,
      geometryDetail: isMobile ? 'compact' : 'standard',
      allowAmbientLoop: false,
    }
  }
  if (tier === 'performance') {
    return {
      tier,
      maxDpr: 1.0,
      shadows: false,
      particleScale: 0.35,
      geometryDetail: 'compact',
      allowAmbientLoop: true,
    }
  }
  if (tier === 'high') {
    return {
      tier,
      maxDpr: isMobile ? 1.5 : 2.0,
      shadows: true,
      particleScale: 1.0,
      geometryDetail: 'high',
      allowAmbientLoop: true,
    }
  }
  if (tier === 'balanced' || isMobile) {
    return {
      tier,
      maxDpr: isMobile ? 1.25 : 1.5,
      shadows: !isMobile,
      particleScale: isMobile ? 0.45 : 0.75,
      geometryDetail: isMobile ? 'compact' : 'standard',
      allowAmbientLoop: true,
    }
  }
  // Auto on desktop
  return {
    tier: 'auto',
    maxDpr: 1.6,
    shadows: true,
    particleScale: 1.0,
    geometryDetail: 'high',
    allowAmbientLoop: true,
  }
}

export function isWebGL2Available(): boolean {
  if (typeof window === 'undefined' || !('WebGL2RenderingContext' in window)) return false
  try {
    const probe = document.createElement('canvas')
    const gl = probe.getContext('webgl2', { powerPreference: 'low-power' })
    return Boolean(gl)
  } catch {
    return false
  }
}
