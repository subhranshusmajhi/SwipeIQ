import {
  ACESFilmicToneMapping, AmbientLight, BufferGeometry, Color, DataTexture, DirectionalLight,
  DoubleSide, Float32BufferAttribute, Group, LinearFilter, MathUtils, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, PerspectiveCamera, PlaneGeometry, PMREMGenerator, PointLight,
  RGBAFormat, Scene, Vector2, Vector3, WebGLRenderer,
} from 'three'

const upright = new Vector3(0, 1, 0)
const turn = Math.PI * 2

function path(s: number, phase: number, target: Vector3) {
  const a = s * turn
  target.set(
    (s - 0.5) * 6.45 + 0.34 * Math.sin(a * 2.25 + 0.15),
    -0.14 + 0.88 * Math.sin(a * 1.28 + 1.05) + 0.32 * Math.sin(a * 2.4) + phase * 0.24 * Math.sin(a + 0.45),
    0.72 * Math.sin(a * 1.15 - 0.5) + 0.31 * Math.sin(a * 2.05 + 1.1) + phase * 0.22 * Math.cos(a * 1.75),
  )
}

function sheetPositions(lengthSteps: number, widthSteps: number, phase: number, accent: number) {
  const stride = widthSteps + 1
  const faceSize = (lengthSteps + 1) * stride
  const points = new Float32Array(faceSize * 6)
  const center = new Vector3()
  const tangent = new Vector3()
  const previous = new Vector3()
  const width = new Vector3()
  const normal = new Vector3()
  const position = new Vector3()

  for (let row = 0; row <= lengthSteps; row++) {
    const s = row / lengthSteps
    const a = s * turn
    path(s, phase, center)
    path(s - 0.001, phase, previous)
    path(s + 0.001, phase, tangent)
    tangent.sub(previous).normalize()

    const spin = 0.35 + 0.85 * Math.sin(a * 1.12 - 0.45) + 0.24 * Math.sin(a * 1.95)
      + phase * 0.24 * Math.sin(a * 1.1) + accent * 0.22 * Math.sin(a + 1.1)
    width.copy(upright).addScaledVector(tangent, -tangent.y).normalize().applyAxisAngle(tangent, spin)
    normal.crossVectors(tangent, width).normalize()

    const span = 0.64 + 0.62 * Math.pow(Math.sin(s * Math.PI), 0.78) + 0.18 * Math.cos(a * 2 + 0.6)
    for (let column = 0; column <= widthSteps; column++) {
      const q = column / widthSteps * 2 - 1
      const curved = Math.sin((q + 1) * Math.PI) * (0.16 + 0.08 * Math.sin(a * 2.0))
      const crease = Math.exp(-6 * Math.pow(q - 0.32 * Math.sin(a * 1.35), 2))
        * (0.11 + 0.09 * Math.cos(a * 2.3 + phase))
      const curl = q * q * q * (0.18 * Math.sin(a * 1.9 + 0.32) + accent * 0.09)
      position.copy(center)
        .addScaledVector(width, q * span)
        .addScaledVector(normal, curved + crease + curl)
        .addScaledVector(tangent, q * 0.14 * Math.cos(a * 1.85) + q * q * 0.09 * Math.sin(a * 2.5))

      const edgeRim = Math.pow(Math.abs(q), 4) * 0.018
      const thickness = 0.018 + 0.01 * (1 - Math.abs(q)) + edgeRim
      const index = row * stride + column
      position.clone().addScaledVector(normal, thickness).toArray(points, index * 3)
      position.clone().addScaledVector(normal, -2 * thickness).toArray(points, (faceSize + index) * 3)
    }
  }
  return points
}

