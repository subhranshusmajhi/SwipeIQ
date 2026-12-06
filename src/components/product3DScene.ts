import {
  ACESFilmicToneMapping,
  AmbientLight,
  BufferGeometry,
  Color,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Scene,
  Shape,
  SpotLight,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  WebGLRenderer,
} from 'three'
import type { IndianCard } from '../data/types'
import { getCardVisualProfile } from '../data/cardVisuals'
import { getSavedQualityTier, resolveQualityProfile } from '../lib/webglQuality'
import { productCardImage } from './cardArt'

export interface Product3DControls {
  setProduct(card: IndianCard): void
  setFlipped(back: boolean): void
  rotate(dir: -1 | 1): void
  zoom(dir: -1 | 1): void
  reset(): void
  dispose(): void
}

function makeRoundedRect(w: number, h: number, radius: number, depth: number, bevel: number) {
  const x = w / 2
  const y = h / 2
  const s = new Shape()
  s.moveTo(-x + radius, -y)
  s.lineTo(x - radius, -y)
  s.quadraticCurveTo(x, -y, x, -y + radius)
  s.lineTo(x, y - radius)
  s.quadraticCurveTo(x, y, x - radius, y)
  s.lineTo(-x + radius, y)
  s.quadraticCurveTo(-x, y, -x, y - radius)
  s.lineTo(-x, -y + radius)
  s.quadraticCurveTo(-x, -y, -x + radius, -y)
  const g = new ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments: 14,
    steps: 1,
  })
  g.center()
  return g
}

