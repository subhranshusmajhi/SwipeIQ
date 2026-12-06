import {
  ACESFilmicToneMapping, AmbientLight, BufferGeometry, CanvasTexture, Color, DirectionalLight,
  DoubleSide, ExtrudeGeometry, Group, LineBasicMaterial, LineSegments,
  MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PCFShadowMap, PerspectiveCamera,
  PlaneGeometry, PMREMGenerator, PointLight, RingGeometry, Scene, ShaderMaterial, Shape,
  SpotLight, SRGBColorSpace, TextureLoader, Vector2, Vector3, WebGLRenderer,
} from 'three'
import type { Network } from '../data/types'
import { cardFinishes, cardImage, defaultNetworkFinish, formation, type CardFinishId } from './cardArt'
import { applyFinishToMaterial, createCardFace, createCardRim } from './cardMaterials'

export interface HolographicControls {
  setNetwork(network: Network): void
  setFinish(finish: CardFinishId): void
  setFlipped(back: boolean): void
  setHotspot(index: number): void
  rotate(dir: -1 | 1): void
  zoom(dir: -1 | 1): void
  reset(): void
  dispose(): void
}

const hotspotCoords: ReadonlyArray<[number, number]> = [
  [-0.86, 0.06],
  [-0.51, 0.06],
  [-0.22, -0.26],
  [0.72, -0.45],
  [1.18, 0.72],
]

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
    depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 14, steps: 1,
  }).translate(0, 0, -depth / 2)
}

function makeHoloEnvironment(renderer: WebGLRenderer) {
  const world = new Scene()
  world.background = new Color(0x1f1933)
  const panel = new PlaneGeometry(1, 1)
  const lights = [
    { pos: [-5.4, 2.2, 4.5], size: [8.5, 4.4], color: 0xffb347, power: 5.5 },
    { pos: [5.6, 3.6, 3.6], size: [7.8, 5.2], color: 0x3bf0ff, power: 5.8 },
    { pos: [0.0, 6.2, -2.5], size: [12, 3.2], color: 0xbe8aff, power: 3.9 },
    { pos: [-2.8, -3.5, 4.0], size: [6.5, 2.5], color: 0xff7e5f, power: 3.2 },
    { pos: [2.8, -3.2, 3.5], size: [6.5, 2.5], color: 0x5ae2ff, power: 2.8 },
  ]
  for (const item of lights) {
    const mat = new MeshBasicMaterial({ color: item.color, side: DoubleSide })
    mat.color.multiplyScalar(item.power)
    const mesh = new Mesh(panel, mat)
    mesh.position.fromArray(item.pos)
    mesh.scale.set(item.size[0], item.size[1], 1)
    mesh.lookAt(0, 0, 0)
    world.add(mesh)
  }
  const gen = new PMREMGenerator(renderer)
  const env = gen.fromScene(world, 0.03, 0.1, 100, { size: 128 })
  gen.dispose()
  panel.dispose()
  for (const child of world.children) (child as Mesh<PlaneGeometry, MeshBasicMaterial>).material.dispose()
  return env
}

function makeBrushTexture() {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 256
  const ctx = c.getContext('2d')
  if (ctx) {
    for (let y = 0; y < c.height; y++) {
      const v = Math.round(138 + Math.sin(y * 71.3) * 26 + Math.sin(y * 13.7) * 14)
      ctx.fillStyle = `rgb(${v} ${v} ${v})`
      ctx.fillRect(0, y, c.width, 1)
    }
  }
  return new CanvasTexture(c)
}

