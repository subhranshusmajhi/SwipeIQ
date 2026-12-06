import {
  AdditiveBlending, BackSide, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group,
  LineBasicMaterial, LineSegments, MathUtils, Mesh, MeshBasicMaterial, PerspectiveCamera,
  PlaneGeometry, Points, RingGeometry, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace,
  TextureLoader, TorusGeometry, Vector3, WebGLRenderer,
} from 'three'
import type { Network } from '../data/types'

export type GlobeEndpoint =
  | 'Mumbai' | 'Bengaluru' | 'Delhi NCR' | 'GIFT City'
  | 'Singapore' | 'Dubai' | 'London' | 'New York' | 'Tokyo' | 'Sydney'
  | 'São Paulo' | 'Toronto' | 'Cape Town' | 'San Francisco'

export type GlobeMode = 'corridors' | 'telemetry' | 'hubs'

export interface GlobeControls {
  setAppearance(network: Network, zoom: number, mode?: GlobeMode): void
  rotate(direction: -1 | 1): void
  focus(endpoint: GlobeEndpoint): void
  dispose(): void
}

type Coordinates = readonly [longitude: number, latitude: number]
type Route = readonly [GlobeEndpoint, GlobeEndpoint]

const coordinates: Record<GlobeEndpoint, Coordinates> = {
  Mumbai: [72.88, 19.08],
  Bengaluru: [77.59, 12.97],
  'Delhi NCR': [77.21, 28.61],
  'GIFT City': [72.68, 23.16],
  London: [-0.13, 51.5],
  'New York': [-74, 40.7],
  Singapore: [103.85, 1.35],
  Sydney: [151.2, -33.87],
  Tokyo: [139.69, 35.68],
  Dubai: [55.27, 25.2],
  'São Paulo': [-46.63, -23.55],
  Toronto: [-79.38, 43.65],
  'Cape Town': [18.42, -33.92],
  'San Francisco': [-122.42, 37.77],
}

const scenarios: Record<Network, { routes: readonly Route[]; arc: string; rim: string; hub: string; yaw: number; tilt: number }> = {
  RuPay: {
    routes: [
      ['Mumbai', 'Bengaluru'], ['Mumbai', 'Delhi NCR'], ['Mumbai', 'GIFT City'],
      ['Bengaluru', 'Delhi NCR'], ['Mumbai', 'Dubai'], ['Bengaluru', 'Singapore'],
      ['Mumbai', 'Singapore'], ['Delhi NCR', 'Dubai'],
    ],
    arc: '#2dd4bf', rim: '#0ea5e9', hub: '#fbbf24', yaw: -1.28, tilt: 0.34,
  },
  Visa: {
    routes: [
      ['Mumbai', 'London'], ['Mumbai', 'Singapore'], ['Bengaluru', 'San Francisco'],
      ['New York', 'London'], ['London', 'Dubai'], ['Dubai', 'Singapore'],
      ['Singapore', 'Tokyo'], ['Singapore', 'Sydney'],
    ],
    arc: '#34e8ff', rim: '#278fff', hub: '#ff9c47', yaw: -1.15, tilt: 0.36,
  },
  Mastercard: {
    routes: [
      ['Mumbai', 'Dubai'], ['Delhi NCR', 'London'], ['Toronto', 'London'],
      ['London', 'São Paulo'], ['London', 'Cape Town'], ['Dubai', 'Cape Town'],
      ['Mumbai', 'Singapore'], ['New York', 'Toronto'],
    ],
    arc: '#ff8a5c', rim: '#d9586a', hub: '#ffd58f', yaw: -0.75, tilt: 0.34,
  },
  'American Express': {
    routes: [
      ['Mumbai', 'New York'], ['Delhi NCR', 'Tokyo'], ['San Francisco', 'Tokyo'],
      ['Tokyo', 'Singapore'], ['Singapore', 'Sydney'], ['Dubai', 'Tokyo'],
      ['Singapore', 'Dubai'], ['New York', 'London'],
    ],
    arc: '#93e5ff', rim: '#7b8cff', hub: '#ffb066', yaw: -1.56, tilt: 0.31,
  },
}

function world([longitude, latitude]: Coordinates, radius = 1) {
  const phi = MathUtils.degToRad(latitude)
  const theta = MathUtils.degToRad(longitude)
  return new Vector3(Math.cos(phi) * Math.sin(theta), Math.sin(phi), Math.cos(phi) * Math.cos(theta)).multiplyScalar(radius)
}

