import {
  BoxGeometry, Color, ExtrudeGeometry, Group, MathUtils, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, PlaneGeometry, Shape, SpotLight,
} from 'three'
import type { BufferGeometry, Material } from 'three'

export interface StudioArchitecture {
  group: Group
  update(time: number, x: number, y: number, palette: Color, scroll?: number): void
  dispose(): void
}

function portalProfile(radius: number, width: number, legs: number) {
  const inner = radius - width
  const shape = new Shape()
  shape.moveTo(radius, -legs)
  shape.lineTo(radius, 0)
  shape.absarc(0, 0, radius, 0, Math.PI, false)
  shape.lineTo(-radius, -legs)
  shape.lineTo(-inner, -legs)
  shape.lineTo(-inner, 0)
  shape.absarc(0, 0, inner, Math.PI, 0, true)
  shape.lineTo(inner, -legs)
  shape.closePath()
  return shape
}

function portalGeometry(radius: number, width: number, depth: number) {
  return new ExtrudeGeometry(portalProfile(radius, width, 3.2), {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 3,
    curveSegments: 36,
  })
}

export function createArchitecture(): StudioArchitecture {
  const group = new Group()
  const geometries = new Set<BufferGeometry>()
  const materials = new Set<Material>()
  const box = new BoxGeometry(1, 1, 1)

  const brushedSlate = new MeshPhysicalMaterial({
    color: '#465874',
    metalness: 0.62,
    roughness: 0.36,
    clearcoat: 0.25,
    envMapIntensity: 1.05,
  })
  const obsidian = new MeshPhysicalMaterial({
    color: '#1b202d',
    metalness: 0.78,
    roughness: 0.28,
    clearcoat: 0.35,
    envMapIntensity: 1.1,
  })
  const champagneGold = new MeshPhysicalMaterial({
    color: '#a8875a',
    metalness: 0.88,
    roughness: 0.24,
    clearcoat: 0.4,
    envMapIntensity: 1.25,
  })
  const floorMaterial = new MeshPhysicalMaterial({
    color: '#2c3445',
    metalness: 0.72,
    roughness: 0.24,
    clearcoat: 0.45,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.0,
  })
  const accent = new MeshBasicMaterial({ color: '#f3caa1' })
  const cold = new MeshBasicMaterial({ color: '#8ab6ff' })
  const architectureTint = new Color()
  const warmTint = new Color('#ffbf8f')

  function mesh(geometry: BufferGeometry, material: Material) {
    geometries.add(geometry)
    materials.add(material)
    const model = new Mesh(geometry, material)
    group.add(model)
    return model
  }

  function slab(x: number, y: number, z: number, w: number, h: number, d: number, material: Material) {
    const model = mesh(box, material)
    model.position.set(x, y, z)
    model.scale.set(w, h, d)
    return model
  }

  const floor = mesh(new PlaneGeometry(64, 56), floorMaterial)
  floor.position.set(0, -1.92, -7)
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true

  const portal = portalGeometry(4.65, 0.96, 0.76)
  const molding = portalGeometry(4.64, 0.21, 0.06)
  const rim = portalGeometry(3.75, 0.052, 0.02)
  for (const [index, depth] of [-4.0, -6.4, -8.9].entries()) {
    const offset = 0.55 + index * 0.16
    mesh(portal, index === 0 ? brushedSlate : obsidian).position.set(offset, 0.55, depth)
    mesh(molding, index === 1 ? champagneGold : obsidian).position.set(offset, 0.55, depth + 0.77)
    mesh(rim, index === 0 ? cold : accent).position.set(offset, 0.55, depth + 0.79)
  }

  const leftPillar = slab(-2.65, 0.45, -2.55, 0.95, 5.4, 1.15, champagneGold)
  leftPillar.rotation.y = 0.14
  slab(-2.12, 0.45, -2.02, 0.045, 5.3, 0.03, accent).rotation.y = 0.14

  const rightWall = slab(4.15, 0.4, -1.65, 1.65, 5.8, 1.4, brushedSlate)
  rightWall.rotation.y = -0.34
  slab(3.45, 0.4, -1.05, 0.055, 5.6, 0.03, champagneGold).rotation.y = -0.34
  slab(3.52, 0.4, -1.02, 0.022, 5.6, 0.02, cold).rotation.y = -0.34

  for (const [index, x] of [-6.45, -5.55, 5.95, 6.75].entries()) {
    const column = slab(x, 0.4, -2.35 - index * 0.14, 0.66, 4.9, 1.25, index % 2 ? brushedSlate : obsidian)
    column.rotation.y = x < 0 ? 0.18 : -0.22
    slab(x + (x < 0 ? 0.34 : -0.34), 0.4, -1.72 - index * 0.14, 0.045, 4.7, 0.018, index < 2 ? cold : accent)
  }

  const runway = slab(0.28, -1.74, -0.58, 8.6, 0.22, 4.25, obsidian)
  runway.receiveShadow = true
  slab(0.28, -1.62, -0.58, 8.15, 0.09, 3.92, brushedSlate).receiveShadow = true
  slab(0.28, -1.675, 1.48, 8.1, 0.028, 0.018, cold)
  slab(0.28, -1.815, 1.72, 9.15, 0.11, 0.54, obsidian)
  slab(0.28, -1.86, 2.04, 9.5, 0.072, 0.36, champagneGold)

  const leftFloat = slab(-4.95, -1.18, 0.38, 1.55, 1.15, 2.85, obsidian)
  leftFloat.rotation.y = -0.18
  const rightFloat = slab(4.95, -1.42, 0.32, 1.24, 0.82, 2.25, brushedSlate)
  rightFloat.rotation.y = 0.2

  for (const [index, x] of [-4.75, -3.85, 4.25, 4.95].entries()) {
    slab(x, -1.865, -2.8, 0.022, 0.016, 12.6, index < 2 ? cold : accent)
  }

  const sweep = new SpotLight('#7eb2ff', 115, 26, 0.58, 0.75, 1.6)
  sweep.position.set(-5.2, 2.4, -0.4)
  sweep.target.position.set(1.6, -0.5, -4.6)
  const opposingLight = new SpotLight('#ffba85', 132, 26, 0.58, 0.78, 1.65)
  opposingLight.position.set(5.8, 3.0, -1.6)
  opposingLight.target.position.set(-1.5, -0.75, -2.9)
  group.add(sweep, opposingLight, sweep.target, opposingLight.target)

  return {
    group,
    update(time, x, y, palette, scroll = 0) {
      sweep.position.x = -5.2 + x * 1.35
      sweep.position.y = 2.4 + y * 0.65
      opposingLight.position.x = 5.8 + Math.sin(time * 0.29) * 0.45
      architectureTint.copy(palette).lerp(warmTint, 0.34)
      opposingLight.color.copy(architectureTint)
      accent.color.copy(architectureTint)
      cold.color.copy(palette).multiplyScalar(MathUtils.lerp(0.68, 0.96, (x + 1) * 0.5))
      leftPillar.position.y = 0.45 + scroll * 0.35
      rightWall.position.y = 0.4 + scroll * 0.25
    },
    dispose() {
      group.removeFromParent()
      for (const geometry of geometries) geometry.dispose()
      for (const material of materials) material.dispose()
      sweep.dispose()
      opposingLight.dispose()
    },
  }
}