function sheetGeometry(lengthSteps: number, widthSteps: number) {
  const geometry = new BufferGeometry()
  const stride = widthSteps + 1
  const faceSize = (lengthSteps + 1) * stride
  const indices: number[] = []
  const uv = new Float32Array(faceSize * 4)
  const colors = new Float32Array(faceSize * 6)

  const satinCore = new Color('#36415c')
  const obsidianCore = new Color('#192136')
  const polishedLip = new Color('#d9e5ff')
  const shade = new Color()

  for (let row = 0; row <= lengthSteps; row++) {
    for (let column = 0; column <= widthSteps; column++) {
      const index = row * stride + column
      uv.set([row / lengthSteps, column / widthSteps], index * 2)
      uv.set([row / lengthSteps, column / widthSteps], (faceSize + index) * 2)
      const boundary = Math.min(row, lengthSteps - row, column, widthSteps - column)
      const lipFactor = Math.max(0, 1 - boundary * 0.42)
      shade.copy(satinCore).lerp(polishedLip, lipFactor * 0.85).toArray(colors, index * 3)
      shade.copy(obsidianCore).lerp(polishedLip, lipFactor * 0.72).toArray(colors, (faceSize + index) * 3)
      if (row === lengthSteps || column === widthSteps) continue
      const next = index + stride
      indices.push(index, next, index + 1, index + 1, next, next + 1)
      indices.push(index + faceSize, index + 1 + faceSize, next + faceSize, index + 1 + faceSize, next + 1 + faceSize, next + faceSize)
    }
  }

  function edge(start: number, end: number) {
    indices.push(start, start + faceSize, end, end, start + faceSize, end + faceSize)
  }
  for (let column = 0; column < widthSteps; column++) {
    edge(column + 1, column)
    edge(lengthSteps * stride + column, lengthSteps * stride + column + 1)
  }
  for (let row = 0; row < lengthSteps; row++) {
    edge(row * stride, (row + 1) * stride)
    edge((row + 1) * stride + widthSteps, row * stride + widthSteps)
  }

  geometry.setIndex(indices)
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))

  const targets = [[0, 0], [1, 0], [0, 1]].map(([phase, accent]) => {
    const position = new Float32BufferAttribute(sheetPositions(lengthSteps, widthSteps, phase, accent), 3)
    geometry.setAttribute('position', position)
    geometry.deleteAttribute('normal')
    geometry.computeVertexNormals()
    return { position, normal: geometry.attributes.normal }
  })
  geometry.setAttribute('position', targets[0].position)
  geometry.setAttribute('normal', targets[0].normal)
  geometry.morphAttributes.position = targets.slice(1).map((target) => target.position)
  geometry.morphAttributes.normal = targets.slice(1).map((target) => target.normal)
  geometry.computeBoundingSphere()
  return geometry
}

function oxideThickness() {
  const columns = 128
  const rows = 32
  const pixels = new Uint8Array(columns * rows * 4)
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const s = column / (columns - 1)
      const q = row / (rows - 1)
      const band = 0.5 + 0.24 * Math.cos(s * turn * 2.2 + q * 1.9) + 0.22 * Math.sin(q * turn * 1.4 + s * 6.2)
      const index = (row * columns + column) * 4
      pixels[index] = 255
      pixels[index + 1] = Math.round(MathUtils.clamp(band, 0.05, 0.98) * 255)
      pixels[index + 2] = 255
      pixels[index + 3] = 255
    }
  }
  const texture = new DataTexture(pixels, columns, rows, RGBAFormat)
  texture.minFilter = LinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

export function createRibbon({ compact = false, envIntensity = 1.65 }: { compact?: boolean; envIntensity?: number } = {}) {
  const geometry = sheetGeometry(compact ? 96 : 180, compact ? 22 : 44)
  const thickness = oxideThickness()
  const material = new MeshPhysicalMaterial({
    vertexColors: true,
    metalness: 0.96,
    roughness: 0.13,
    iridescence: 1,
    iridescenceIOR: 1.54,
    iridescenceThicknessRange: [130, 760],
    iridescenceThicknessMap: thickness,
    clearcoat: 0.86,
    clearcoatRoughness: 0.11,
    anisotropy: 0.35,
    envMapIntensity: envIntensity,
  })
  const group = new Group()
  const sculpture = new Mesh(geometry, material)
  sculpture.name = 'Iridescent folded metal ribbon'
  group.name = 'Liquid metal sculpture'
  group.add(sculpture)
  const influences = sculpture.morphTargetInfluences

  return {
    group,
    material,
    update(time: number, pointerX: number, pointerY: number, scroll: number) {
      if (influences) {
        influences[0] = 0.34 + 0.21 * Math.sin(time * 0.82) + pointerY * 0.15
        influences[1] = 0.28 + 0.19 * Math.cos(time * 0.56) + pointerX * 0.16 + scroll * 0.2
      }
      sculpture.rotation.y = pointerX * 0.18 + scroll * 0.14
      sculpture.rotation.x = pointerY * 0.14 + Math.sin(time * 0.41) * 0.05
      sculpture.rotation.z = pointerX * -0.08 + scroll * 0.16
    },
    dispose() {
      geometry.dispose()
      material.dispose()
      thickness.dispose()
    },
  }
}