function makeGrid() {
  const points: Vector3[] = []
  const append = (line: Vector3[]) => {
    for (let i = 1; i < line.length; i++) points.push(line[i - 1], line[i])
  }
  for (let latitude = -75; latitude <= 75; latitude += 15) {
    append(Array.from({ length: 91 }, (_, i) => world([i * 4 - 180, latitude], 1.0025)))
  }
  for (let longitude = -180; longitude < 180; longitude += 15) {
    append(Array.from({ length: 46 }, (_, i) => world([longitude, i * 4 - 90], 1.0025)))
  }
  return new BufferGeometry().setFromPoints(points)
}

function pathPoint(a: Vector3, b: Vector3, angle: number, t: number) {
  const gain = Math.min(0.28, 0.085 + angle * 0.115)
  return a.clone().multiplyScalar(Math.sin((1 - t) * angle))
    .addScaledVector(b, Math.sin(t * angle)).normalize().multiplyScalar(1.01 + Math.sin(t * Math.PI) * gain)
}

function routeGeometry(routes: readonly Route[], count: number) {
  const positions: number[] = []
  const phases: number[] = []
  const offsets: number[] = []
  for (const [index, [start, end]] of routes.entries()) {
    const a = world(coordinates[start])
    const b = world(coordinates[end])
    const angle = a.angleTo(b)
    for (let i = 0; i < count; i++) {
      const from = i / count
      const to = (i + 1) / count
      positions.push(...pathPoint(a, b, angle, from).toArray(), ...pathPoint(a, b, angle, to).toArray())
      phases.push(from, to)
      offsets.push((index * 0.237) % 1, (index * 0.237) % 1)
    }
  }
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('phase', new Float32BufferAttribute(phases, 1))
    .setAttribute('offset', new Float32BufferAttribute(offsets, 1))
}

const cameraDirection = new Vector3()
function newHubLayer(host: HTMLElement) {
  const layer = document.createElement('div')
  layer.className = 'connectivity-hub-labels'
  layer.setAttribute('aria-hidden', 'true')
  const items = Object.entries(coordinates).map(([name, position]) => {
    const label = document.createElement('span')
    label.textContent = name
    layer.appendChild(label)
    return { name: name as GlobeEndpoint, label, vector: world(position, 1.028) }
  })
  host.appendChild(layer)
  return { layer, items }
}

