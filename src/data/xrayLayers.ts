export interface XRayLayerInfo {
  index: number
  title: string
  colorHex: string
  tag: string
}

export const XRAY_LAYERS: readonly XRayLayerInfo[] = [
  { index: 0, title: '1. Identity Layer', colorHex: '#1d4ed8', tag: 'Network & Issuer Entity' },
  { index: 1, title: '2. Annual Fees', colorHex: '#047857', tag: 'Joining + Renewal + 18% GST' },
  { index: 2, title: '3. Rewards Engine', colorHex: '#0f766e', tag: 'Base & Accelerated Earn' },
  { index: 3, title: '4. Caps & Exclusions', colorHex: '#c2410c', tag: 'Monthly Ceilings & MCCs' },
  { index: 4, title: '5. Lounge Benefits', colorHex: '#5b21b6', tag: 'Membership vs Spend Gate' },
  { index: 5, title: '6. UPI Support', colorHex: '#0369a1', tag: 'NPCI RuPay P2M QR' },
  { index: 6, title: '7. Foreign Spending', colorHex: '#b45309', tag: 'Forex Markup + 18% GST' },
  { index: 7, title: '8. Finance Charges', colorHex: '#be123c', tag: 'Revolving Interest & MAD' },
]
