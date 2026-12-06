import {
  ACESFilmicToneMapping,
  AmbientLight,
  CanvasTexture,
  Color,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene,
  Shape,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
} from 'three'
import { XRAY_LAYERS, type XRayLayerInfo } from '../data/xrayLayers'
import { getSavedQualityTier, resolveQualityProfile } from '../lib/webglQuality'

function createRoundedSlabGeo(w: number, h: number, r: number, depth: number): ExtrudeGeometry {
  const x = w / 2
  const y = h / 2
  const s = new Shape()
  s.moveTo(-x + r, -y)
  s.lineTo(x - r, -y)
  s.quadraticCurveTo(x, -y, x, -y + r)
  s.lineTo(x, y - r)
  s.quadraticCurveTo(x, y, x - r, y)
  s.lineTo(-x + r, y)
  s.quadraticCurveTo(-x, y, -x, y - r)
  s.lineTo(-x, -y + r)
  s.quadraticCurveTo(-x, -y, -x + r, -y)
  const geo = new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 })
  geo.center()
  return geo
}

export interface XRaySceneControls {
  setExplode(amount: number): void
  setSelectedLayer(index: number): void
  setCardTitle(name: string, issuer: string, primaryHex?: string, accentHex?: string, isPortrait?: boolean): void
  resetView(): void
  dispose(): void
}

function makeLayerTexture(
  layer: XRayLayerInfo,
  cardName: string,
  issuerName: string,
  cardPrimaryHex = '#0f172a',
  cardAccentHex = '#38bdf8',
): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 320
  const ctx = canvas.getContext('2d')!

  const grad = ctx.createLinearGradient(0, 0, 512, 320)
  grad.addColorStop(0, layer.index === 0 ? cardPrimaryHex : '#0f172a')
  grad.addColorStop(0.55, '#1e293b')
  grad.addColorStop(1, layer.index === 0 ? cardAccentHex : layer.colorHex)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 512, 320)

  ctx.strokeStyle = layer.index === 0 ? cardAccentHex : 'rgba(255,255,255,0.28)'
  ctx.lineWidth = 4
  ctx.strokeRect(10, 10, 492, 300)

  ctx.fillStyle = '#e2e8f0'
  ctx.font = 'bold 16px Inter, Arial, sans-serif'
  ctx.fillText(`SWIPEIQ CONCEPTUAL X-RAY · LAYER 0${layer.index + 1}`, 28, 44)

  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 30px Georgia, serif'
  ctx.fillText(layer.title, 28, 105)

  ctx.fillStyle = '#cbd5e1'
  ctx.font = '18px Inter, Arial, sans-serif'
  ctx.fillText(layer.tag, 28, 145)

  ctx.fillStyle = 'rgba(255,255,255,0.88)'
  ctx.font = '15px Inter, Arial, sans-serif'
  ctx.fillText(cardName.slice(0, 44), 28, 252)
  ctx.fillStyle = 'rgba(203,213,225,0.9)'
  ctx.font = '13px Inter, Arial, sans-serif'
  ctx.fillText(issuerName.slice(0, 48), 28, 280)

  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  return tex
}

