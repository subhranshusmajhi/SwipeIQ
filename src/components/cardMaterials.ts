import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RGBAFormat,
} from 'three'
import type { Texture } from 'three'
import type { Network } from '../data/cards'
import { cardDesigns } from './cardArt'

const stock = {
  Visa: {
    tint: '#1d448f',
    roughness: 0.24,
    metalness: 0.88,
    film: 0.94,
    thickness: [155, 480],
    clearcoat: 0.62,
    grainAngle: 0.22,
  },
  Mastercard: {
    tint: '#2c303a',
    roughness: 0.28,
    metalness: 0.9,
    film: 0.72,
    thickness: [240, 520],
    clearcoat: 0.54,
    grainAngle: Math.PI / 2,
  },
  'American Express': {
    tint: '#c3cede',
    roughness: 0.25,
    metalness: 0.86,
    film: 0.88,
    thickness: [140, 440],
    clearcoat: 0.5,
    grainAngle: Math.PI / 2,
  },
} satisfies Record<Network, {
  tint: string
  roughness: number
  metalness: number
  film: number
  thickness: [number, number]
  clearcoat: number
  grainAngle: number
}>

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

      if (network === 'Visa') {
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

export function createCardFace(network: Network, brush: Texture | null): MeshPhysicalMaterial {
  const finish = stock[network]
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
  })
  material.addEventListener('dispose', () => film.dispose())
  return material
}

export function createCardRim(network: Network): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color: cardDesigns[network].edge,
    metalness: 0.94,
    roughness: 0.18,
  })
}
