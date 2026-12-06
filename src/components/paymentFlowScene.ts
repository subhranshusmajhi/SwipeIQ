import {
  ACESFilmicToneMapping, AdditiveBlending, AmbientLight, BoxGeometry, CanvasTexture, Color,
  CylinderGeometry, DirectionalLight, DoubleSide, EdgesGeometry, Group, IcosahedronGeometry,
  LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  OrthographicCamera, PlaneGeometry, PMREMGenerator, PointLight, QuadraticBezierCurve3,
  Scene, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TorusGeometry, TubeGeometry,
  Vector3, WebGLRenderer,
} from 'three'
import type { BufferGeometry, Material, WebGLRenderTarget } from 'three'
import type { Network } from '../data/types'

const palette = {
  RuPay: 0x2dd4bf,
  Visa: 0x83b9ff,
  Mastercard: 0xff9a62,
  'American Express': 0xcbd9ff,
} satisfies Record<Network, number>

const pitch = 2.12
const count = 5

const xAt = (index: number) => (index - 2) * pitch

function makeHalo() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 96
  const context = canvas.getContext('2d')
  if (context) {
    const light = context.createRadialGradient(48, 48, 0, 48, 48, 48)
    light.addColorStop(0, 'rgba(255,255,255,.95)')
    light.addColorStop(0.27, 'rgba(255,255,255,.32)')
    light.addColorStop(1, 'rgba(255,255,255,0)')
    context.fillStyle = light
    context.fillRect(0, 0, 96, 96)
  }
  return new CanvasTexture(canvas)
}