export function createXRayStage(
  host: HTMLElement,
  initialCardName: string,
  initialIssuer: string,
  onReady: (ok: boolean) => void,
  onLayerSelect: (layerIndex: number) => void,
): XRaySceneControls {
  let renderer: WebGLRenderer
  try {
    renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  } catch {
    onReady(false)
    return {
      setExplode() {},
      setSelectedLayer() {},
      setCardTitle() {},
      resetView() {},
      dispose() {},
    }
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const profile = resolveQualityProfile(getSavedQualityTier(), window.innerWidth, reducedMotion)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.maxDpr))
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15
  renderer.setSize(Math.max(host.clientWidth, 300), Math.max(host.clientHeight, 260))
  host.innerHTML = ''
  host.appendChild(renderer.domElement)

  const scene = new Scene()
  scene.background = new Color('#0f172a')

  const camera = new PerspectiveCamera(38, Math.max(host.clientWidth, 300) / Math.max(host.clientHeight, 260), 0.1, 40)
  camera.position.set(2.4, 1.35, 5.1)
  camera.lookAt(0, 0, 0)

  scene.add(new AmbientLight('#e2e8f0', 1.1))
  const key = new DirectionalLight('#ffffff', 2.2)
  key.position.set(4, 5, 5)
  scene.add(key)
  const rim = new DirectionalLight('#38bdf8', 1.4)
  rim.position.set(-4, -2, -3)
  scene.add(rim)

  const stack = new Group()
  scene.add(stack)

  let currentName = initialCardName
  let currentIssuer = initialIssuer
  let targetExplode = 0.72
  let currentExplode = 0.72
  let selectedIdx = 0
  let rotY = -0.35
  let rotX = 0.16
  let targetRotY = -0.35
  let targetRotX = 0.16

  const meshes: Mesh[] = []
  const textures: CanvasTexture[] = []
  const cardGeo = createRoundedSlabGeo(2.7, 1.7, 0.12, 0.032)
  const faceGeo = new PlaneGeometry(2.58, 1.58)

  XRAY_LAYERS.forEach((layer) => {
    const tex = makeLayerTexture(layer, currentName, currentIssuer)
    textures.push(tex)
    const mat = new MeshPhysicalMaterial({
      color: new Color(layer.colorHex).lerp(new Color('#1e293b'), 0.45),
      metalness: 0.35,
      roughness: 0.32,
      clearcoat: 0.7,
      transparent: true,
      opacity: 0.94,
    })
    const slab = new Mesh(cardGeo, mat)
    slab.userData.layerIndex = layer.index

    const faceMat = new MeshPhysicalMaterial({
      map: tex,
      roughness: 0.35,
      metalness: 0.15,
      transparent: true,
      opacity: 0.96,
    })
    const face = new Mesh(faceGeo, faceMat)
    face.position.z = 0.025
    face.userData.layerIndex = layer.index
    slab.add(face)

    stack.add(slab)
    meshes.push(slab)
  })

  const raycaster = new Raycaster()
  const pointer = new Vector2()
  let dragging = false
  let downX = 0
  let downY = 0
  let moved = 0

  const onPointerDown = (e: PointerEvent) => {
    dragging = true
    moved = 0
    downX = e.clientX
    downY = e.clientY
    renderer.domElement.setPointerCapture?.(e.pointerId)
  }

  const onPointerMove = (e: PointerEvent) => {
    if (!dragging) return
    const dx = e.clientX - downX
    const dy = e.clientY - downY
    moved += Math.abs(dx) + Math.abs(dy)
    downX = e.clientX
    downY = e.clientY
    targetRotY = MathUtils.clamp(targetRotY + dx * 0.008, -1.25, 1.25)
    targetRotX = MathUtils.clamp(targetRotX + dy * 0.006, -0.65, 0.65)
  }

  const onPointerUp = (e: PointerEvent) => {
    if (dragging && moved < 8) {
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const hits = raycaster.intersectObjects(meshes, true)
      if (hits.length > 0) {
        const hitIdx = hits[0].object.userData.layerIndex
        if (typeof hitIdx === 'number') {
          selectedIdx = hitIdx
          onLayerSelect(hitIdx)
        }
      }
    }
    dragging = false
  }

  renderer.domElement.addEventListener('pointerdown', onPointerDown)
  renderer.domElement.addEventListener('pointermove', onPointerMove)
  renderer.domElement.addEventListener('pointerup', onPointerUp)

  const ro = new ResizeObserver(() => {
    const w = Math.max(host.clientWidth, 280)
    const h = Math.max(host.clientHeight, 240)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setSize(w, h)
  })
  ro.observe(host)

  let raf = 0
  let disposed = false
  const renderFrame = () => {
    if (disposed) return
    const lerpSpeed = reducedMotion ? 1 : 0.14
    currentExplode = MathUtils.lerp(currentExplode, targetExplode, lerpSpeed)
    rotX = MathUtils.lerp(rotX, targetRotX, lerpSpeed)
    rotY = MathUtils.lerp(rotY, targetRotY, lerpSpeed)

    stack.rotation.set(rotX, rotY, 0)
    const spacing = 0.06 + currentExplode * 0.34
    const centerOffset = ((meshes.length - 1) * spacing) / 2

    meshes.forEach((mesh, i) => {
      const z = (meshes.length - 1 - i) * spacing - centerOffset
      const isSelected = i === selectedIdx
      mesh.position.z = z
      mesh.position.y = MathUtils.lerp(mesh.position.y, isSelected && currentExplode > 0.2 ? 0.16 : 0, lerpSpeed)
      const mat = mesh.material as MeshPhysicalMaterial
      mat.opacity = isSelected ? 1 : currentExplode > 0.2 ? 0.84 : 0.96
    })

    renderer.render(scene, camera)
    raf = requestAnimationFrame(renderFrame)
  }

  renderFrame()
  onReady(true)

  return {
    setExplode(amount: number) {
      targetExplode = MathUtils.clamp(amount, 0, 1)
    },
    setSelectedLayer(index: number) {
      selectedIdx = Math.max(0, Math.min(meshes.length - 1, index))
    },
    setCardTitle(
      name: string,
      issuer: string,
      primaryHex = '#0f172a',
      accentHex = '#38bdf8',
      isPortrait = false,
    ) {
      currentName = name
      currentIssuer = issuer
      stack.scale.set(isPortrait ? 0.78 : 1, isPortrait ? 1.16 : 1, 1)
      XRAY_LAYERS.forEach((layer, idx) => {
        const nextTex = makeLayerTexture(layer, currentName, currentIssuer, primaryHex, accentHex)
        const old = textures[idx]
        textures[idx] = nextTex
        if (idx === 0) {
          ;(meshes[0].material as MeshPhysicalMaterial).color.set(primaryHex)
        }
        const faceMesh = meshes[idx].children[0] as Mesh
        const faceMat = faceMesh.material as MeshPhysicalMaterial
        faceMat.map = nextTex
        faceMat.needsUpdate = true
        old.dispose()
      })
    },
    resetView() {
      targetRotY = -0.35
      targetRotX = 0.16
      targetExplode = 0.72
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(raf)
      ro.disconnect()
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      renderer.domElement.removeEventListener('pointermove', onPointerMove)
      renderer.domElement.removeEventListener('pointerup', onPointerUp)
      cardGeo.dispose()
      faceGeo.dispose()
      textures.forEach((t) => t.dispose())
      meshes.forEach((m) => {
        ;(m.material as MeshPhysicalMaterial).dispose()
        m.children.forEach((ch) => ((ch as Mesh).material as MeshPhysicalMaterial).dispose())
      })
      renderer.dispose()
    },
  }
}