export function createGlobe(host: HTMLElement, onAvailability: (ready: boolean) => void): GlobeControls | null {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
  if (!context) return null
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.setClearColor(0x000000, 0)
  canvas.className = 'connectivity-webgl'
  host.appendChild(canvas)

  const scene = new Scene()
  const globe = new Group()
  const controlsLayer = newHubLayer(host)
  const start = scenarios.RuPay
  globe.rotation.set(start.tilt, start.yaw, -0.14)
  scene.add(globe)

  const camera = new PerspectiveCamera(35, 1, 0.06, 18)
  const media = window.matchMedia('(max-width: 767px)')
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const smaller = media.matches
  const surface = new SphereGeometry(1, smaller ? 64 : 112, smaller ? 42 : 68)
  surface.rotateY(-Math.PI / 2)

  const findColors = {
    tint: new Color(start.rim),
    arc: new Color(start.arc),
    hub: new Color(start.hub),
  }

  const hostRect = host.getBoundingClientRect()
  let disposed = false
  let visible = hostRect.bottom > 0 && hostRect.top < window.innerHeight && hostRect.width > 0
  let lost = false
  let notified = false
  let frame = 0
  let previous = 0
  let seconds = 0
  let dwell = 0
  let active: Network = 'RuPay'
  let mode: GlobeMode = 'corridors'
  let focused: GlobeEndpoint | null = null
  let activeHubs = new Set<GlobeEndpoint>(start.routes.flat())
  let sceneResolution = 1
  let frameWindow = 0
  let frameCount = 0
  let home = 3.45
  let width = 1
  let height = 1
  const desired = { yaw: start.yaw, tilt: start.tilt, zoom: 1, y: -0.22 }
  let pointer: { id: number; x: number; y: number } | null = null
  let textureReady = true

  const texture = new TextureLoader().load(import.meta.env.BASE_URL + 'images/triptych-earth-night.webp',
    (map) => {
      if (disposed) { map.dispose(); return }
      textureReady = true
      schedule()
    },
    undefined,
    () => {
      // Keep rendering procedural ocean, arcs, and hubs even if night map fails
      textureReady = true
      schedule()
    },
  )
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4)

  const earth = new ShaderMaterial({
    uniforms: {
      night: { value: texture },
      tint: { value: findColors.tint },
      arcColor: { value: findColors.arc },
      hubColor: { value: findColors.hub },
      time: { value: 0 },
    },
    vertexShader: `
      varying vec3 viewNormal;
      varying vec3 viewPosition;
      varying vec2 mapUV;
      void main() {
        mapUV = uv;
        vec4 point = modelViewMatrix * vec4(position, 1.0);
        viewPosition = -point.xyz;
        viewNormal = normalMatrix * normal;
        gl_Position = projectionMatrix * point;
      }`,
    fragmentShader: `
      uniform sampler2D night;
      uniform vec3 tint;
      uniform vec3 arcColor;
      uniform vec3 hubColor;
      uniform float time;
      varying vec3 viewNormal;
      varying vec3 viewPosition;
      varying vec2 mapUV;
      void main() {
        vec3 unitNormal = normalize(viewNormal);
        vec3 viewDir = normalize(viewPosition);
        float facing = max(dot(unitNormal, viewDir), 0.0);
        vec3 map = texture2D(night, mapUV).rgb;
        float lum = dot(map, vec3(0.299, 0.587, 0.114));

        vec3 oceanBase = mix(vec3(0.03, 0.08, 0.18), tint * 0.28, 0.45);
        float directional = 0.68 + 0.36 * max(dot(unitNormal, normalize(vec3(-0.55, 0.72, 1.0))), 0.0);
        vec3 cities = mix(map * 1.45, hubColor * 1.65, smoothstep(0.22, 0.75, lum));
        vec3 surfaceCol = oceanBase * directional + cities * (1.2 + 0.18 * sin(time * 1.8 + mapUV.x * 24.0));

        float limb = pow(1.0 - facing, 4.2);
        float scatter = pow(1.0 - facing, 1.65);
        vec3 atmosphere = mix(tint, arcColor, 0.42) * (0.58 * limb + 0.09 * scatter);
        gl_FragColor = vec4(surfaceCol + atmosphere, 1.0);
        #include <colorspace_fragment>
      }`,
  })
  globe.add(new Mesh(surface, earth))

  const halo = new ShaderMaterial({
    side: BackSide,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { tint: { value: findColors.tint }, arc: { value: findColors.arc } },
    vertexShader: `
      varying vec3 n; varying vec3 v;
      void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalMatrix * normal; v = -p.xyz; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `
      varying vec3 n; varying vec3 v; uniform vec3 tint; uniform vec3 arc;
      void main() {
        float edge = 1.0 - clamp(abs(dot(normalize(n), normalize(v))), 0.0, 1.0);
        vec3 col = mix(tint, arc, 0.35);
        gl_FragColor = vec4(col, 0.68 * pow(edge, 3.9));
        #include <colorspace_fragment>
      }`,
  })
  const haze = new Mesh(surface, halo)
  haze.scale.setScalar(1.065)
  haze.renderOrder = 1
  globe.add(haze)

  const grid = new LineBasicMaterial({ color: findColors.arc, transparent: true, blending: AdditiveBlending, opacity: 0.24, depthWrite: false })
  const gridLines = new LineSegments(makeGrid(), grid)
  gridLines.renderOrder = 2
  globe.add(gridLines)

  const orbitGroup = new Group()
  const orbitRing1Geo = new TorusGeometry(1.24, 0.0032, 6, 96)
  const orbitRing2Geo = new TorusGeometry(1.34, 0.0024, 6, 96)
  const orbitMat1 = new MeshBasicMaterial({ color: findColors.arc, transparent: true, opacity: 0.34, blending: AdditiveBlending, depthWrite: false })
  const orbitMat2 = new MeshBasicMaterial({ color: findColors.hub, transparent: true, opacity: 0.26, blending: AdditiveBlending, depthWrite: false })
  const orbit1 = new Mesh(orbitRing1Geo, orbitMat1)
  orbit1.rotation.set(1.12, 0.34, 0.22)
  const orbit2 = new Mesh(orbitRing2Geo, orbitMat2)
  orbit2.rotation.set(-0.92, -0.45, 0.4)
  orbitGroup.add(orbit1, orbit2)
  globe.add(orbitGroup)

  const fiberMaterial = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { time: { value: 0 }, tint: { value: findColors.arc }, pulseColor: { value: findColors.hub } },
    vertexShader: `
      attribute float phase; attribute float offset;
      varying float pathPhase; varying float routeOffset;
      void main() { pathPhase = phase; routeOffset = offset; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 tint; uniform vec3 pulseColor; uniform float time;
      varying float pathPhase; varying float routeOffset;
      void main() {
        float run = fract(time * 0.38 + routeOffset);
        float distance = abs(pathPhase - run);
        float pulse = pow(1.0 - min(distance, 1.0 - distance), 24.0);
        vec3 light = mix(tint, mix(pulseColor, vec3(1.0, 0.96, 0.88), 0.45), pulse);
        gl_FragColor = vec4(light, 0.58 + 0.42 * pulse);
        #include <colorspace_fragment>
      }`,
  })
  const links = new LineSegments(routeGeometry(start.routes, smaller ? 44 : 72), fiberMaterial)
  links.renderOrder = 3
  globe.add(links)

  const hubPosition = (routes: readonly Route[]) => new BufferGeometry().setFromPoints(
    [...new Set(routes.flat())].map((name) => world(coordinates[name], 1.015)),
  )
  const signalMaterial = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { tint: { value: findColors.hub }, radius: { value: 22 } },
    vertexShader: `
      uniform float radius;
      void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = radius; }`,
    fragmentShader: `
      uniform vec3 tint;
      void main() {
        float r = length(gl_PointCoord - vec2(0.5)) * 2.0;
        float core = 1.0 - smoothstep(0.04, 0.25, r);
        float ring = smoothstep(0.45, 0.54, r) * (1.0 - smoothstep(0.62, 0.72, r));
        float glow = exp(-6.2 * r) * (1.0 - smoothstep(0.76, 1.0, r));
        gl_FragColor = vec4(mix(tint, vec3(1.0, 0.94, 0.78), core), min(1.0, core + ring * 0.45 + 0.92 * glow));
        #include <colorspace_fragment>
      }`,
  })
  const signals = new Points(hubPosition(start.routes), signalMaterial)
  signals.renderOrder = 4
  globe.add(signals)

  const beaconGroup = new Group()
  const beaconRingGeo = new RingGeometry(0.02, 0.036, 24)
  const beaconRingMat = new MeshBasicMaterial({
    color: findColors.hub, side: DoubleSide, transparent: true, opacity: 0.72, blending: AdditiveBlending, depthWrite: false,
  })
  function rebuildBeacons(routes: readonly Route[]) {
    beaconGroup.clear()
    for (const city of [...new Set(routes.flat())]) {
      const pos = world(coordinates[city], 1.012)
      const ring = new Mesh(beaconRingGeo, beaconRingMat)
      ring.position.copy(pos)
      ring.lookAt(pos.clone().multiplyScalar(2))
      beaconGroup.add(ring)
    }
  }
  rebuildBeacons(start.routes)
  globe.add(beaconGroup)

  const horizonGeo = new PlaneGeometry(8.5, 4.5, 24, 14)
  const horizonMat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { arc: { value: findColors.arc }, hub: { value: findColors.hub }, time: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: `
      uniform vec3 arc;
      uniform vec3 hub;
      uniform float time;
      varying vec2 vUv;
      void main() {
        vec2 grid = abs(fract(vUv * vec2(26.0, 14.0) - 0.5) - 0.5) / fwidth(vUv * vec2(26.0, 14.0));
        float line = 1.0 - min(min(grid.x, grid.y), 1.0);
        float fade = smoothstep(0.0, 0.45, vUv.y) * smoothstep(1.0, 0.35, vUv.y) * smoothstep(0.0, 0.3, vUv.x) * smoothstep(1.0, 0.7, vUv.x);
        float pulse = 0.5 + 0.5 * sin(vUv.x * 14.0 - time * 1.4);
        vec3 col = mix(arc, hub, pulse * 0.28);
        gl_FragColor = vec4(col, line * fade * 0.28);
        #include <colorspace_fragment>
      }
    `,
  })
  const horizonPlane = new Mesh(horizonGeo, horizonMat)
  horizonPlane.rotation.x = -Math.PI / 2 + 0.16
  horizonPlane.position.set(0, -1.26, -0.5)
  scene.add(horizonPlane)

  function resize() {
    if (!host.clientWidth || !host.clientHeight) return
    width = host.clientWidth
    height = host.clientHeight
    camera.aspect = width / height
    home = media.matches ? Math.max(4.15, 3.76 / camera.aspect) : Math.max(3.15, 2.86 / camera.aspect)
    desired.y = media.matches ? -0.02 : -0.14
    camera.updateProjectionMatrix()
    const ratio = Math.min(window.devicePixelRatio || 1, media.matches ? 1.25 : 1.6) * sceneResolution
    renderer.setPixelRatio(ratio)
    renderer.setSize(width, height, false)
    signalMaterial.uniforms.radius.value = (media.matches ? 18 : 24) * ratio
    schedule()
  }

  const point = new Vector3()
  const projected = new Vector3()
  function labelHubs() {
    const occupied: { x: number; y: number }[] = []
    let shown = 0
    const order = focused
      ? [...controlsLayer.items].sort((first, second) => Number(second.name === focused) - Number(first.name === focused))
      : controlsLayer.items
    for (const { name, label, vector } of order) {
      point.copy(vector).applyMatrix4(globe.matrixWorld)
      projected.copy(point).project(camera)
      cameraDirection.copy(camera.position).sub(point)
      const facing = point.sub(globe.position).dot(cameraDirection)
      const x = (.5 + projected.x * .5) * width
      const y = (.5 - projected.y * .5) * height
      const nearby = occupied.some((mark) => Math.abs(mark.x - x) < 86 && Math.abs(mark.y - y) < 30)
      const display = activeHubs.has(name) && facing > 0.25 && x > 32 && x < width - 44 && y > 32 && y < height - 42 && !nearby && shown < (media.matches ? 3 : 6)
      label.hidden = !display
      if (display) {
        label.style.setProperty('--hub-x', x.toFixed(1) + 'px')
        label.style.setProperty('--hub-y', y.toFixed(1) + 'px')
        label.dataset.focus = String(name === focused)
        occupied.push({ x, y })
        shown++
      }
    }
  }

  function schedule() {
    if (!frame && visible && textureReady && !lost && !disposed && !document.hidden) frame = requestAnimationFrame(draw)
  }

  const itemColor = new Color()
  function draw(time: number) {
    frame = 0
    if (lost || disposed) return
    const interval = previous ? (time - previous) / 1000 : 1 / 60
    const dt = Math.min(0.095, interval)
    previous = time
    const reduced = reducedMotion.matches
    if (!reduced) {
      seconds += dt
      if (!pointer && seconds >= dwell) desired.yaw += dt * 0.095
      frameWindow += interval
      frameCount++
      if (frameWindow > 1.1) {
        if (frameCount / frameWindow < 32 && sceneResolution > 0.57) {
          sceneResolution = Math.max(0.57, sceneResolution * 0.75)
          resize()
        }
        frameWindow = 0
        frameCount = 0
      }
    }
    const ease = reduced ? 1 : 1 - Math.exp(-8 * dt)
    const { arc, rim, hub } = scenarios[active]
    globe.rotation.y = MathUtils.lerp(globe.rotation.y, desired.yaw, ease)
    globe.rotation.x = MathUtils.lerp(globe.rotation.x, desired.tilt, ease)
    globe.position.y = MathUtils.lerp(globe.position.y, desired.y, ease)
    camera.position.z = MathUtils.lerp(camera.position.z || home, home / desired.zoom, ease)

    findColors.arc.lerp(itemColor.set(arc), ease)
    findColors.tint.lerp(itemColor.set(rim), ease)
    findColors.hub.lerp(itemColor.set(hub), ease)
    grid.color.copy(findColors.arc)
    orbitMat1.color.copy(findColors.arc)
    orbitMat2.color.copy(findColors.hub)
    beaconRingMat.color.copy(findColors.hub)

    links.visible = mode !== 'hubs'
    orbitGroup.visible = mode === 'telemetry' || mode === 'corridors'
    grid.opacity = mode === 'telemetry' ? 0.36 : 0.22
    orbitMat1.opacity = mode === 'telemetry' ? 0.56 : 0.32
    orbitMat2.opacity = mode === 'telemetry' ? 0.44 : 0.24
    if (!reduced) {
      orbit1.rotation.z += dt * 0.14
      orbit2.rotation.z -= dt * 0.11
      const pulseScale = 0.92 + 0.28 * (0.5 + 0.5 * Math.sin(seconds * 3.1))
      for (const child of beaconGroup.children) child.scale.setScalar(pulseScale)
    }

    earth.uniforms.time.value = seconds
    fiberMaterial.uniforms.time.value = seconds
    horizonMat.uniforms.time.value = seconds
    renderer.render(scene, camera)
    labelHubs()
    if (!notified) { onAvailability(true); notified = true }
    if (!reduced) schedule()
  }

  function pointerStart(event: PointerEvent) {
    if (pointer || (event.pointerType === 'mouse' && event.button !== 0)) return
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY }
    canvas.setPointerCapture(event.pointerId)
    host.classList.add('is-dragging')
    focused = null
  }
  function pointerMove(event: PointerEvent) {
    if (pointer?.id !== event.pointerId) return
    desired.yaw += (event.clientX - pointer.x) * 0.009
    desired.tilt = MathUtils.clamp(desired.tilt + (event.clientY - pointer.y) * 0.007, -0.98, 0.98)
    pointer.x = event.clientX
    pointer.y = event.clientY
    schedule()
  }
  function pointerEnd(event: PointerEvent) {
    if (pointer?.id !== event.pointerId) return
    pointer = null
    dwell = seconds + 2
    host.classList.remove('is-dragging')
  }

  const dimensions = new ResizeObserver(resize)
  dimensions.observe(host)
  const onscreen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    previous = 0
    frameWindow = 0
    frameCount = 0
    if (visible) schedule()
    else { cancelAnimationFrame(frame); frame = 0 }
  })
  onscreen.observe(host.parentElement ?? host)
  schedule()
  const events = new AbortController()
  const { signal } = events
  canvas.addEventListener('pointerdown', pointerStart, { signal })
  canvas.addEventListener('pointermove', pointerMove, { signal })
  canvas.addEventListener('pointerup', pointerEnd, { signal })
  canvas.addEventListener('pointercancel', pointerEnd, { signal })
  canvas.addEventListener('lostpointercapture', pointerEnd, { signal })
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    lost = true
    cancelAnimationFrame(frame)
    frame = 0
    onAvailability(false)
    notified = false
  }, { signal })
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false
    previous = 0
    schedule()
  }, { signal })
  document.addEventListener('visibilitychange', schedule, { signal })
  reducedMotion.addEventListener('change', schedule, { signal })
  media.addEventListener('change', resize, { signal })
  resize()

  function snap(yaw: number, tilt: number) {
    desired.yaw += MathUtils.euclideanModulo(yaw - desired.yaw + Math.PI, Math.PI * 2) - Math.PI
    desired.tilt = tilt
    dwell = seconds + 3.4
  }

  function dispose() {
    if (disposed) return
    disposed = true
    cancelAnimationFrame(frame)
    dimensions.disconnect()
    onscreen.disconnect()
    events.abort()
    for (const geometry of [surface, gridLines.geometry, links.geometry, signals.geometry, orbitRing1Geo, orbitRing2Geo, beaconRingGeo, horizonGeo]) geometry.dispose()
    for (const material of [earth, halo, grid, fiberMaterial, signalMaterial, orbitMat1, orbitMat2, beaconRingMat, horizonMat]) material.dispose()
    texture.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    canvas.remove()
    controlsLayer.layer.remove()
  }

  return {
    setAppearance(network, zoom, nextMode = mode) {
      mode = nextMode
      if (network !== active) {
        const next = scenarios[network]
        focused = null
        active = network
        activeHubs = new Set(next.routes.flat())
        links.geometry.dispose()
        links.geometry = routeGeometry(next.routes, media.matches ? 44 : 72)
        signals.geometry.dispose()
        signals.geometry = hubPosition(next.routes)
        rebuildBeacons(next.routes)
        snap(next.yaw, next.tilt)
      }
      desired.zoom = MathUtils.clamp(zoom, 0.8, 1.28)
      schedule()
    },
    rotate(direction) {
      desired.yaw += direction * Math.PI / 5
      focused = null
      dwell = seconds + 2.5
      schedule()
    },
    focus(endpoint) {
      const hub = world(coordinates[endpoint]).applyAxisAngle(new Vector3(0, 0, 1), globe.rotation.z)
      focused = endpoint
      snap(-Math.atan2(hub.x, hub.z), Math.atan2(hub.y, Math.hypot(hub.x, hub.z)))
      schedule()
    },
    dispose,
  }
}