function makeEnvironment(renderer: WebGLRenderer) {
  const source = new Scene()
  source.background = new Color(0x28354d)
  const panels = [
    { color: 0xc8d9ff, width: 10, height: 3, position: [-4, 5, 2], intensity: 4 },
    { color: 0x6a90ee, width: 2, height: 9, position: [8, 1, -4], intensity: 2.7 },
    { color: 0xf1ad79, width: 8, height: 2, position: [0, 2, -9], intensity: 2 },
  ]
  for (const panel of panels) {
    const material = new MeshBasicMaterial({ color: panel.color, side: DoubleSide })
    material.color.multiplyScalar(panel.intensity)
    const mesh = new Mesh(new PlaneGeometry(panel.width, panel.height), material)
    mesh.position.fromArray(panel.position)
    mesh.lookAt(0, 0, 0)
    source.add(mesh)
  }
  const generator = new PMREMGenerator(renderer)
  const target = generator.fromScene(source, 0.08, 0.1, 28, { size: 64 })
  generator.dispose()
  for (const child of source.children) {
    const mesh = child as Mesh<PlaneGeometry, MeshBasicMaterial>
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
  return target
}

export interface PaymentFlowScene {
  configure(step: number, returning: boolean, network: Network): void
  dispose(): void
}

export function createPaymentFlowScene(host: HTMLElement): PaymentFlowScene {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
  if (!context) throw new Error('WebGL 2 is unavailable')

  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.setClearColor(0x101a31, 0)
  canvas.className = 'payment-flow-canvas'
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.display = 'block'
  canvas.style.width = '100%'
  canvas.style.height = '100%'

  const scene = new Scene()
  let environment: WebGLRenderTarget = makeEnvironment(renderer)
  scene.environment = environment.texture
  scene.environmentIntensity = 1.25
  const camera = new OrthographicCamera(-6, 6, 2, -2, 0.1, 80)
  camera.position.set(0, 5.5, 9)
  camera.lookAt(0, 0.7, 0)
  scene.add(new AmbientLight(0x829cce, 0.5))

  const key = new DirectionalLight(0xe9efff, 2.4)
  key.position.set(-4, 6, 4)
  const fill = new DirectionalLight(0x8fb3ff, 1.6)
  fill.position.set(3, 4, -5)
  const signalLight = new PointLight(0x83b9ff, 4.5, 3.8, 2)
  scene.add(key, fill, signalLight)

  const materials = new Set<Material>()
  const geometries = new Set<BufferGeometry>()
  function solid(geometry: BufferGeometry, material: Material) {
    geometries.add(geometry)
    materials.add(material)
    return new Mesh(geometry, material)
  }
  function metal(color: number, metalness: number, roughness: number) {
    return new MeshPhysicalMaterial({ color, metalness, roughness, clearcoat: 0.17 })
  }
  const tone = new Color(palette.RuPay)
  const targetTone = tone.clone()
  const pedestal = metal(0x2b3c5d, 0.9, 0.24)
  const edge = metal(0x9aabc4, 0.92, 0.28)
  const dark = metal(0x253350, 0.72, 0.27)
  const bright = metal(0xc0cfdf, 0.8, 0.25)
  const lineMaterial = new LineBasicMaterial({ color: tone, transparent: true, opacity: 0.58 })
  materials.add(lineMaterial)
  const halos = makeHalo()
  const rings: Mesh<CylinderGeometry, MeshBasicMaterial>[] = []
  const figures: Group[] = []

  function sculpture(index: number) {
    const figure = new Group()
    if (index === 0) {
      const card = solid(new BoxGeometry(0.84, 0.53, 0.065, 1, 1, 1), bright)
      card.rotation.set(-0.15, -0.24, -0.18)
      const chip = solid(new BoxGeometry(0.23, 0.15, 0.022), metal(0xc59862, 0.8, 0.24))
      chip.position.set(-0.2, 0.025, 0.04)
      card.add(chip)
      figure.add(card)
    } else if (index === 1) {
      const terminal = solid(new BoxGeometry(0.53, 0.67, 0.26), dark)
      terminal.rotation.x = -0.24
      const screen = solid(new BoxGeometry(0.36, 0.24, 0.01), bright)
      screen.position.set(0, 0.14, 0.134)
      terminal.add(screen)
      for (const row of [0, 1]) {
        for (const column of [-1, 0, 1]) {
          const button = solid(new BoxGeometry(0.074, 0.065, 0.017), edge)
          button.position.set(column * 0.11, -0.06 - row * 0.1, 0.142)
          terminal.add(button)
        }
      }
      figure.add(terminal)
    } else if (index === 2) {
      for (let layer = 0; layer < 3; layer++) {
        const token = solid(new CylinderGeometry(0.34, 0.38, 0.14, 16), layer === 2 ? bright : dark)
        token.position.y = (layer - 1) * 0.21
        figure.add(token)
      }
      const crown = solid(new TorusGeometry(0.25, 0.029, 4, 28), edge)
      crown.rotation.x = Math.PI / 2
      crown.position.y = 0.29
      figure.add(crown)
    } else if (index === 3) {
      const globe = solid(new IcosahedronGeometry(0.35, 1), dark)
      const wire = new EdgesGeometry(globe.geometry, 1)
      geometries.add(wire)
      figure.add(globe, new LineSegments(wire, lineMaterial))
      const orbit = solid(new TorusGeometry(0.47, 0.021, 6, 36), edge)
      orbit.rotation.set(1.17, 0.36, -0.45)
      figure.add(orbit)
    } else {
      const roof = solid(new CylinderGeometry(0, 0.52, 0.27, 4), bright)
      roof.rotation.y = Math.PI / 4
      roof.position.y = 0.3
      const foundation = solid(new BoxGeometry(0.87, 0.09, 0.44), dark)
      foundation.position.y = -0.3
      figure.add(roof, foundation)
      for (const column of [-1, 0, 1]) {
        const pillar = solid(new BoxGeometry(0.11, 0.43, 0.23), bright)
        pillar.position.set(column * 0.23, -0.03, 0)
        figure.add(pillar)
      }
    }
    return figure
  }

  for (let index = 0; index < count; index++) {
    const stand = solid(new CylinderGeometry(0.73, 0.83, 0.22, 8), pedestal)
    const bevel = solid(new CylinderGeometry(0.70, 0.74, 0.055, 8), edge)
    stand.position.set(xAt(index), 0, 0)
    bevel.position.set(xAt(index), 0.13, 0)
    const ringGeometry = new CylinderGeometry(0.746, 0.749, 0.018, 8, 1, true)
    const ringMaterial = new MeshBasicMaterial({ color: tone, toneMapped: false, transparent: true, opacity: 0.25 })
    const ring = new Mesh(ringGeometry, ringMaterial)
    materials.add(ringMaterial)
    geometries.add(ringGeometry)
    ring.position.set(xAt(index), 0.11, 0)
    const shadow = new Sprite(new SpriteMaterial({ map: halos, color: 0x040711, opacity: 0.32, transparent: true, depthWrite: false }))
    materials.add(shadow.material)
    shadow.scale.set(1.75, 0.75, 1)
    shadow.position.set(xAt(index), -0.16, -0.045)
    const figure = sculpture(index)
    figure.position.set(xAt(index), 0.69, 0)
    figures.push(figure)
    rings.push(ring)
    scene.add(shadow, stand, bevel, ring, figure)
  }

  const rail = metal(0x526e9a, 0.72, 0.25)
  const railInset = new MeshBasicMaterial({ color: tone, transparent: true, opacity: 0.42, toneMapped: false })
  for (let index = 0; index < count - 1; index++) {
    const start = xAt(index) + 0.64
    const end = xAt(index + 1) - 0.64
    const path = new QuadraticBezierCurve3(
      new Vector3(start, 0.13, 0),
      new Vector3((start + end) * 0.5, -0.09, 0),
      new Vector3(end, 0.13, 0),
    )
    scene.add(solid(new TubeGeometry(path, 12, 0.059, 5), rail))
    const inset = solid(new TubeGeometry(path, 12, 0.012, 4), railInset)
    inset.position.set(0, 0.06, 0.018)
    scene.add(inset)
  }

  const coreMaterial = new MeshBasicMaterial({ color: 0xf1f8ff, toneMapped: false })
  const core = solid(new SphereGeometry(0.048, 10, 8), coreMaterial)
  const signal = new Sprite(new SpriteMaterial({
    map: halos, color: tone, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false,
  }))
  materials.add(signal.material)
  signal.scale.setScalar(0.7)
  scene.add(core, signal)

  let frame = 0
  let fromX = xAt(0)
  let targetX = fromX
  let drawX = fromX
  let active = 0
  let returnPath = false
  let started = 0
  let visible = false
  let lost = false
  let disposed = false
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  host.append(canvas)

  function schedule() {
    if (!frame && visible && !lost && !disposed) frame = requestAnimationFrame(render)
  }
  function render(time: number) {
    frame = 0
    if (!visible || lost || disposed) return
    const progress = reduced.matches || !started ? 1 : Math.min((time - started) / 540, 1)
    const smooth = progress * progress * (3 - 2 * progress)
    drawX = fromX + (targetX - fromX) * smooth
    const leap = Math.sin(progress * Math.PI) * 0.38
    const z = returnPath ? 0.23 : -0.15
    core.position.set(drawX, 0.2 + leap, z)
    signal.position.copy(core.position)
    signalLight.position.set(drawX, 0.93, z + 0.5)
    tone.lerp(targetTone, progress >= 1 ? 1 : 0.22)
    railInset.color.copy(tone)
    signal.material.color.copy(tone)
    signalLight.color.copy(tone)
    lineMaterial.color.copy(tone)
    for (let index = 0; index < count; index++) {
      rings[index].material.color.copy(tone)
      rings[index].material.opacity = index === active ? 0.95 : 0.24
      const figure = figures[index]
      figure.position.y = (index === active ? 0.84 : 0.69) + (index === active ? leap * 0.14 : 0)
      figure.rotation.y = index === active ? (returnPath ? -0.12 : 0.12) : 0
    }
    renderer.render(scene, camera)
    host.dataset.flowRenderer = 'webgl'
    if (progress < 1) schedule()
  }

  function resize() {
    const width = Math.max(1, host.clientWidth)
    const height = Math.max(1, host.clientHeight)
    const ratio = width / height
    const halfWidth = Math.max(5.42, ratio * 1.65)
    const halfHeight = halfWidth / ratio
    camera.left = -halfWidth
    camera.right = halfWidth
    camera.top = halfHeight
    camera.bottom = -halfHeight
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 560 ? 1.15 : 1.4))
    renderer.setSize(width, height, false)
    schedule()
  }

  const sizing = new ResizeObserver(resize)
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) schedule()
    else {
      cancelAnimationFrame(frame)
      frame = 0
    }
  })
  sizing.observe(host)
  intersection.observe(host)
  resize()

  function onContextLost(event: Event) {
    event.preventDefault()
    lost = true
    cancelAnimationFrame(frame)
    frame = 0
    host.dataset.flowRenderer = 'static'
  }

  function onContextRestored() {
    lost = false
    environment.dispose()
    environment = makeEnvironment(renderer)
    scene.environment = environment.texture
    schedule()
  }
  canvas.addEventListener('webglcontextlost', onContextLost)
  canvas.addEventListener('webglcontextrestored', onContextRestored)
  reduced.addEventListener('change', schedule)

  return {
    configure(step, returning, network) {
      active = Math.max(0, Math.min(count - 1, step))
      returnPath = returning
      fromX = drawX
      targetX = xAt(active)
      targetTone.setHex(palette[network])
      started = performance.now()
      schedule()
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      sizing.disconnect()
      intersection.disconnect()
      reduced.removeEventListener('change', schedule)
      canvas.removeEventListener('webglcontextlost', onContextLost)
      canvas.removeEventListener('webglcontextrestored', onContextRestored)
      for (const geometry of geometries) geometry.dispose()
      for (const material of materials) material.dispose()
      halos.dispose()
      environment.dispose()
      renderer.dispose()
      canvas.remove()
      delete host.dataset.flowRenderer
    },
  }
}
