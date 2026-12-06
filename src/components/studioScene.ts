import {
  ACESFilmicToneMapping, AmbientLight, BufferGeometry, CanvasTexture, Color, DirectionalLight,
  DoubleSide, ExtrudeGeometry, Float32BufferAttribute, FogExp2, Group, LineBasicMaterial, LineSegments,
  MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  OrthographicCamera, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Points, PointsMaterial,
  Raycaster, Scene, ShaderMaterial, Shape, SRGBColorSpace, TextureLoader, Vector2, Vector3, WebGLRenderer,
} from 'three'
import type { Network } from '../data/types'
import { cardDesigns, cardImage, formation } from './cardArt'
import { createArchitecture } from './architectureScene'
import { createCardFace, createCardRim } from './cardMaterials'
import { createRibbon } from './ribbonSculpture'
import { getSavedQualityTier, resolveQualityProfile } from '../lib/webglQuality'

export interface StudioControls {
  configure(network: Network, back: boolean): void
  rotate(direction: -1 | 1): void
  zoom(direction: -1 | 1): void
  reset(): void
  finishIntro(): void
  dispose(): void
}

interface StudioEvents {
  onReady(active: boolean): void
  onSelect(network: Network): void
  onHover(network: Network | null): void
}

const cardWidth = 2.52
const cardHeight = cardWidth * 646 / 1024

const arrivalOffsets = [
  { x: -1.72, y: -0.22, z: 0.48, roll: 0.28, pitch: -0.06, yaw: 0.30 },
  { x: -0.52, y: 0.14, z: 0.16, roll: 0.08, pitch: -0.05, yaw: 0.12 },
  { x: 0.68, y: 0.24, z: -0.06, roll: -0.10, pitch: -0.05, yaw: -0.08 },
  { x: 1.88, y: -0.18, z: -0.28, roll: -0.30, pitch: -0.08, yaw: -0.26 },
] as const

const lightColors = {
  RuPay: '#2dd4bf',
  Visa: '#64a2ff',
  Mastercard: '#f5a578',
  'American Express': '#9ec8ff',
} satisfies Record<Network, string>

function atmosphere() {
  const stage = new Scene()
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.01, 2)
  camera.position.z = 1
  const geometry = new PlaneGeometry(2, 2)
  const material = new ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      lightColor: { value: new Color(lightColors['American Express']) },
      pointer: { value: new Vector2() },
      time: { value: 0 },
    },
    vertexShader: `
      varying vec2 point;
      void main() {
        point = uv;
        gl_Position = vec4(position.xy, 0.999, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 point;
      uniform vec3 lightColor;
      uniform vec2 pointer;
      uniform float time;
      void main() {
        vec2 focus = vec2(0.62 + sin(time * 0.43) * 0.07, 0.55 + cos(time * 0.27) * 0.05) + pointer * 0.08;
        vec2 difference = (point - focus) * vec2(1.2, 1.65);
        float halo = exp(-5.8 * dot(difference, difference));
        float band = clamp(1.0 - abs(point.y - 0.32 - (point.x - 0.5) * 0.1) * 7.5, 0.0, 1.0);
        vec2 warmFocus = (point - vec2(0.88, 0.78) + pointer * 0.06) * vec2(2.1, 1.8);
        float warmHalo = exp(-4.8 * dot(warmFocus, warmFocus));
        float glow = halo * 0.48 + warmHalo * 0.28 + band * band * 0.08;
        vec3 atmosphere = mix(lightColor * 0.65, vec3(0.46, 0.16, 0.28), warmHalo * 0.6);
        gl_FragColor = vec4(atmosphere, glow);
        #include <colorspace_fragment>
      }
    `,
  })
  const backdrop = new Mesh(geometry, material)
  backdrop.frustumCulled = false
  stage.add(backdrop)
  return { stage, camera, geometry, material }
}