export function createHolographicStage(host: HTMLElement, onReady?: (ready: boolean) => void): HolographicControls {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' })
  if (!gl) throw new Error('WebGL 2 unavailable')

  const renderer = new WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true, preserveDrawingBuffer: true })
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.18
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.setClearColor(0x161224, 1)
  canvas.className = 'holo-webgl'
  host.appendChild(canvas)

  const scene = new Scene()
  let env = makeHoloEnvironment(renderer)
  scene.environment = env.texture

  const camera = new PerspectiveCamera(31, 1, 0.1, 40)
  camera.position.set(0.15, 2.35, 3.85)
  camera.lookAt(0, 0.12, 0)

  const floorGeo = new PlaneGeometry(26, 26)
  const floorMat = new ShaderMaterial({
    uniforms: {
      pointer: { value: new Vector2(0, 0) },
      time: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform vec2 pointer;
      uniform float time;
      void main() {
        vec2 p = (vUv - 0.5) * 4.2;
        vec2 warmCenter = vec2(-0.28, -0.22) + pointer * 0.08;
        vec2 coolCenter = vec2(0.32, 0.24) - pointer * 0.08;
        float warmGlow = exp(-3.4 * dot(p - warmCenter, p - warmCenter));
        float coolGlow = exp(-3.1 * dot(p - coolCenter, p - coolCenter));
        float sheen = 0.5 + 0.5 * sin((p.x * 2.2 + p.y * 1.9) + time * 0.35 + pointer.x * 1.4);
        vec3 base = vec3(0.46, 0.38, 0.68);
        vec3 warm = vec3(1.0, 0.72, 0.36);
        vec3 cool = vec3(0.14, 0.88, 1.0);
        vec3 violet = vec3(0.74, 0.48, 0.92);
        vec3 col = mix(base, violet, sheen * 0.5);
        col = mix(col, warm, clamp(warmGlow * 1.28, 0.0, 0.96));
        col = mix(col, cool, clamp(coolGlow * 1.22, 0.0, 0.94));
        float vignette = smoothstep(1.35, 0.35, length(p));
        col *= mix(0.65, 1.08, vignette);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  })
  const studioPlane = new Mesh(floorGeo, floorMat)
  studioPlane.rotation.x = -Math.PI / 2
  studioPlane.position.y = -0.82
  studioPlane.receiveShadow = true
  scene.add(studioPlane)

  const shadowGeo = new PlaneGeometry(4.6, 3.2)
  const shadowCanvas = document.createElement('canvas')
  shadowCanvas.width = shadowCanvas.height = 128
  const sCtx = shadowCanvas.getContext('2d')
  if (sCtx) {
    const grad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 62)
    grad.addColorStop(0, 'rgba(18, 12, 34, 0.48)')
    grad.addColorStop(0.55, 'rgba(18, 12, 34, 0.18)')
    grad.addColorStop(1, 'rgba(18, 12, 34, 0)')
    sCtx.fillStyle = grad
    sCtx.fillRect(0, 0, 128, 128)
  }
  const shadowTex = new CanvasTexture(shadowCanvas)
  const shadowPlane = new Mesh(shadowGeo, new MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }))
  shadowPlane.rotation.x = -Math.PI / 2
  shadowPlane.position.set(0.08, -0.815, 0.06)
  scene.add(shadowPlane)

  const warmSpot = new SpotLight(0xffb454, 48, 16, 0.72, 0.85, 1.2)
  warmSpot.position.set(-2.6, 2.4, 2.2)
  warmSpot.castShadow = true
  warmSpot.shadow.mapSize.set(512, 512)
  const cyanSpot = new PointLight(0x36eeff, 36, 14, 1.3)
  cyanSpot.position.set(2.8, 2.1, -1.1)
  const keyDir = new DirectionalLight(0xfff4e8, 2.1)
  keyDir.position.set(-1.5, 4.5, 3.0)
  scene.add(warmSpot, cyanSpot, keyDir, new AmbientLight(0xb2a4d8, 0.65))

  const brush = makeBrushTexture()
  const cardWidth = 2.52
  const cardHeight = cardWidth * 646 / 1024
  const bodyGeo = rounded(cardWidth, cardHeight, 0.088, 0.036, 0.012)
  const chipGeo = rounded(0.355, 0.27, 0.038, 0.011, 0.006)
  const faceGeo = new PlaneGeometry(cardWidth, cardHeight)
  const chipMat = new MeshPhysicalMaterial({
    color: '#d4b882', metalness: 0.92, roughness: 0.22, clearcoat: 0.45, iridescence: 0.25,
  })
  const grooveMat = new LineBasicMaterial({ color: 0x5c4a32 })
  const grooveGeo = new BufferGeometry().setFromPoints([
    [-.17, .065], [-.07, .065], [-.07, .065], [-.035, .022], [-.035, .022], [.035, .022],
    [.035, .022], [.072, .065], [.072, .065], [.17, .065],
    [-.17, -.065], [-.07, -.065], [-.07, -.065], [-.035, -.022], [-.035, -.022], [.035, -.022],
    [.035, -.022], [.072, -.065], [.072, -.065], [.17, -.065],
    [0, .128], [0, .022], [0, -.022], [0, -.128],
  ].map(([x, y]) => new Vector3(x, y, .012)))

  const pivot = new Group()
  scene.add(pivot)

  const loader = new TextureLoader()
  const cardGroups = new Map<Network, {
    group: Group
    faceMat: MeshPhysicalMaterial
    rimMat: ReturnType<typeof createCardRim>
    frontMat: MeshBasicMaterial
    backMat: MeshBasicMaterial
  }>()
  let loadedCount = 0
  let disposed = false

  for (const net of formation) {
    const group = new Group()
    const faceMat = createCardFace(net, brush)
    faceMat.iridescence = 1.0
    faceMat.iridescenceThicknessRange = [140, 740]
    faceMat.envMapIntensity = 1.65
    const rimMat = createCardRim(net)
    const mesh = new Mesh(bodyGeo, [faceMat, rimMat])
    mesh.castShadow = true
    group.add(mesh)

    const decals: MeshBasicMaterial[] = []
    for (const isBack of [false, true]) {
      const tex = loader.load(cardImage(net, isBack, false), (loaded) => {
        if (disposed) loaded.dispose()
        else {
          loadedCount++
          schedule()
        }
      }, undefined, () => {
        loadedCount++
        schedule()
      })
      tex.colorSpace = SRGBColorSpace
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
      const decMat = new MeshBasicMaterial({
        map: tex, transparent: true, depthWrite: false, toneMapped: false,
        polygonOffset: true, polygonOffsetFactor: -2,
      })
      decals.push(decMat)
      const dec = new Mesh(faceGeo, decMat)
      dec.position.z = isBack ? -0.032 : 0.032
      dec.rotation.y = isBack ? Math.PI : 0
      dec.renderOrder = 1
      group.add(dec)
    }

    const chipGroup = new Group()
    chipGroup.position.set(-0.87, 0.055, 0.034)
    chipGroup.add(new Mesh(chipGeo, chipMat), new LineSegments(grooveGeo, grooveMat))
    group.add(chipGroup)

    group.visible = net === 'RuPay'
    pivot.add(group)
    cardGroups.set(net, { group, faceMat, rimMat, frontMat: decals[0], backMat: decals[1] })
  }

  const reticleGeo = new RingGeometry(0.11, 0.132, 32)
  const reticleMat = new MeshBasicMaterial({ color: 0xffe49c, side: DoubleSide, transparent: true, opacity: 0.9, toneMapped: false })
  const reticle = new Mesh(reticleGeo, reticleMat)
  reticle.position.set(hotspotCoords[0][0], hotspotCoords[0][1], 0.042)
  pivot.add(reticle)

  let activeNet: Network = 'RuPay'
  let activeFinish: CardFinishId = defaultNetworkFinish.RuPay
  let flipped = false
  let hotspotIndex = 0
  let yaw = 0.22
  let pitch = -0.66
  let zoomFactor = 1
  const hostRect = host.getBoundingClientRect()
  let frame = 0
  let lost = false
  let visible = hostRect.bottom > 0 && hostRect.top < window.innerHeight && hostRect.width > 0
  let notified = false
  let drag: { id: number; x: number; y: number } | null = null
  const pointer = new Vector2(0, 0)
  const easedPointer = new Vector2(0, 0)
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

  function schedule() {
    if (!frame && visible && !lost && !disposed && !document.hidden) frame = requestAnimationFrame(render)
  }

  function resize() {
    const w = Math.max(1, host.clientWidth)
    const h = Math.max(1, host.clientHeight)
    camera.aspect = w / h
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
    const ease = reduced ? 1 : 1 - Math.exp(-8 * dt)

    easedPointer.lerp(reduced ? new Vector2(0, 0) : pointer, ease)
    floorMat.uniforms.pointer.value.copy(easedPointer)
    floorMat.uniforms.time.value = reduced ? 0 : time / 1000

    warmSpot.position.x = -2.6 + easedPointer.x * 1.4
    cyanSpot.position.x = 2.8 + easedPointer.x * 1.4
    cyanSpot.position.y = 2.1 + easedPointer.y * 0.9

    const targetYaw = yaw + (flipped ? Math.PI : 0) + (!drag && !reduced ? easedPointer.x * 0.34 : 0)
    const targetPitch = pitch + (!drag && !reduced ? -easedPointer.y * 0.24 : 0)
    const targetRoll = -0.22 + (!drag && !reduced ? easedPointer.x * 0.08 : 0)

    pivot.rotation.y = MathUtils.lerp(pivot.rotation.y, targetYaw, ease)
    pivot.rotation.x = MathUtils.lerp(pivot.rotation.x, targetPitch, ease)
    pivot.rotation.z = MathUtils.lerp(pivot.rotation.z, targetRoll, ease)
    pivot.position.y = MathUtils.lerp(pivot.position.y, 0.22 + (reduced ? 0 : Math.sin(time / 1400) * 0.035), ease)

    const [hx, hy] = hotspotCoords[hotspotIndex] ?? hotspotCoords[0]
    reticle.position.x = MathUtils.lerp(reticle.position.x, hx, ease)
    reticle.position.y = MathUtils.lerp(reticle.position.y, hy, ease)
    reticle.position.z = flipped ? -0.042 : 0.042
    reticle.rotation.y = flipped ? Math.PI : 0
    const pulse = reduced ? 1 : 1 + 0.12 * Math.sin(time / 240)
    reticle.scale.setScalar(pulse)

    const baseDist = camera.aspect < 1.1 ? 4.9 : 3.95
    camera.position.z = MathUtils.lerp(camera.position.z, baseDist / zoomFactor, ease)
    camera.position.y = MathUtils.lerp(camera.position.y, 2.35 / zoomFactor, ease)
    camera.lookAt(0, 0.05, 0)

    renderer.render(scene, camera)
    if (!notified && loadedCount >= 2) {
      notified = true
      onReady?.(true)
    }
    if (!reduced) schedule()
  }

  function onPointerDown(e: PointerEvent) {
    if (drag || (e.pointerType === 'mouse' && e.button !== 0)) return
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
    host.setPointerCapture(e.pointerId)
    host.classList.add('is-dragging')
  }

  function onPointerMove(e: PointerEvent) {
    const rect = host.getBoundingClientRect()
    if (rect.width && rect.height) {
      pointer.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        1 - ((e.clientY - rect.top) / rect.height) * 2,
      ).clampScalar(-1, 1)
    }
    if (drag && drag.id === e.pointerId) {
      yaw += (e.clientX - drag.x) * 0.013
      pitch = MathUtils.clamp(pitch + (e.clientY - drag.y) * 0.011, -1.35, 0.35)
      drag.x = e.clientX
      drag.y = e.clientY
    }
    schedule()
  }

  function onPointerEnd(e: PointerEvent) {
    if (drag?.id !== e.pointerId) return
    drag = null
    host.classList.remove('is-dragging')
  }

  function onPointerLeave() {
    pointer.set(0, 0)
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

  host.addEventListener('pointerdown', onPointerDown)
  host.addEventListener('pointermove', onPointerMove)
  host.addEventListener('pointerup', onPointerEnd)
  host.addEventListener('pointercancel', onPointerEnd)
  host.addEventListener('lostpointercapture', onPointerEnd)
  host.addEventListener('pointerleave', onPointerLeave)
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
    env = makeHoloEnvironment(renderer)
    scene.environment = env.texture
    schedule()
  })

  resize()

  function refreshActiveFinish(net: Network, finishId: CardFinishId) {
    const entry = cardGroups.get(net)
    if (!entry) return
    applyFinishToMaterial(entry.faceMat, finishId)
    entry.rimMat.color.set(cardFinishes[finishId].edge)
    for (const [idx, isBack] of [false, true].entries()) {
      const targetMat = idx === 0 ? entry.frontMat : entry.backMat
      const nextTex = loader.load(cardImage(net, isBack, false, finishId), (loaded) => {
        if (disposed) {
          loaded.dispose()
          return
        }
        targetMat.map?.dispose()
        targetMat.map = loaded
        targetMat.needsUpdate = true
        schedule()
      })
      nextTex.colorSpace = SRGBColorSpace
      nextTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
    }
  }

  return {
    setNetwork(network: Network) {
      if (activeNet === network) return
      activeNet = network
      for (const [net, entry] of cardGroups.entries()) {
        entry.group.visible = net === network
      }
      refreshActiveFinish(network, activeFinish)
      schedule()
    },
    setFinish(finish: CardFinishId) {
      if (activeFinish === finish) return
      activeFinish = finish
      refreshActiveFinish(activeNet, finish)
      schedule()
    },
    setFlipped(back: boolean) {
      flipped = back
      schedule()
    },
    setHotspot(index: number) {
      hotspotIndex = Math.max(0, Math.min(hotspotCoords.length - 1, index))
      schedule()
    },
    rotate(dir: -1 | 1) {
      yaw += dir * Math.PI / 6
      schedule()
    },
    zoom(dir: -1 | 1) {
      zoomFactor = MathUtils.clamp(zoomFactor + dir * 0.15, 0.78, 1.55)
      schedule()
    },
    reset() {
      yaw = 0.22
      pitch = -0.66
      zoomFactor = 1
      flipped = false
      pointer.set(0, 0)
      schedule()
    },
    dispose() {
      if (disposed) return
      disposed = true
      cancelAnimationFrame(frame)
      ro.disconnect()
      io.disconnect()
      host.removeEventListener('pointerdown', onPointerDown)
      host.removeEventListener('pointermove', onPointerMove)
      host.removeEventListener('pointerup', onPointerEnd)
      host.removeEventListener('pointercancel', onPointerEnd)
      host.removeEventListener('lostpointercapture', onPointerEnd)
      host.removeEventListener('pointerleave', onPointerLeave)
      document.removeEventListener('visibilitychange', schedule)
      reduceMotion.removeEventListener('change', schedule)
      host.classList.remove('is-dragging')
      for (const geo of [floorGeo, shadowGeo, bodyGeo, chipGeo, faceGeo, grooveGeo, reticleGeo]) geo.dispose()
      floorMat.dispose()
      shadowTex.dispose()
      brush.dispose()
      chipMat.dispose()
      grooveMat.dispose()
      reticleMat.dispose()
      scene.traverse((obj) => {
        if (!('material' in obj)) return
        const m = obj as Mesh
        for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
          if (mat instanceof MeshBasicMaterial && mat.map && mat.map !== shadowTex) mat.map.dispose()
          mat.dispose()
        }
      })
      env.dispose()
      renderer.dispose()
      canvas.remove()
    },
  }
}