export type RibbonMood = 'spectrum' | 'emerald' | 'champagne' | 'sapphire'

export interface RibbonStageControls {
  setMood(mood: RibbonMood): void
  dispose(): void
}

const moodConfigs: Record<RibbonMood, { key: number; fill: number; accent: number; thickness: [number, number] }> = {
  spectrum: { key: 0xffe0aa, fill: 0x4ef2ff, accent: 0xc26eff, thickness: [130, 760] },
  emerald: { key: 0x5eead4, fill: 0x38bdf8, accent: 0xfbbf24, thickness: [140, 680] },
  champagne: { key: 0xffd594, fill: 0xff82b2, accent: 0x7ab4ff, thickness: [210, 620] },
  sapphire: { key: 0x82e5ff, fill: 0x6280ff, accent: 0x42ffd3, thickness: [110, 540] },
}

function makeRibbonEnvironment(renderer: WebGLRenderer) {
  const box = new Scene()
  box.background = new Color(0x04060d)
  const plane = new PlaneGeometry(1, 1)
  const strips = [
    { pos: [-5.2, 4.4, 5.2], scale: [10.5, 1.9], color: 0xffdfa8, power: 6.2 },
    { pos: [5.4, 3.2, 3.8], scale: [2.1, 9.8], color: 0x56f3ff, power: 5.5 },
    { pos: [0.4, 5.6, -5.8], scale: [13.5, 2.2], color: 0xae6bff, power: 4.8 },
    { pos: [4.8, -2.1, 4.4], scale: [6.8, 1.4], color: 0xff6ac2, power: 5.1 },
    { pos: [-6.1, -0.8, 2.2], scale: [1.6, 7.6], color: 0x3b86ff, power: 4.4 },
    { pos: [0, -5.5, 1.5], scale: [11, 6], color: 0x1e2845, power: 1.2 },
  ]
  for (const s of strips) {
    const mat = new MeshBasicMaterial({ color: s.color, side: DoubleSide })
    mat.color.multiplyScalar(s.power)
    const m = new Mesh(plane, mat)
    m.position.fromArray(s.pos)
    m.scale.set(s.scale[0], s.scale[1], 1)
    m.lookAt(0, 0, 0)
    box.add(m)
  }
  const gen = new PMREMGenerator(renderer)
  const target = gen.fromScene(box, 0.025, 0.1, 100, { size: 128 })
  gen.dispose()
  plane.dispose()
  for (const child of box.children) (child as Mesh<PlaneGeometry, MeshBasicMaterial>).material.dispose()
  return target
}