function particles(small: boolean) {
  const positions: number[] = []
  for (let index = 0; index < (small ? 20 : 54); index++) {
    positions.push(
      Math.sin(index * 81.77) * 4.6,
      Math.cos(index * 43.11) * 2.1,
      -0.5 - (index % 10) * 0.3,
    )
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  const material = new PointsMaterial({
    color: '#a9ccff', size: small ? 0.022 : 0.028, transparent: true, opacity: 0.42, depthWrite: false,
  })
  return new Points(geometry, material)
}

function rounded(width: number, height: number, radius: number, depth: number, bevel: number) {
  const x = width / 2
  const y = height / 2
  const shape = new Shape()
  shape.moveTo(-x + radius, -y)
  shape.lineTo(x - radius, -y)
  shape.quadraticCurveTo(x, -y, x, -y + radius)
  shape.lineTo(x, y - radius)
  shape.quadraticCurveTo(x, y, x - radius, y)
  shape.lineTo(-x + radius, y)
  shape.quadraticCurveTo(-x, y, -x, y - radius)
  shape.lineTo(-x, -y + radius)
  shape.quadraticCurveTo(-x, -y, -x + radius, -y)
  return new ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 12, steps: 1,
  }).translate(0, 0, -depth / 2)
}

function createBrush() {
  const brush = document.createElement('canvas')
  brush.width = 128
  brush.height = 256
  const context = brush.getContext('2d')
  if (!context) return null
  for (let y = 0; y < brush.height; y++) {
    const shade = Math.round(140 + Math.sin(y * 73.17) * 25 + Math.sin(y * 11.82) * 14)
    context.fillStyle = `rgb(${shade} ${shade} ${shade})`
    context.fillRect(0, y, brush.width, 1)
  }
  return new CanvasTexture(brush)
}

function softShadow() {
  const art = document.createElement('canvas')
  art.width = art.height = 128
  const context = art.getContext('2d')
  if (context) {
    const gradient = context.createRadialGradient(64, 64, 3, 64, 64, 63)
    gradient.addColorStop(0, 'rgba(0,0,0,.74)')
    gradient.addColorStop(0.45, 'rgba(0,0,0,.36)')
    gradient.addColorStop(1, 'rgba(0,0,0,0)')
    context.fillStyle = gradient
    context.fillRect(0, 0, 128, 128)
  }
  return new CanvasTexture(art)
}

function environment(renderer: WebGLRenderer) {
  const world = new Scene()
  const panels = new PlaneGeometry(1, 1)
  for (const entry of [
    { location: [-5, 4.7, 6], size: [9.2, 2.4], color: 0xffe0ae, strength: 4.9 },
    { location: [4.6, 3.2, 2.2], size: [2.2, 9.0], color: 0x56f3ff, strength: 4.3 },
    { location: [0.3, 5.6, -6.0], size: [13.5, 2.6], color: 0x9b7eff, strength: 3.8 },
    { location: [4.5, -1.4, 4.1], size: [6.0, 1.3], color: 0xff8f78, strength: 4.1 },
    { location: [-5.7, -0.5, 1.3], size: [1.5, 7.0], color: 0xf56ee4, strength: 2.9 },
    { location: [0, -5.4, 2], size: [10, 8], color: 0x3b496b, strength: 1.05 },
  ]) {
    const material = new MeshBasicMaterial({ color: entry.color, side: DoubleSide })
    material.color.multiplyScalar(entry.strength)
    const panel = new Mesh(panels, material)
    panel.position.fromArray(entry.location)
    panel.scale.set(entry.size[0], entry.size[1], 1)
    panel.lookAt(0, 0, 0)
    world.add(panel)
  }
  const generator = new PMREMGenerator(renderer)
  const map = generator.fromScene(world, 0.032, 0.1, 100, { size: 128 })
  generator.dispose()
  panels.dispose()
  for (const item of world.children) (item as Mesh<PlaneGeometry, MeshBasicMaterial>).material.dispose()
  return map
}