export function createProduct3DStage(
  host: HTMLElement,
  initialCard: IndianCard,
  onReady: (ok: boolean) => void,
): Product3DControls {
  let renderer: WebGLRenderer
  try {
    renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  } catch {
    onReady(false)
    return {
      setProduct() {},
      setFlipped() {},
      rotate() {},
      zoom() {},
      reset() {},
      dispose() {},
    }
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const qProfile = resolveQualityProfile(getSavedQualityTier(), window.innerWidth, reducedMotion)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, qProfile.maxDpr))
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.18
  renderer.setSize(Math.max(host.clientWidth, 300), Math.max(host.clientHeight, 260))
  host.innerHTML = ''
  host.appendChild(renderer.domElement)

  const scene = new Scene()
  scene.background = new Color('#0f172a')

  const envScene = new Scene()
  envScene.background = new Color('#1e293b')
  const envKey = new DirectionalLight('#ffffff', 2.4)
  envKey.position.set(2, 4, 3)
  envScene.add(envKey, new AmbientLight('#94a3b8', 1.2))
  const pmrem = new PMREMGenerator(renderer)
  const envRT = pmrem.fromScene(envScene, 0.04)
  scene.environment = envRT.texture

  const camera = new PerspectiveCamera(35, Math.max(host.clientWidth, 300) / Math.max(host.clientHeight, 260), 0.1, 30)
  camera.position.set(0, 0.25, 4.3)
  camera.lookAt(0, 0, 0)

  scene.add(new AmbientLight('#e2e8f0', 0.9))
  const spotA = new SpotLight('#fff7ed', 44, 15, 0.72, 0.85, 1.2)
  spotA.position.set(-2.5, 2.5, 3.2)
  const spotB = new PointLight('#38bdf8', 24, 12, 1.2)
  spotB.position.set(2.8, -1.6, 2.0)
  const dir = new DirectionalLight('#ffffff', 1.6)
  dir.position.set(0.8, 3.8, 3.2)
  scene.add(spotA, spotB, dir)

  const pivot = new Group()
  scene.add(pivot)

  const chipGeo = makeRoundedRect(0.35, 0.265, 0.036, 0.011, 0.005)
  const chipMat = new MeshPhysicalMaterial({
    color: '#d8bc82',
    metalness: 0.94,
    roughness: 0.2,
    clearcoat: 0.5,
  })
  const grooveMat = new LineBasicMaterial({ color: '#5c4a32' })
  const grooveGeo = new BufferGeometry().setFromPoints(
    [
      [-0.16, 0.06], [-0.07, 0.06], [-0.07, 0.06], [-0.035, 0.02], [-0.035, 0.02], [0.035, 0.02],
      [0.035, 0.02], [0.07, 0.06], [0.07, 0.06], [0.16, 0.06],
      [-0.16, -0.06], [-0.07, -0.06], [-0.07, -0.06], [-0.035, -0.02], [-0.035, -0.02], [0.035, -0.02],
      [0.035, -0.02], [0.07, -0.06], [0.07, -0.06], [0.16, -0.06],
      [0, 0.12], [0, 0.02], [0, -0.02], [0, -0.12],
    ].map(([x, y]) => new Vector3(x, y, 0.01)),
  )

  const loader = new TextureLoader()
  let currentCardGroup: Group | null = null
  let activeBodyGeo: ExtrudeGeometry | null = null
  let activeFaceGeo: PlaneGeometry | null = null
  const activeMaterials: Array<{ dispose(): void }> = []
  const activeTextures: Array<{ dispose(): void }> = []

  let targetYaw = -0.24
  let targetPitch = 0.09
  let yaw = -0.24
  let pitch = 0.09
  let targetZ = 4.3
  let currentZ = 4.3
  let isFlipped = false
  let disposed = false

  function disposeActiveCard() {
    if (currentCardGroup) {
      pivot.remove(currentCardGroup)
      currentCardGroup = null
    }
    activeBodyGeo?.dispose()
    activeBodyGeo = null
    activeFaceGeo?.dispose()
    activeFaceGeo = null
    while (activeMaterials.length) activeMaterials.pop()?.dispose()
    while (activeTextures.length) activeTextures.pop()?.dispose()
  }

  function buildProductMesh(card: IndianCard) {
    disposeActiveCard()
    const visual = getCardVisualProfile(card)
    const isPortrait = visual.orientation === 'portrait' || visual.orientation === 'virtual-portrait'
    const cardW = isPortrait ? 1.59 : 2.52
    const cardH = isPortrait ? 2.52 : 1.59

    const grp = new Group()
    const bodyGeo = makeRoundedRect(cardW, cardH, 0.088, 0.036, 0.011)
    const faceGeo = new PlaneGeometry(cardW, cardH)
    activeBodyGeo = bodyGeo
    activeFaceGeo = faceGeo

    const isMetal = visual.material === 'metal'
    const isMatte = visual.material === 'matte'
    const isTranslucent = visual.material === 'translucent'

    const bodyMat = new MeshPhysicalMaterial({
      color: new Color(visual.dominantColor),
      metalness: isMetal ? 0.88 : isMatte ? 0.25 : isTranslucent ? 0.35 : 0.45,
      roughness: isMetal ? 0.24 : isMatte ? 0.56 : 0.22,
      clearcoat: isMatte ? 0.18 : 0.78,
      clearcoatRoughness: isMatte ? 0.45 : 0.14,
      transparent: isTranslucent,
      opacity: isTranslucent ? 0.9 : 1,
    })
    const rimMat = new MeshPhysicalMaterial({
      color: new Color(visual.accentColor),
      metalness: 0.86,
      roughness: 0.22,
      clearcoat: 0.6,
    })
    activeMaterials.push(bodyMat, rimMat)

    const bodyMesh = new Mesh(bodyGeo, [bodyMat, rimMat])
    grp.add(bodyMesh)

    for (const back of [false, true]) {
      const tex = loader.load(productCardImage(card, back, false), (t) => {
        if (disposed) t.dispose()
      })
      tex.colorSpace = SRGBColorSpace
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
      activeTextures.push(tex)

      const decMat = new MeshBasicMaterial({
        map: tex,
        transparent: true,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
      activeMaterials.push(decMat)

      const decMesh = new Mesh(faceGeo, decMat)
      decMesh.position.z = back ? -0.031 : 0.031
      if (back) decMesh.rotation.y = Math.PI
      grp.add(decMesh)
    }

    if (visual.orientation !== 'virtual-portrait') {
      const chip = new Mesh(chipGeo, chipMat)
      const lines = new LineSegments(grooveGeo, grooveMat)
      // Align chip position matching landscape SVG coordinate (79+71=150 out of 1024) vs portrait (76+71=147 out of 646)
      const chipX = isPortrait ? (147 / 646 - 0.5) * cardW : (150 / 1024 - 0.5) * cardW
      const chipY = isPortrait ? (0.5 - 340 / 1024) * cardH : (0.5 - 292 / 646) * cardH
      chip.position.set(chipX, chipY, 0.032)
      lines.position.copy(chip.position)
      grp.add(chip, lines)
    }

    targetZ = isPortrait ? 4.8 : 4.25
    currentCardGroup = grp
    pivot.add(grp)
  }

  buildProductMesh(initialCard)

  let dragging = false
  let prevX = 0
  let prevY = 0

  const onDown = (e: PointerEvent) => {
    dragging = true
    prevX = e.clientX
    prevY = e.clientY
    renderer.domElement.setPointerCapture?.(e.pointerId)
  }
  const onMove = (e: PointerEvent) => {
    if (!dragging) return
    const dx = e.clientX - prevX
    const dy = e.clientY - prevY
    prevX = e.clientX
    prevY = e.clientY
    targetYaw += dx * 0.011
    targetPitch = MathUtils.clamp(targetPitch + dy * 0.008, -0.75, 0.75)
  }
  const onUp = () => {
    dragging = false
  }

  renderer.domElement.addEventListener('pointerdown', onDown)
  renderer.domElement.addEventListener('pointermove', onMove)
  renderer.domElement.addEventListener('pointerup', onUp)

  const ro = new ResizeObserver(() => {
    const w = Math.max(host.clientWidth, 280)
    const h = Math.max(host.clientHeight, 240)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setSize(w, h)
  })
  ro.observe(host)

  let raf = 0
  let t = 0
  const animate = () => {
    if (disposed) return
    t += 0.016
    const speed = reducedMotion ? 1 : 0.14
    const flipAngle = isFlipped ? Math.PI : 0
    yaw = MathUtils.lerp(yaw, targetYaw + flipAngle, speed)
    pitch = MathUtils.lerp(pitch, targetPitch, speed)
    currentZ = MathUtils.lerp(currentZ, targetZ, speed)

    pivot.rotation.y = yaw + (reducedMotion || dragging ? 0 : Math.sin(t * 0.55) * 0.06)
    pivot.rotation.x = pitch + (reducedMotion || dragging ? 0 : Math.cos(t * 0.45) * 0.025)
    camera.position.z = currentZ

    renderer.render(scene, camera)
    raf = requestAnimationFrame(animate)
  }

  animate()
  onReady(true)

  return {
    setProduct(card: IndianCard) {
      buildProductMesh(card)
    },
    setFlipped(back: boolean) {
      isFlipped = back
    },
    rotate(dirVal: -1 | 1) {
      targetYaw += dirVal * 0.45
    },
    zoom(dirVal: -1 | 1) {
      targetZ = MathUtils.clamp(targetZ - dirVal * 0.45, 2.8, 6.2)
    },
    reset() {
      isFlipped = false
      targetYaw = -0.24
      targetPitch = 0.09
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(raf)
      ro.disconnect()
      renderer.domElement.removeEventListener('pointerdown', onDown)
      renderer.domElement.removeEventListener('pointermove', onMove)
      renderer.domElement.removeEventListener('pointerup', onUp)
      disposeActiveCard()
      chipGeo.dispose()
      grooveGeo.dispose()
      chipMat.dispose()
      grooveMat.dispose()
      envRT.dispose()
      pmrem.dispose()
      renderer.dispose()
    },
  }
}