export function createRibbonStage(host: HTMLElement, onReady?: (ready: boolean) => void): RibbonStageControls {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
  if (!context) throw new Error('WebGL 2 unavailable')

  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.22
  renderer.setClearColor(0x050711, 0)
  canvas.className = 'ribbon-webgl'
  host.appendChild(canvas)

  const scene = new Scene()
  let env = makeRibbonEnvironment(renderer)
  scene.environment = env.texture

  const camera = new PerspectiveCamera(34, 1, 0.1, 40)
  camera.position.set(0.25, 0.15, 6.2)
  camera.lookAt(0.25, 0, 0)

  const keyLight = new DirectionalLight(0xffe0aa, 3.2)
  keyLight.position.set(-4.5, 4.2, 5.5)
  const fillLight = new DirectionalLight(0x4ef2ff, 2.8)
  fillLight.position.set(5.2, 2.1, 3.2)
  const rimLight = new PointLight(0xc26eff, 26, 18, 1.5)
  rimLight.position.set(-1.5, -2.5, 3.6)
  scene.add(keyLight, fillLight, rimLight, new AmbientLight(0x4b5c8a, 0.55))

  const ribbon = createRibbon({ compact: host.clientWidth < 700, envIntensity: 1.95 })
  ribbon.group.position.set(0.65, 0.05, 0)
  ribbon.group.scale.setScalar(1.22)
  ribbon.group.rotation.set(0.22, -0.18, -0.14)
  scene.add(ribbon.group)

  let mood: RibbonMood = 'spectrum'
  let frame = 0
  let disposed = false
  let lost = false
  let visible = false
  let scrollProgress = 0
  let notified = false
  const pointer = new Vector2(0, 0)
  const eased = new Vector2(0, 0)
  const zero = new Vector2(0, 0)
  const targetKey = new Color(moodConfigs.spectrum.key)
  const targetFill = new Color(moodConfigs.spectrum.fill)
  const targetAccent = new Color(moodConfigs.spectrum.accent)
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

  function schedule() {
    if (!frame && visible && !lost && !disposed && !document.hidden) frame = requestAnimationFrame(render)
  }

  function resize() {
    const w = Math.max(1, host.clientWidth)
    const h = Math.max(1, host.clientHeight)
    camera.aspect = w / h
    camera.position.z = camera.aspect < 1.1 ? 7.6 : 6.1
    camera.position.x = camera.aspect < 1.1 ? 0 : 0.35
    camera.lookAt(camera.aspect < 1.1 ? 0 : 0.35, 0, 0)
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w < 640 ? 1.25 : 1.6))
    renderer.setSize(w, h, false)
    schedule()
  }

  let lastTime = 0
  function render(time: number) {
    frame = 0
    if (lost || disposed || !visible) return
    const reduced = reduceMotion.matches
    const dt = Math.min(0.05, (time - (lastTime || time - 16)) / 1000)
    lastTime = time
    const ease = reduced ? 1 : 1 - Math.exp(-7 * dt)

    eased.lerp(reduced ? zero : pointer, ease)
    keyLight.color.lerp(targetKey, ease)
    fillLight.color.lerp(targetFill, ease)
    rimLight.color.lerp(targetAccent, ease)

    keyLight.position.x = -4.5 + eased.x * 3.2
    keyLight.position.y = 4.2 + eased.y * 2.1
    rimLight.position.x = -1.5 + eased.x * 3.4
    rimLight.position.y = -2.0 + eased.y * 2.2

    ribbon.update(reduced ? 0 : time / 1000, eased.x, eased.y, reduced ? 0 : scrollProgress)
    renderer.render(scene, camera)
    if (!notified) {
      notified = true
      onReady?.(true)
    }
    if (!reduced) schedule()
  }

  function onPointerMove(event: PointerEvent) {
    const rect = host.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((event.clientY - rect.top) / rect.height) * 2,
    ).clampScalar(-1, 1)
    schedule()
  }

  function onPointerLeave() {
    pointer.set(0, 0)
    schedule()
  }

  function onScroll() {
    const rect = host.getBoundingClientRect()
    const total = Math.max(1, window.innerHeight + rect.height)
    scrollProgress = MathUtils.clamp((window.innerHeight - rect.top) / total, 0, 1)
    schedule()
  }

  const ro = new ResizeObserver(resize)
  ro.observe(host)
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) schedule()
    else {
      cancelAnimationFrame(frame)
      frame = 0
    }
  })
  io.observe(host)

  host.addEventListener('pointermove', onPointerMove, { passive: true })
  host.addEventListener('pointerleave', onPointerLeave, { passive: true })
  window.addEventListener('scroll', onScroll, { passive: true })
  document.addEventListener('visibilitychange', schedule)
  reduceMotion.addEventListener('change', schedule)

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    lost = true
    cancelAnimationFrame(frame)
    frame = 0
    onReady?.(false)
  })
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false
    env.dispose()
    env = makeRibbonEnvironment(renderer)
    scene.environment = env.texture
    schedule()
  })

  resize()
  onScroll()

  return {
    setMood(next: RibbonMood) {
      if (mood === next) return
      mood = next
      const cfg = moodConfigs[next]
      targetKey.setHex(cfg.key)
      targetFill.setHex(cfg.fill)
      targetAccent.setHex(cfg.accent)
      ribbon.material.iridescenceThicknessRange = cfg.thickness
      schedule()
    },
    dispose() {
      if (disposed) return
      disposed = true
      cancelAnimationFrame(frame)
      ro.disconnect()
      io.disconnect()
      host.removeEventListener('pointermove', onPointerMove)
      host.removeEventListener('pointerleave', onPointerLeave)
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('visibilitychange', schedule)
      reduceMotion.removeEventListener('change', schedule)
      ribbon.dispose()
      env.dispose()
      renderer.dispose()
      canvas.remove()
    },
  }
}
