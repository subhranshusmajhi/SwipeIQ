import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RGBAFormat,
} from 'three'
import type { Texture } from 'three'
import type { Network } from '../data/types'
import { cardDesigns, cardFinishes, defaultNetworkFinish, type CardFinishId } from './cardArt'

export interface MaterialStock {
  tint: string
  roughness: number
  metalness: number
  film: number
  thickness: [number, number]
  clearcoat: number
  grainAngle: number
  opacity?: number
  transparent?: boolean
}

export const finishStocks: Record<CardFinishId, MaterialStock> = {
  'iridescent-emerald': {
    tint: '#0d5e57',
    roughness: 0.21,
    metalness: 0.9,
    film: 1.0,
    thickness: [150, 620],
    clearcoat: 0.72,
    grainAngle: 0.35,
  },
  'midnight-sapphire': {
    tint: '#1d448f',
    roughness: 0.24,
    metalness: 0.88,
    film: 0.94,
    thickness: [155, 480],
    clearcoat: 0.62,
    grainAngle: 0.22,
  },
  'matte-graphite': {
    tint: '#2c303a',
    roughness: 0.34,
    metalness: 0.86,
    film: 0.62,
    thickness: [240, 520],
    clearcoat: 0.36,
    grainAngle: Math.PI / 2,
  },
  'pearl-platinum': {
    tint: '#c3cede',
    roughness: 0.24,
    metalness: 0.86,
    film: 0.88,
    thickness: [140, 440],
    clearcoat: 0.54,
    grainAngle: Math.PI / 2,
  },
  'brushed-titanium': {
    tint: '#64748b',
    roughness: 0.27,
    metalness: 0.92,
    film: 0.45,
    thickness: [180, 380],
    clearcoat: 0.42,
    grainAngle: 0.05,
  },
  'liquid-chrome': {
    tint: '#cbd5e1',
    roughness: 0.09,
    metalness: 0.98,
    film: 0.95,
    thickness: [190, 720],
    clearcoat: 0.92,
    grainAngle: 0.75,
  },
  'frosted-glass': {
    tint: '#244673',
    roughness: 0.38,
    metalness: 0.32,
    film: 0.82,
    thickness: [200, 640],
    clearcoat: 0.88,
    grainAngle: 0.5,
    opacity: 0.88,
    transparent: true,
  },
  'champagne-gold': {
    tint: '#b88f4c',
    roughness: 0.2,
    metalness: 0.93,
    film: 0.78,
    thickness: [220, 580],
    clearcoat: 0.7,
    grainAngle: 0.15,
  },
}

function makeFilm(network: Network) {
  const width = 160
  const height = 96
  const channels = new Uint8Array(width * height * 4)

  for (let row = 0; row < height; row++) {
    const y = row / (height - 1)
    for (let col = 0; col < width; col++) {
      const x = col / (width - 1)
      const index = (row * width + col) * 4
      let coating = 0.84
      let thickness = 0.52

      if (network === 'RuPay') {
        const wave = Math.sin(x * 7.2 + y * 5.4)
        coating += 0.15 * wave
        thickness += 0.36 * Math.cos(x * 6.4 - y * 4.8)
      } else if (network === 'Visa') {
        const sweep = y + 0.46 * Math.sin(x * 2.35) - 0.65 * x
        coating += 0.14 * Math.sin(sweep * 13)
        thickness += 0.34 * Math.sin(sweep * 8.2 + 0.4)
      } else if (network === 'Mastercard') {
        const facets = Math.abs(Math.sin((x + 0.25 * y) * 14))
        coating += 0.16 * facets
        thickness += 0.26 * facets + 0.15 * Math.sin(y * 5.2 - x * 3.1)
      } else {
        const centre = x - 0.55
        const arc = y + 1.32 * centre * centre
        coating += 0.13 * Math.sin(arc * 12.5)
        thickness += 0.3 * Math.sin(arc * 7.8 + 0.75)
      }

      channels[index] = Math.round(Math.min(1, Math.max(0.05, coating)) * 255)
      channels[index + 1] = Math.round(Math.min(1, Math.max(0.05, thickness)) * 255)
      channels[index + 2] = 255
      channels[index + 3] = 255
    }
  }

  const texture = new DataTexture(channels, width, height, RGBAFormat)
  texture.repeat.set(1 / 2.52, 1 / 1.588)
  texture.offset.set(0.5, 0.5)
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

export function createCardFace(
  network: Network,
  brush: Texture | null,
  finishId: CardFinishId = defaultNetworkFinish[network],
): MeshPhysicalMaterial {
  const finish = finishStocks[finishId]
  const film = makeFilm(network)
  const material = new MeshPhysicalMaterial({
    color: finish.tint,
    metalness: finish.metalness,
    roughness: finish.roughness,
    iridescence: finish.film,
    iridescenceIOR: 1.48,
    iridescenceThicknessRange: finish.thickness,
    iridescenceMap: film,
    iridescenceThicknessMap: film,
    anisotropy: 0.78,
    anisotropyRotation: finish.grainAngle,
    clearcoat: finish.clearcoat,
    clearcoatRoughness: 0.22,
    bumpMap: brush,
    bumpScale: 0.0022,
    transparent: Boolean(finish.transparent),
    opacity: finish.opacity ?? 1,
  })
  material.addEventListener('dispose', () => film.dispose())
  return material
}

export function applyFinishToMaterial(material: MeshPhysicalMaterial, finishId: CardFinishId): void {
  const finish = finishStocks[finishId]
  material.color.set(finish.tint)
  material.metalness = finish.metalness
  material.roughness = finish.roughness
  material.iridescence = finish.film
  material.iridescenceThicknessRange = finish.thickness
  material.anisotropyRotation = finish.grainAngle
  material.clearcoat = finish.clearcoat
  material.transparent = Boolean(finish.transparent)
  material.opacity = finish.opacity ?? 1
  material.needsUpdate = true
}

export function createCardRim(network: Network, finishId?: CardFinishId): MeshStandardMaterial {
  const edge = finishId ? cardFinishes[finishId].edge : cardDesigns[network].edge
  return new MeshStandardMaterial({
    color: edge,
    metalness: 0.94,
    roughness: 0.18,
  })
}