export function createStudio(host: HTMLElement, events: StudioEvents): StudioControls {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
  if (!gl) throw new Error('WebGL 2 is unavailable')
  const renderer = new WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true, powerPreference: 'low-power' })
  renderer.setClearColor(0x090b15, 1)
  renderer.autoClear = false
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.18
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.domElement.className = 'studio-webgl'
  const scene = new Scene()
  scene.fog = new FogExp2('#0d1323', 0.044)
  const diffuse = new DirectionalLight(0xf3f6ff, 2.55)
  diffuse.position.set(-3.2, 5.2, 7.2)
  diffuse.castShadow = true
  diffuse.shadow.mapSize.set(512, 512)
  diffuse.shadow.camera.left = -5.8
  diffuse.shadow.camera.right = 5.8
  diffuse.shadow.camera.top = 5.8
  diffuse.shadow.camera.bottom = -5.8
  diffuse.shadow.camera.far = 30
  diffuse.shadow.normalBias = 0.035
  diffuse.shadow.radius = 2.2
  const rim = new DirectionalLight(0x7aa4ff, 2.45)
  rim.position.set(6, 2.4, -4.8)
  scene.add(diffuse, rim, new AmbientLight(0xa8bedc, 0.65))
  let reflection = environment(renderer)
  scene.environment = reflection.texture

  const camera = new PerspectiveCamera(36, 1, 0.1, 50)
  const background = atmosphere()
  const architecture = createArchitecture()
  const ribbon = createRibbon({ compact: host.clientWidth < 640, envIntensity: 1.65 })
  ribbon.group.position.set(0.85, 0.92, -3.15)
  ribbon.group.scale.setScalar(1.22)
  ribbon.group.rotation.set(0.18, -0.12, -0.12)
  scene.add(architecture.group, ribbon.group)
  const dust = particles(host.clientWidth < 600)
  scene.add(dust)
  const brush = createBrush()
  const shadowTexture = softShadow()
  const body = rounded(cardWidth, cardHeight, 0.085, 0.036, 0.012)
  const chip = rounded(0.359, 0.272, 0.039, 0.01, 0.005)
  const surface = new PlaneGeometry(cardWidth, cardHeight)
  const shadowShape = new PlaneGeometry(3.18, 1.91)
  const chipMaterial = new MeshPhysicalMaterial({
    color: '#d4b783', metalness: 0.88, roughness: 0.24, clearcoat: 0.42,
  })
  const etching = new LineBasicMaterial({ color: 0x55452f })
  const grooves = new BufferGeometry().setFromPoints([
    [-.176, .067], [-.074, .067], [-.074, .067], [-.037, .023], [-.037, .023], [.037, .023],
    [.037, .023], [.075, .067], [.075, .067], [.176, .067],
    [-.176, -.067], [-.074, -.067], [-.074, -.067], [-.037, -.023], [-.037, -.023], [.037, -.023],
    [.037, -.023], [.075, -.067], [.075, -.067], [.176, -.067],
    [0, .13], [0, .023], [0, -.023], [0, -.13],
  ].map(([x, y]) => new Vector3(x, y, .011)))

  let frame = 0
  let disposed = false
  let contextLost = false
  let visible = true
  let selected: Network = 'RuPay'
  let hovered: Network | null = null
  let back = false
  let yawOffset = 0
  let tiltOffset = 0
  let zoomFactor = 1
  let cameraDistance = 7
  let cameraOffset = 0
  let introStart = 0
  let introFinished = host.dataset.skipIntro === 'true'
  let activePointer: { id: number; x: number; y: number; travel: number; network: Network | null } | null = null
  let lastTime = 0
  let scroll = 0
  let loadedFaces = 0
  let quality = 1
  let sampleStarted = 0
  let sampledFrames = 0
  let warmupFrames = 0
  let slowSamples = 0
  let lowPower = false
  let sizePending = true
  let didRender = false
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const raycaster = new Raycaster()
  const pointer = new Vector2()
  const easedPointer = new Vector2()
  const center = new Vector2()
  const lightColor = new Color()
  const textures = new TextureLoader()
  const cards = formation.map((network, index) => {
    const group = new Group()
    const face = createCardFace(network, brush)
    const rimMaterial = createCardRim(network)
    const cardBody = new Mesh(body, [face, rimMaterial])
    cardBody.userData.network = network
    cardBody.castShadow = true
    group.add(cardBody)

    for (const isBack of [false, true]) {
      const texture = textures.load(cardImage(network, isBack, false), (loaded) => {
        if (disposed) loaded.dispose()
        else {
          loadedFaces++
          schedule()
        }
      })
      texture.colorSpace = SRGBColorSpace
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
      const material = new MeshBasicMaterial({
        map: texture, transparent: true, depthWrite: false, toneMapped: false,
        polygonOffset: true, polygonOffsetFactor: -2,
      })
      const decal = new Mesh(surface, material)
      decal.position.z = isBack ? -0.032 : 0.032
      decal.rotation.y = isBack ? Math.PI : 0
      decal.renderOrder = 1
      group.add(decal)
    }

    const metalChip = new Group()
    metalChip.position.set(-0.872, 0.057, 0.034)
    metalChip.add(new Mesh(chip, chipMaterial), new LineSegments(grooves, etching))
    group.add(metalChip)

    const shadow = new Mesh(shadowShape, new MeshBasicMaterial({
      map: shadowTexture, transparent: true, depthWrite: false, opacity: 0.64,
    }))
    shadow.rotation.x = -Math.PI / 2
    shadow.position.set(0, -1.62, 0)
    const pose = arrivalOffsets[index]
    group.position.set(pose.x, pose.y, pose.z)
    group.rotation.set(pose.pitch, pose.yaw, pose.roll)
    scene.add(shadow, group)
    return { network, group, shadow, face, cardBody, design: cardDesigns[network] }
  })
  const targets = cards.map(({ cardBody }) => cardBody)

  function schedule() {
    if (!frame && visible && !disposed && !contextLost && !document.hidden) frame = requestAnimationFrame(render)
  }

  function render(time: number) {
    frame = 0
    if (!visible || disposed || contextLost) return
    if (sizePending) {
      applySize()
      sizePending = false
    }
    const reduced = reduceMotion.matches || lowPower || !resolveQualityProfile(getSavedQualityTier(), host.clientWidth || 1280, reduceMotion.matches).allowAmbientLoop
    if (!introStart) introStart = time
    if (reduced || time - introStart >= 1800) introFinished = true
    const dt = Math.min(0.045, (time - (lastTime || time - 16)) / 1000)
    lastTime = time
    const smooth = reduced ? 1 : 1 - Math.exp(-9 * dt)
    const featured = hovered ?? selected
    easedPointer.lerp(reduced ? center : pointer, smooth)
    lightColor.set(lightColors[featured])
    background.material.uniforms.lightColor.value.lerp(lightColor, smooth)
    background.material.uniforms.pointer.value.copy(easedPointer)
    background.material.uniforms.time.value = reduced ? 0 : time / 1000
    diffuse.position.x = -3.2 + easedPointer.x * 3.2
    diffuse.position.y = 5.2 + easedPointer.y * 1.6
    rim.color.lerp(lightColor, smooth)
    architecture.update(reduced ? 0 : time / 1000, easedPointer.x, easedPointer.y, rim.color, reduced ? 0 : scroll)
    ribbon.update(reduced ? 0 : time / 1000, easedPointer.x, easedPointer.y, reduced ? 0 : scroll)
    dust.rotation.y = reduced ? 0 : Math.sin(time / 9000) * 0.14
    dust.position.y = reduced ? 0 : Math.sin(time / 3100) * 0.09

    for (const [i, { group, network, shadow, face }] of cards.entries()) {
      const active = network === featured
      const pose = arrivalOffsets[i]
      const spread = reduced ? 0 : scroll * 0.65
      const compact = camera.aspect < 1.45 ? 0.92 : 1
      const x = (pose.x + (i - 1.5) * spread) * compact
      const drift = reduced ? 0 : Math.sin(time / 1800 + i * 1.9) * 0.065
      const progress = introFinished ? 1 : MathUtils.clamp((time - introStart - i * 110) / 1350, 0, 1)
      const rise = 1 - (1 - progress) ** 3
      const inspection = network === selected ? MathUtils.clamp((zoomFactor - 1) / 0.42, 0, 1) : 0

      group.position.x = MathUtils.lerp(group.position.x, x * (0.58 + rise * 0.42), smooth)
      group.position.y = MathUtils.lerp(group.position.y, pose.y + (active ? 0.18 : 0) + drift - (1 - rise) * 0.95 - scroll * 0.12, smooth)
      group.position.z = MathUtils.lerp(group.position.z, pose.z + (active ? 0.46 : 0) - (1 - rise) * 0.72, smooth)
      group.scale.setScalar(MathUtils.lerp(group.scale.x, (active ? 1.09 : 0.98) * (0.79 + rise * 0.21), smooth))

      const selectedYaw = network === selected ? yawOffset + (back ? Math.PI : 0) : 0
      const parallax = active && !activePointer ? easedPointer.x * 0.15 : 0
      group.rotation.y = MathUtils.lerp(group.rotation.y, pose.yaw + selectedYaw + parallax, smooth)
      const selectedTilt = network === selected ? tiltOffset : 0
      group.rotation.x = MathUtils.lerp(group.rotation.x, pose.pitch + selectedTilt - (active ? easedPointer.y * 0.14 : 0), smooth)
      group.rotation.z = MathUtils.lerp(group.rotation.z, MathUtils.lerp(pose.roll, -0.14, inspection) + (1 - rise) * 0.25 + (i - 1.5) * scroll * 0.15, smooth)

      face.envMapIntensity = MathUtils.lerp(face.envMapIntensity, active ? 1.48 : 1.08, smooth)
      shadow.position.x = group.position.x
      shadow.position.z = group.position.z + 0.45
    }

    const focus = cards.find(({ network }) => network === selected)?.group.position.x ?? 0
    const approach = MathUtils.clamp((zoomFactor - 1) / 0.56, 0, 1)
    const cameraX = MathUtils.lerp(cameraOffset, focus, approach)
    camera.position.x = MathUtils.lerp(camera.position.x, cameraX + easedPointer.x * 0.18, smooth)
    camera.position.z = MathUtils.lerp(camera.position.z, (cameraDistance - (reduced ? 0 : scroll * 0.36)) / zoomFactor, smooth)
    camera.lookAt(cameraX, -0.12, 0)
    renderer.clear()
    renderer.render(background.stage, background.camera)
    renderer.clearDepth()
    renderer.render(scene, camera)

    if (!didRender && loadedFaces === cards.length * 2) {
      didRender = true
      events.onReady(true)
    }
    if (!reduced && didRender && warmupFrames++ >= 4) recordFrames(time)
    if (!reduced && visible) schedule()
  }

  function recordFrames(time: number) {
    if (!sampleStarted) sampleStarted = time
    sampledFrames++
    const elapsed = time - sampleStarted
    if (elapsed < 1_500) return

    const fps = Math.round(sampledFrames * 1000 / elapsed)
    canvas.dataset.fps = String(fps)
    if (fps < 43 && quality > 0.7) {
      quality = Math.max(0.7, quality - 0.15)
      resize()
    }
    slowSamples = fps < 17 ? slowSamples + 1 : 0
    if (slowSamples >= 2) {
      lowPower = true
      canvas.dataset.renderMode = 'on-demand'
    }
    sampleStarted = time
    sampledFrames = 0
  }

  function resize() {
    sizePending = true
    schedule()
  }

  function applySize() {
    const width = host.clientWidth
    const height = host.clientHeight
    if (!width || !height) return
    camera.aspect = width / height
    const panoramic = camera.aspect >= 1.42
    const horizontalSpan = panoramic ? 12.2 : 6.45
    cameraOffset = panoramic ? -2.75 : 0
    cameraDistance = Math.max(6.2, horizontalSpan / (2 * Math.tan(MathUtils.degToRad(18)) * camera.aspect))
    if (!didRender) camera.position.set(cameraOffset, 0.96, cameraDistance)
    camera.lookAt(cameraOffset, -0.12, 0)
    camera.updateProjectionMatrix()
    const profile = resolveQualityProfile(getSavedQualityTier(), width, reduceMotion.matches)
    renderer.shadowMap.enabled = profile.shadows
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.maxDpr) * quality)
    renderer.setSize(width, height, false)
  }

  function scrollStudio() {
    const rect = host.getBoundingClientRect()
    visible = rect.bottom > 0 && rect.top < window.innerHeight
    scroll = MathUtils.clamp(-rect.top / Math.max(1, host.clientHeight), 0, 1)
    if (visible) schedule()
    else if (frame) {
      cancelAnimationFrame(frame)
      frame = 0
    }
  }

  function projectPointer(event: PointerEvent) {
    const bounds = host.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return false
    pointer.set(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      1 - ((event.clientY - bounds.top) / bounds.height) * 2,
    ).clampScalar(-1, 1)
    return true
  }

  function pick(event: PointerEvent) {
    if (!projectPointer(event)) return null
    raycaster.setFromCamera(pointer, camera)
    const hit = raycaster.intersectObjects(targets, false)[0]
    return hit ? hit.object.userData.network as Network : null
  }

  function preview(network: Network | null) {
    if (hovered === network) return
    hovered = network
    events.onHover(network)
    schedule()
  }

  function select(network: Network | null) {
    if (!network || network === selected) return
    selected = network
    back = false
    yawOffset = 0
    tiltOffset = 0
    events.onSelect(network)
    schedule()
  }

  function pointerDown(event: PointerEvent) {
    if (activePointer || (event.pointerType === 'mouse' && event.button !== 0)) return
    activePointer = { id: event.pointerId, x: event.clientX, y: event.clientY, travel: 0, network: pick(event) }
    host.setPointerCapture(event.pointerId)
  }

  function pointerMove(event: PointerEvent) {
    if (!activePointer) {
      if (event.pointerType === 'mouse') preview(pick(event))
      return
    }
    if (activePointer.id !== event.pointerId) return
    projectPointer(event)
    const dx = event.clientX - activePointer.x
    const dy = event.clientY - activePointer.y
    activePointer.travel += Math.abs(dx) + Math.abs(dy)
    activePointer.x = event.clientX
    activePointer.y = event.clientY
    if (activePointer.travel < 6) return

    select(activePointer.network)
    preview(null)
    host.classList.add('is-dragging')
    yawOffset += dx * 0.017
    tiltOffset = MathUtils.clamp(tiltOffset + dy * 0.008, -0.8, 0.8)
    schedule()
  }

  function pointerEnd(event: PointerEvent) {
    if (activePointer?.id !== event.pointerId) return
    if (event.type === 'pointerup' && activePointer.travel < 6) select(activePointer.network)
    activePointer = null
    host.classList.remove('is-dragging')
    if (event.pointerType !== 'mouse') pointer.set(0, 0)
  }

  function pointerLeave() {
    pointer.set(0, 0)
    preview(null)
  }

  function loseContext(event: Event) {
    event.preventDefault()
    contextLost = true
    didRender = false
    cancelAnimationFrame(frame)
    frame = 0
    events.onReady(false)
  }

  function restoreContext() {
    contextLost = false
    reflection.dispose()
    reflection = environment(renderer)
    scene.environment = reflection.texture
    renderer.shadowMap.needsUpdate = true
    resize()
  }

  function changeVisibility() {
    if (document.hidden) {
      cancelAnimationFrame(frame)
      frame = 0
    } else {
      sampleStarted = 0
      sampledFrames = 0
      schedule()
    }
  }

  host.appendChild(renderer.domElement)
  host.addEventListener('pointerdown', pointerDown)
  host.addEventListener('pointermove', pointerMove)
  host.addEventListener('pointerleave', pointerLeave)
  host.addEventListener('pointerup', pointerEnd)
  host.addEventListener('pointercancel', pointerEnd)
  host.addEventListener('lostpointercapture', pointerEnd)
  renderer.domElement.addEventListener('webglcontextlost', loseContext)
  renderer.domElement.addEventListener('webglcontextrestored', restoreContext)
  window.addEventListener('scroll', scrollStudio, { passive: true })
  document.addEventListener('visibilitychange', changeVisibility)
  document.addEventListener('swipeiq:quality-change', resize)
  reduceMotion.addEventListener('change', schedule)
  const dimensions = new ResizeObserver(resize)
  dimensions.observe(host)
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) {
      sampleStarted = 0
      sampledFrames = 0
      schedule()
    }
    else if (frame) {
      cancelAnimationFrame(frame)
      frame = 0
    }
  })
  visibility.observe(host)
  resize()

  function dispose() {
    if (disposed) return
    disposed = true
    cancelAnimationFrame(frame)
    dimensions.disconnect()
    visibility.disconnect()
    reduceMotion.removeEventListener('change', schedule)
    document.removeEventListener('visibilitychange', changeVisibility)
    document.removeEventListener('swipeiq:quality-change', resize)
    window.removeEventListener('scroll', scrollStudio)
    host.removeEventListener('pointerdown', pointerDown)
    host.removeEventListener('pointermove', pointerMove)
    host.removeEventListener('pointerleave', pointerLeave)
    host.removeEventListener('pointerup', pointerEnd)
    host.removeEventListener('pointercancel', pointerEnd)
    host.removeEventListener('lostpointercapture', pointerEnd)
    renderer.domElement.removeEventListener('webglcontextlost', loseContext)
    renderer.domElement.removeEventListener('webglcontextrestored', restoreContext)
    renderer.domElement.remove()
    host.classList.remove('is-dragging')
    architecture.dispose()
    ribbon.dispose()
    const geometries = new Set([body, chip, surface, shadowShape, grooves, dust.geometry, background.geometry])
    for (const geometry of geometries) geometry.dispose()
    background.material.dispose()
    scene.traverse((object) => {
      if (!('material' in object)) return
      const model = object as Mesh
      for (const material of Array.isArray(model.material) ? model.material : [model.material]) {
        if (material instanceof MeshBasicMaterial && material.map !== shadowTexture) material.map?.dispose()
        material.dispose()
      }
    })
    brush?.dispose()
    shadowTexture.dispose()
    reflection.dispose()
    diffuse.shadow.dispose()
    renderer.dispose()
  }

  return {
    configure(network, showBack) {
      if (network !== selected || showBack !== back) {
        yawOffset = 0
        tiltOffset = 0
      }
      selected = network
      back = showBack
      preview(null)
      schedule()
    },
    rotate(direction) {
      yawOffset += direction * Math.PI / 6
      schedule()
    },
    zoom(direction) {
      zoomFactor = MathUtils.clamp(zoomFactor + direction * 0.14, 0.8, 1.56)
      schedule()
    },
    reset() {
      yawOffset = 0
      tiltOffset = 0
      zoomFactor = 1
      pointer.set(0, 0)
      back = false
      schedule()
    },
    finishIntro() {
      introFinished = true
      schedule()
    },
    dispose,
  }
}
