import { cards } from './cards'
import { getCardVisualProfile } from './cardVisuals'
import { issuers } from './issuers'
import type { Network } from './types'

export type ExtendedNetwork = Network | 'Diners Club'

export type RightsStatus =
  | 'factual-text-only-pending-written-license'
  | 'original-illustrative-used-rights-unconfirmed'
  | 'editorial-media-kit-restricted-to-press'

export interface NetworkBrandRecord {
  network: ExtendedNetwork
  brandCenterUrl: string
  officialHex: string
  badgeBgHex: string
  badgeBorderHex: string
  logoUsageRights: RightsStatus
  placementPolicy: string
  lastVerified: string
  trademarkDisclosure: string
}

export const NETWORK_BRAND_REGISTRY: Record<ExtendedNetwork, NetworkBrandRecord> = {
  Visa: {
    network: 'Visa',
    brandCenterUrl: 'https://www.visa.co.in/',
    officialHex: '#1A1F71',
    badgeBgHex: '#EFF6FF',
    badgeBorderHex: '#BFDBFE',
    logoUsageRights: 'factual-text-only-pending-written-license',
    placementPolicy: 'Factual network text & colour cue placed beside illustrative card; proprietary Visa logo withheld pending merchant/partner clearance.',
    lastVerified: '2026-12-06',
    trademarkDisclosure: 'Visa is a registered trademark of Visa International Service Association.',
  },
  Mastercard: {
    network: 'Mastercard',
    brandCenterUrl: 'https://brand.mastercard.com/',
    officialHex: '#EB001B',
    badgeBgHex: '#FFF7ED',
    badgeBorderHex: '#FED7AA',
    logoUsageRights: 'factual-text-only-pending-written-license',
    placementPolicy: 'Factual network text & dual-tone accent badge beside illustrative card; overlapping circle mark requires formal Mastercard Brand Center agreement.',
    lastVerified: '2026-12-06',
    trademarkDisclosure: 'Mastercard is a registered trademark of Mastercard International Incorporated.',
  },
  RuPay: {
    network: 'RuPay',
    brandCenterUrl: 'https://www.npci.org.in/what-we-do/rupay/product-overview',
    officialHex: '#0F766E',
    badgeBgHex: '#ECFDF5',
    badgeBorderHex: '#A7F3D0',
    logoUsageRights: 'factual-text-only-pending-written-license',
    placementPolicy: 'Factual RuPay label & tricolour-inspired dot indicator beside illustrative card; NPCI brand mark download subject to NPCI written guidelines.',
    lastVerified: '2026-12-06',
    trademarkDisclosure: 'RuPay is a registered trademark of the National Payments Corporation of India (NPCI).',
  },
  'American Express': {
    network: 'American Express',
    brandCenterUrl: 'https://www.americanexpress.com/en-in/',
    officialHex: '#006FCF',
    badgeBgHex: '#F0F9FF',
    badgeBorderHex: '#BAE6FD',
    logoUsageRights: 'factual-text-only-pending-written-license',
    placementPolicy: 'Factual American Express text & heritage guilloché frame beside/on original hardware; Blue Box & Centurion marks are restricted.',
    lastVerified: '2026-12-06',
    trademarkDisclosure: 'American Express and Membership Rewards are registered trademarks of American Express Company.',
  },
  'Diners Club': {
    network: 'Diners Club',
    brandCenterUrl: 'https://www.dinersclub.com/',
    officialHex: '#004A97',
    badgeBgHex: '#F1F5F9',
    badgeBorderHex: '#CBD5E1',
    logoUsageRights: 'factual-text-only-pending-written-license',
    placementPolicy: 'Supported cleanly as factual network text disclosure pending Diners Club press/brand toolkit approval.',
    lastVerified: '2026-12-06',
    trademarkDisclosure: 'Diners Club International is a registered trademark of Discover Financial Services.',
  },
}

export interface IssuerBrandRecord {
  issuerId: string
  issuerName: string
  shortCode: string
  brandAccentColor: string
  officialMediaOrBrandPortal: string
  logoUsageRights: RightsStatus
  cardArtworkUsageRights: RightsStatus
  notes: string
  lastVerified: string
}

export const ISSUER_BRAND_REGISTRY: readonly IssuerBrandRecord[] = issuers.map((issuer) => {
  const isIdfc = issuer.id === 'idfc-first'
  return {
    issuerId: issuer.id,
    issuerName: issuer.name,
    shortCode: issuer.shortCode,
    brandAccentColor: issuer.accentColor,
    officialMediaOrBrandPortal: isIdfc
      ? 'https://www.idfcfirst.bank.in/content/dam/idfcfirstbank/pdf/media-kit/index.html'
      : issuer.cardsPortalUrl,
    logoUsageRights: isIdfc
      ? 'editorial-media-kit-restricted-to-press'
      : 'factual-text-only-pending-written-license',
    cardArtworkUsageRights: 'original-illustrative-used-rights-unconfirmed',
    notes: isIdfc
      ? 'IDFC FIRST publishes a public press Media Kit restricting reuse outside editorial/approved partnership guidelines; SwipeIQ renders original illustrative artwork & factual text.'
      : 'Issuer terms restrict reproduction of proprietary bank logos and product photography without written corporate communications approval; SwipeIQ uses researched colour palettes & original illustrations.',
    lastVerified: '2026-12-06',
  }
})

export interface CardBrandAssetEntry {
  cardId: string
  productName: string
  issuerName: string
  networkVariant: string
  officialAssetSource: string
  logoUsageRights: RightsStatus
  cardArtworkUsageRights: RightsStatus
  verifiedDominantColors: readonly [string, string, string]
  orientation: 'landscape' | 'portrait' | 'virtual-portrait'
  material: 'metal' | 'matte' | 'gloss' | 'translucent'
  lastVisualVerificationDate: string
  originalIllustrationAsset: string
  trademarkDisclosure: string
}

export const CARD_BRAND_ASSET_REGISTRY: readonly CardBrandAssetEntry[] = cards.map((card) => {
  const visual = getCardVisualProfile(card)
  const issuerBrand = ISSUER_BRAND_REGISTRY.find((ib) => ib.issuerId === card.issuerId)
  return {
    cardId: card.id,
    productName: card.name,
    issuerName: card.issuer,
    networkVariant: card.cardVariant,
    officialAssetSource: card.officialProductUrl,
    logoUsageRights: issuerBrand?.logoUsageRights ?? 'factual-text-only-pending-written-license',
    cardArtworkUsageRights: 'original-illustrative-used-rights-unconfirmed',
    verifiedDominantColors: [visual.dominantColor, visual.secondaryColor, visual.accentColor],
    orientation: visual.orientation,
    material: visual.material,
    lastVisualVerificationDate: visual.visualVerifiedDate,
    originalIllustrationAsset: `illustrative://${card.id}/${visual.orientation}/${visual.material}`,
    trademarkDisclosure: `Product name "${card.name}" and "${card.issuer}" trademarks belong to their respective owners. SwipeIQ displays an independent original illustration (${visual.appearanceSummary}).`,
  }
})
