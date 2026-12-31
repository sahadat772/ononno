import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import {
  createBrushedMetalBump,
  createDialTexture,
  createEarthTextures,
  createJupiterTexture,
  createRadialShadowTexture,
  createRockyPlanetTexture,
  createSaturnRingTexture,
  createSaturnTexture,
  createSunTexture,
  createWoodTextures,
} from '@/lib/three/orrery-textures'

export type LabSceneMode = 'orrery' | 'atom'
export type LabLightingMood = 'studio' | 'observatory'
export type LabCameraPreset = 'overview' | 'focus' | 'top' | 'detail'

export type LabSceneState = {
  mode: LabSceneMode
  mood: LabLightingMood
  speed: number
  explode: number
  preset: LabCameraPreset
  presetNonce: number
}

// Pre-allocated scratch helpers (zero GC inside animation loop)
const _vec3 = new THREE.Vector3()
const _mat4 = new THREE.Matrix4()
const _quat = new THREE.Quaternion()
const _scale = new THREE.Vector3()
const _color = new THREE.Color()

const CAMERA_PRESETS: Record<
  LabSceneMode,
  Record<LabCameraPreset, { pos: [number, number, number]; target: [number, number, number] }>
> = {
  orrery: {
    overview: { pos: [7.6, 5.2, 8.8], target: [0, 2.35, 0] },
    focus: { pos: [3.2, 3.3, 4.1], target: [1.9, 2.45, 0] },
    top: { pos: [0.01, 12.2, 1.4], target: [0, 2.3, 0] },
    detail: { pos: [-5.8, 3.7, 6.2], target: [-2.2, 2.4, 1.1] },
  },
  atom: {
    overview: { pos: [6.5, 4.4, 7.6], target: [0, 2.55, 0] },
    focus: { pos: [2.3, 2.9, 2.9], target: [0, 2.7, 0] },
    top: { pos: [0.01, 10.6, 1.2], target: [0, 2.6, 0] },
    detail: { pos: [-5.4, 3.4, 4.9], target: [0, 2.7, 0] },
  },
}

function detectSoftwareGl(): boolean {
  const probe = document.createElement('canvas')
  const gl = probe.getContext('webgl2')
  if (!gl) return true
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER
  const gpu = String(gl.getParameter(param))
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu)
}

export function createScienceLabController(
  container: HTMLElement,
  initialState: LabSceneState,
) {
  const isSoftwareGl = detectSoftwareGl()
  const width = Math.max(container.clientWidth, 320)
  const height = Math.max(container.clientHeight, 320)

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  })
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.1
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2))
  renderer.setSize(width, height)
  renderer.shadowMap.enabled = !isSoftwareGl
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  container.appendChild(renderer.domElement)

  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy()

  const scene = new THREE.Scene()
  const studioBg = new THREE.Color('#E8EFEA')
  const observatoryBg = new THREE.Color('#0E191B')
  scene.background = (initialState.mood === 'studio' ? studioBg : observatoryBg).clone()
  scene.fog = new THREE.FogExp2(scene.background.getHex(), initialState.mood === 'studio' ? 0.026 : 0.036)

  // Mandatory studio environment map for PBR reflections
  const pmremGenerator = new THREE.PMREMGenerator(renderer)
  scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture
  pmremGenerator.dispose()

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120)
  const startPreset = CAMERA_PRESETS[initialState.mode][initialState.preset]
  camera.position.set(...startPreset.pos)

  const controls = new OrbitControls(camera, renderer.domElement)
  controls.target.set(...startPreset.target)
  controls.enableDamping = !isSoftwareGl
  controls.dampingFactor = 0.06
  controls.minDistance = 2.6
  controls.maxDistance = 18
  controls.maxPolarAngle = Math.PI * 0.495
  controls.update()

  // Studio 3-point lighting rig
  const hemiLight = new THREE.HemisphereLight('#DCEBF5', '#2B3A33', 0.95)
  scene.add(hemiLight)

  const keyLight = new THREE.DirectionalLight('#FFF1DC', 2.4)
  keyLight.position.set(7.5, 11, 6.5)
  keyLight.castShadow = !isSoftwareGl
  keyLight.shadow.mapSize.set(1024, 1024)
  keyLight.shadow.camera.near = 1
  keyLight.shadow.camera.far = 30
  keyLight.shadow.camera.left = -8.5
  keyLight.shadow.camera.right = 8.5
  keyLight.shadow.camera.top = 8.5
  keyLight.shadow.camera.bottom = -8.5
  keyLight.shadow.bias = -0.0005
  keyLight.shadow.normalBias = 0.02
  scene.add(keyLight)

  const rimLight = new THREE.DirectionalLight('#9BD5CE', 0.9)
  rimLight.position.set(-8, 6, -7)
  scene.add(rimLight)

  // Procedural textures
  const dialTex = createDialTexture(maxAnisotropy)
  const wood = createWoodTextures(maxAnisotropy)
  const metalBump = createBrushedMetalBump(maxAnisotropy)
  const sunTex = createSunTexture(maxAnisotropy)
  const earthTex = createEarthTextures(maxAnisotropy)
  const jupiterTex = createJupiterTexture(maxAnisotropy)
  const saturnTex = createSaturnTexture(maxAnisotropy)
  const saturnRingTex = createSaturnRingTexture(maxAnisotropy)
  const marsTex = createRockyPlanetTexture('#b95d3e', '#7d331d', 17, maxAnisotropy)
  const venusTex = createRockyPlanetTexture('#d9b67f', '#b58d53', 29, maxAnisotropy)
  const mercuryTex = createRockyPlanetTexture('#9b958e', '#6f6a64', 41, maxAnisotropy)
  const moonTex = createRockyPlanetTexture('#c8c5be', '#8e8b83', 63, maxAnisotropy)
  const shadowTex = createRadialShadowTexture()

  const disposables: Array<{ dispose: () => void }> = [
    dialTex,
    wood.map,
    wood.bumpMap,
    metalBump,
    sunTex,
    earthTex.map,
    earthTex.clouds,
    jupiterTex,
    saturnTex,
    saturnRingTex,
    marsTex,
    venusTex,
    mercuryTex,
    moonTex,
    shadowTex,
  ]

  // Shared PBR Materials with varied roughness & metalness
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#cfa45d',
    metalness: 0.92,
    roughness: 0.24,
    bumpMap: metalBump,
    bumpScale: 0.012,
  })
  const darkBrassMat = new THREE.MeshStandardMaterial({
    color: '#8f6e39',
    metalness: 0.85,
    roughness: 0.38,
    bumpMap: metalBump,
    bumpScale: 0.015,
  })
  const slateMat = new THREE.MeshStandardMaterial({
    color: '#253133',
    metalness: 0.08,
    roughness: 0.78,
  })
  const walnutMat = new THREE.MeshStandardMaterial({
    map: wood.map,
    bumpMap: wood.bumpMap,
    bumpScale: 0.025,
    metalness: 0.02,
    roughness: 0.62,
  })
  const emeraldDialMat = new THREE.MeshStandardMaterial({
    map: dialTex,
    metalness: 0.15,
    roughness: 0.54,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
  const floorMat = new THREE.MeshStandardMaterial({
    color: '#DDE6E0',
    metalness: 0.0,
    roughness: 0.88,
  })
  const steelMat = new THREE.MeshStandardMaterial({
    color: '#b7c7c9',
    metalness: 0.88,
    roughness: 0.28,
  })
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  })
  disposables.push(
    brassMat,
    darkBrassMat,
    slateMat,
    walnutMat,
    emeraldDialMat,
    floorMat,
    steelMat,
    contactShadowMat,
  )

  // Expansive studio ground (y = 0)
  const floorGeo = new THREE.CircleGeometry(46, 64)
  const floorMesh = new THREE.Mesh(floorGeo, floorMat)
  floorMesh.rotation.x = -Math.PI / 2
  floorMesh.receiveShadow = true
  scene.add(floorMesh)
  disposables.push(floorGeo)

  // Ground contact shadow plane directly beneath pedestals (y = 0.008 avoids Z-fighting)
  const shadowGeo = new THREE.PlaneGeometry(5.6, 5.6)
  const contactShadow = new THREE.Mesh(shadowGeo, contactShadowMat)
  contactShadow.rotation.x = -Math.PI / 2
  contactShadow.position.y = 0.008
  scene.add(contactShadow)
  disposables.push(shadowGeo)

  // Shared helper to construct the multi-part observatory pedestal base (pivot bottom-center at y = 0)
  function buildPedestalBase(): { group: THREE.Group; collar: THREE.Mesh; dial: THREE.Mesh } {
    const group = new THREE.Group()

    // 1. Octagonal walnut plinth
    const plinthGeo = new THREE.CylinderGeometry(1.95, 2.15, 0.26, 8)
    const plinth = new THREE.Mesh(plinthGeo, walnutMat)
    plinth.position.y = 0.22
    plinth.castShadow = true
    plinth.receiveShadow = true
    group.add(plinth)

    // 2. 4 turned brass leveling feet flush with y = 0
    const footGeo = new THREE.CylinderGeometry(0.16, 0.22, 0.12, 16)
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2 + Math.PI / 4
      const foot = new THREE.Mesh(footGeo, brassMat)
      foot.position.set(Math.cos(a) * 1.62, 0.06, Math.sin(a) * 1.62)
      foot.castShadow = true
      group.add(foot)
    }

    // 3. Slate stepped riser
    const riserGeo = new THREE.CylinderGeometry(1.66, 1.82, 0.18, 32)
    const riser = new THREE.Mesh(riserGeo, slateMat)
    riser.position.y = 0.44
    riser.castShadow = true
    riser.receiveShadow = true
    group.add(riser)

    // 4. Engraved emerald-gold dial plate
    const dialGeo = new THREE.CylinderGeometry(1.58, 1.58, 0.04, 48)
    const dial = new THREE.Mesh(dialGeo, emeraldDialMat)
    dial.position.y = 0.55
    dial.receiveShadow = true
    group.add(dial)

    // 5. Outer brass bezel trim
    const bezelGeo = new THREE.TorusGeometry(1.61, 0.055, 16, 64)
    const bezel = new THREE.Mesh(bezelGeo, brassMat)
    bezel.rotation.x = Math.PI / 2
    bezel.position.y = 0.55
    bezel.castShadow = true
    group.add(bezel)

    // 6. Sculpted LatheGeometry brass central column
    const lathePoints = [
      new THREE.Vector2(0.56, 0),
      new THREE.Vector2(0.5, 0.12),
      new THREE.Vector2(0.32, 0.28),
      new THREE.Vector2(0.24, 0.65),
      new THREE.Vector2(0.34, 0.85),
      new THREE.Vector2(0.22, 1.04),
      new THREE.Vector2(0.42, 1.18),
    ]
    const colGeo = new THREE.LatheGeometry(lathePoints, 32)
    const col = new THREE.Mesh(colGeo, darkBrassMat)
    col.position.y = 0.55
    col.castShadow = true
    col.receiveShadow = true
    group.add(col)

    // 7. Decorative brass collar ring
    const collarGeo = new THREE.TorusGeometry(0.44, 0.06, 16, 36)
    const collar = new THREE.Mesh(collarGeo, brassMat)
    collar.rotation.x = Math.PI / 2
    collar.position.y = 1.68
    collar.castShadow = true
    group.add(collar)

    // 8. Instanced perimeter brass studs (24 repeated items)
    const studGeo = new THREE.SphereGeometry(0.036, 10, 10)
    const studs = new THREE.InstancedMesh(studGeo, brassMat, 24)
    for (let i = 0; i < 24; i += 1) {
      const a = (i / 24) * Math.PI * 2
      _vec3.set(Math.cos(a) * 1.72, 0.365, Math.sin(a) * 1.72)
      _quat.identity()
      _scale.set(1, 1, 1)
      _mat4.compose(_vec3, _quat, _scale)
      studs.setMatrixAt(i, _mat4)
    }
    studs.instanceMatrix.needsUpdate = true
    studs.computeBoundingSphere()
    group.add(studs)

    disposables.push(plinthGeo, footGeo, riserGeo, dialGeo, bezelGeo, colGeo, collarGeo, studGeo)
    return { group, collar, dial }
  }

  // ── SCENE 1: BRASS & EMERALD SOLAR ORRERY ──────────────────────────
  const orreryGroup = new THREE.Group()
  scene.add(orreryGroup)

  const orreryBase = buildPedestalBase()
  orreryGroup.add(orreryBase.group)

  const armillaryGroup = new THREE.Group()
  armillaryGroup.position.y = 2.48
  orreryGroup.add(armillaryGroup)

  const meridianGeo = new THREE.TorusGeometry(2.65, 0.048, 16, 96)
  const meridianRing = new THREE.Mesh(meridianGeo, brassMat)
  meridianRing.castShadow = true
  armillaryGroup.add(meridianRing)

  const eclipticGeo = new THREE.TorusGeometry(2.42, 0.036, 16, 96)
  const eclipticRing = new THREE.Mesh(eclipticGeo, darkBrassMat)
  eclipticRing.rotation.x = Math.PI / 2 - THREE.MathUtils.degToRad(23.4)
  eclipticRing.castShadow = true
  armillaryGroup.add(eclipticRing)

  const equatorialGeo = new THREE.TorusGeometry(2.85, 0.025, 12, 96)
  const equatorialRing = new THREE.Mesh(equatorialGeo, steelMat)
  equatorialRing.rotation.x = Math.PI / 2
  armillaryGroup.add(equatorialRing)

  // Top finial spire
  const spirePts = [
    new THREE.Vector2(0.08, 0),
    new THREE.Vector2(0.04, 0.25),
    new THREE.Vector2(0.09, 0.34),
    new THREE.Vector2(0.012, 0.72),
  ]
  const spireGeo = new THREE.LatheGeometry(spirePts, 20)
  const spire = new THREE.Mesh(spireGeo, brassMat)
  spire.position.y = 2.66
  spire.castShadow = true
  armillaryGroup.add(spire)
  disposables.push(meridianGeo, eclipticGeo, equatorialGeo, spireGeo)

  // Solar core assembly
  const solarCoreGroup = new THREE.Group()
  solarCoreGroup.position.y = 2.48
  orreryGroup.add(solarCoreGroup)

  const sunGeo = new THREE.SphereGeometry(0.56, 40, 40)
  const sunMat = new THREE.MeshStandardMaterial({
    map: sunTex,
    emissive: '#ff962e',
    emissiveMap: sunTex,
    emissiveIntensity: 1.5,
    roughness: 0.4,
    metalness: 0.0,
  })
  const sunMesh = new THREE.Mesh(sunGeo, sunMat)
  solarCoreGroup.add(sunMesh)

  const coronaGeo = new THREE.SphereGeometry(0.68, 32, 32)
  const coronaMat = new THREE.MeshBasicMaterial({
    color: '#ffd68a',
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  })
  const corona = new THREE.Mesh(coronaGeo, coronaMat)
  solarCoreGroup.add(corona)

  const sunHaloGeo = new THREE.TorusGeometry(0.76, 0.018, 12, 64)
  const sunHalo = new THREE.Mesh(sunHaloGeo, brassMat)
  sunHalo.rotation.x = Math.PI / 2 + 0.2
  solarCoreGroup.add(sunHalo)

  const sunLight = new THREE.PointLight('#FFCF8B', 3.5, 16, 1.5)
  solarCoreGroup.add(sunLight)
  disposables.push(sunGeo, sunMat, coronaGeo, coronaMat, sunHaloGeo)

  type PlanetRig = {
    trackGroup: THREE.Group
    orbitPivot: THREE.Group
    planetMesh: THREE.Mesh
    cloudMesh?: THREE.Mesh
    moonPivot?: THREE.Group
    speed: number
    baseY: number
    explodeY: number
    orbitRadius: number
    angle: number
  }

  const planetRigs: PlanetRig[] = []
  const planetSpecs = [
    { name: 'mercury', radius: 0.11, orbit: 1.02, speed: 1.65, tex: mercuryTex, rough: 0.88, angle: 0.4, explodeY: -0.45 },
    { name: 'venus', radius: 0.16, orbit: 1.38, speed: 1.15, tex: venusTex, rough: 0.72, angle: 2.1, explodeY: -0.2 },
    { name: 'earth', radius: 0.21, orbit: 1.88, speed: 0.85, tex: earthTex.map, rough: 0.56, angle: 0.0, explodeY: 0.15, hasMoon: true },
    { name: 'mars', radius: 0.15, orbit: 2.38, speed: 0.62, tex: marsTex, rough: 0.84, angle: 3.9, explodeY: 0.45 },
    { name: 'jupiter', radius: 0.34, orbit: 3.12, speed: 0.38, tex: jupiterTex, rough: 0.66, angle: 1.35, explodeY: 0.82 },
    { name: 'saturn', radius: 0.28, orbit: 4.02, speed: 0.27, tex: saturnTex, rough: 0.64, angle: 2.85, explodeY: 1.25, hasRings: true },
  ]

  for (const spec of planetSpecs) {
    const trackGroup = new THREE.Group()
    trackGroup.position.y = 2.48
    orreryGroup.add(trackGroup)

    // Delicate orbital brass track
    const orbitGeo = new THREE.TorusGeometry(spec.orbit, 0.014, 10, 96)
    const orbitTrack = new THREE.Mesh(orbitGeo, darkBrassMat)
    orbitTrack.rotation.x = Math.PI / 2
    trackGroup.add(orbitTrack)
    disposables.push(orbitGeo)

    const orbitPivot = new THREE.Group()
    orbitPivot.rotation.y = spec.angle
    trackGroup.add(orbitPivot)

    const planetHolder = new THREE.Group()
    planetHolder.position.set(spec.orbit, 0, 0)
    orbitPivot.add(planetHolder)

    // Thin vertical support pin dropping from planet center toward track
    const pinGeo = new THREE.CylinderGeometry(0.012, 0.016, spec.radius * 1.4, 8)
    const pin = new THREE.Mesh(pinGeo, brassMat)
    pin.position.y = -spec.radius * 0.7
    planetHolder.add(pin)
    disposables.push(pinGeo)

    const planetGeo = new THREE.SphereGeometry(spec.radius, 32, 32)
    const planetMat = new THREE.MeshStandardMaterial({
      map: spec.tex,
      roughness: spec.rough,
      metalness: 0.04,
    })
    const planetMesh = new THREE.Mesh(planetGeo, planetMat)
    planetMesh.castShadow = true
    planetMesh.receiveShadow = true
    if (spec.hasMoon) {
      planetMesh.rotation.z = THREE.MathUtils.degToRad(23.5)
    }
    planetHolder.add(planetMesh)
    disposables.push(planetGeo, planetMat)

    let cloudMesh: THREE.Mesh | undefined
    let moonPivot: THREE.Group | undefined
    if (spec.hasMoon) {
      const cloudGeo = new THREE.SphereGeometry(spec.radius * 1.04, 28, 28)
      const cloudMat = new THREE.MeshStandardMaterial({
        map: earthTex.clouds,
        transparent: true,
        opacity: 0.7,
        roughness: 0.9,
        depthWrite: false,
      })
      cloudMesh = new THREE.Mesh(cloudGeo, cloudMat)
      planetHolder.add(cloudMesh)

      moonPivot = new THREE.Group()
      planetHolder.add(moonPivot)
      const moonGeo = new THREE.SphereGeometry(0.058, 18, 18)
      const moonMat = new THREE.MeshStandardMaterial({
        map: moonTex,
        roughness: 0.92,
        metalness: 0.0,
      })
      const moonMesh = new THREE.Mesh(moonGeo, moonMat)
      moonMesh.position.set(0.39, 0.06, 0)
      moonPivot.add(moonMesh)

      const moonArmGeo = new THREE.TorusGeometry(0.39, 0.006, 6, 36)
      const moonArm = new THREE.Mesh(moonArmGeo, steelMat)
      moonArm.rotation.x = Math.PI / 2 - 0.14
      moonPivot.add(moonArm)
      disposables.push(cloudGeo, cloudMat, moonGeo, moonMat, moonArmGeo)
    }

    if (spec.hasRings) {
      const ringGeo = new THREE.RingGeometry(spec.radius * 1.32, spec.radius * 2.28, 64)
      // Remap UVs radially so 1D ring texture paints concentric Cassini division
      const posAttr = ringGeo.attributes.position
      const uvAttr = ringGeo.attributes.uv
      const inner = spec.radius * 1.32
      const outer = spec.radius * 2.28
      for (let i = 0; i < posAttr.count; i += 1) {
        const vx = posAttr.getX(i)
        const vy = posAttr.getY(i)
        const r = Math.sqrt(vx * vx + vy * vy)
        uvAttr.setXY(i, (r - inner) / (outer - inner), 0.5)
      }
      const ringMat = new THREE.MeshStandardMaterial({
        map: saturnRingTex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
        roughness: 0.72,
        metalness: 0.05,
        depthWrite: false,
      })
      const ringMesh = new THREE.Mesh(ringGeo, ringMat)
      ringMesh.rotation.x = Math.PI / 2 - 0.42
      planetHolder.add(ringMesh)
      disposables.push(ringGeo, ringMat)
    }

    planetRigs.push({
      trackGroup,
      orbitPivot,
      planetMesh,
      cloudMesh,
      moonPivot,
      speed: spec.speed,
      baseY: 2.48,
      explodeY: spec.explodeY,
      orbitRadius: spec.orbit,
      angle: spec.angle,
    })
  }

  // Instanced ambient star & dust motes (220 items)
  const starGeo = new THREE.OctahedronGeometry(0.032, 0)
  const starMat = new THREE.MeshBasicMaterial({ color: '#ffffff' })
  const stars = new THREE.InstancedMesh(starGeo, starMat, 220)
  for (let i = 0; i < 220; i += 1) {
    const theta = Math.random() * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1)
    const dist = 7 + Math.random() * 14
    const sx = dist * Math.sin(phi) * Math.cos(theta)
    const sy = Math.max(0.8, Math.abs(dist * Math.cos(phi)) + 1.2)
    const sz = dist * Math.sin(phi) * Math.sin(theta)
    const s = 0.45 + Math.random() * 1.15
    _vec3.set(sx, sy, sz)
    _quat.identity()
    _scale.set(s, s, s)
    _mat4.compose(_vec3, _quat, _scale)
    stars.setMatrixAt(i, _mat4)
    _color.setHSL(0.45 + Math.random() * 0.14, 0.25, 0.8 + Math.random() * 0.2)
    stars.setColorAt(i, _color)
  }
  stars.instanceMatrix.needsUpdate = true
  if (stars.instanceColor) stars.instanceColor.needsUpdate = true
  stars.computeBoundingSphere()
  scene.add(stars)
  disposables.push(starGeo, starMat)

  // ── SCENE 2: CARBON-12 ATOMIC MODEL ────────────────────────────────
  const atomGroup = new THREE.Group()
  atomGroup.visible = initialState.mode === 'atom'
  orreryGroup.visible = initialState.mode === 'orrery'
  scene.add(atomGroup)

  const atomBase = buildPedestalBase()
  atomGroup.add(atomBase.group)

  const atomCoreGroup = new THREE.Group()
  atomCoreGroup.position.y = 2.75
  atomGroup.add(atomCoreGroup)

  const protonMat = new THREE.MeshStandardMaterial({
    color: '#0d8a6a',
    metalness: 0.25,
    roughness: 0.28,
  })
  const neutronMat = new THREE.MeshStandardMaterial({
    color: '#c9d4d6',
    metalness: 0.72,
    roughness: 0.34,
  })
  const electronMat = new THREE.MeshStandardMaterial({
    color: '#f7c552',
    emissive: '#f59e0b',
    emissiveIntensity: 1.2,
    metalness: 0.4,
    roughness: 0.2,
  })
  const nucleonGeo = new THREE.SphereGeometry(0.22, 24, 24)
  const electronGeo = new THREE.SphereGeometry(0.11, 20, 20)
  disposables.push(protonMat, neutronMat, electronMat, nucleonGeo, electronGeo)

  // 12 tightly packed nucleons (6 protons, 6 neutrons)
  const nucleonOffsets: Array<[number, number, number, boolean]> = [
    [0.18, 0.14, 0.12, true],
    [-0.18, 0.16, -0.1, false],
    [0.16, -0.16, -0.14, false],
    [-0.16, -0.15, 0.15, true],
    [0, 0.26, -0.02, true],
    [0, -0.25, 0.04, false],
    [0.27, -0.02, 0.02, false],
    [-0.27, 0.0, -0.04, true],
    [0.02, 0.05, 0.28, false],
    [-0.03, -0.04, -0.27, true],
    [0.15, 0.06, -0.22, true],
    [-0.15, -0.06, 0.22, false],
  ]
  const nucleonMeshes: Array<{ mesh: THREE.Mesh; base: THREE.Vector3 }> = []
  for (const [x, y, z, isProton] of nucleonOffsets) {
    const mesh = new THREE.Mesh(nucleonGeo, isProton ? protonMat : neutronMat)
    const base = new THREE.Vector3(x, y, z)
    mesh.position.copy(base)
    mesh.castShadow = true
    atomCoreGroup.add(mesh)
    nucleonMeshes.push({ mesh, base })
  }

  // Optical glass collar on top of atom pedestal
  const crystalGeo = new THREE.CylinderGeometry(0.46, 0.56, 0.16, 32)
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: '#d6f5ec',
    roughness: 0.08,
    metalness: 0.0,
    clearcoat: 1.0,
    transmission: isSoftwareGl ? 0 : 0.85,
    transparent: true,
    opacity: isSoftwareGl ? 0.35 : 1,
    ior: 1.52,
    thickness: 0.6,
  })
  const crystalCollar = new THREE.Mesh(crystalGeo, crystalMat)
  crystalCollar.position.y = 1.78
  atomGroup.add(crystalCollar)
  disposables.push(crystalGeo, crystalMat)

  type ShellRig = {
    ringGroup: THREE.Group
    orbitPivot: THREE.Group
    speed: number
    baseScale: number
    explodeScale: number
    tilt: [number, number, number]
  }
  const shellRigs: ShellRig[] = []
  const shellSpecs: Array<{
    radius: number
    electrons: number
    speed: number
    tilt: [number, number, number]
    explodeScale: number
    mat: THREE.Material
  }> = [
    { radius: 1.28, electrons: 2, speed: 1.9, tilt: [0.35, 0.2, 0.0], explodeScale: 1.18, mat: brassMat },
    { radius: 2.08, electrons: 2, speed: 1.1, tilt: [1.18, 0.4, 0.3], explodeScale: 1.28, mat: steelMat },
    { radius: 2.08, electrons: 2, speed: -0.95, tilt: [-0.95, -0.5, 0.8], explodeScale: 1.42, mat: darkBrassMat },
  ]

  for (const spec of shellSpecs) {
    const ringGroup = new THREE.Group()
    ringGroup.position.y = 2.75
    ringGroup.rotation.set(...spec.tilt)
    atomGroup.add(ringGroup)

    const ringGeo = new THREE.TorusGeometry(spec.radius, 0.024, 14, 96)
    const ringMesh = new THREE.Mesh(ringGeo, spec.mat)
    ringMesh.castShadow = true
    ringGroup.add(ringMesh)
    disposables.push(ringGeo)

    const orbitPivot = new THREE.Group()
    ringGroup.add(orbitPivot)

    for (let e = 0; e < spec.electrons; e += 1) {
      const a = (e / spec.electrons) * Math.PI * 2
      const elec = new THREE.Mesh(electronGeo, electronMat)
      elec.position.set(Math.cos(a) * spec.radius, Math.sin(a) * spec.radius, 0)
      orbitPivot.add(elec)
    }

    shellRigs.push({
      ringGroup,
      orbitPivot,
      speed: spec.speed,
      baseScale: 1,
      explodeScale: spec.explodeScale,
      tilt: spec.tilt,
    })
  }

  // Runtime state (smoothly damped)
  const state: LabSceneState = { ...initialState }
  let currentExplode = initialState.explode
  let currentSpeed = initialState.speed
  let transitionActive = false
  let targetCamPos = new THREE.Vector3(...startPreset.pos)
  let targetLookAt = new THREE.Vector3(...startPreset.target)
  let lastPresetNonce = initialState.presetNonce

  function applyMood() {
    const isStudio = state.mood === 'studio'
    scene.background = (isStudio ? studioBg : observatoryBg).clone()
    scene.fog = new THREE.FogExp2(scene.background.getHex(), isStudio ? 0.026 : 0.036)
    floorMat.color.set(isStudio ? '#DDE6E0' : '#122123')
    hemiLight.color.set(isStudio ? '#DCEBF5' : '#6FA4B0')
    hemiLight.groundColor.set(isStudio ? '#2B3A33' : '#0B1314')
    hemiLight.intensity = isStudio ? 0.95 : 0.55
    keyLight.intensity = isStudio ? 2.4 : 1.75
    keyLight.color.set(isStudio ? '#FFF1DC' : '#F3DEC0')
    rimLight.intensity = isStudio ? 0.9 : 1.25
    sunLight.intensity = isStudio ? 3.5 : 6.2
    contactShadowMat.opacity = isStudio ? 0.58 : 0.36
    stars.visible = !isStudio
  }
  applyMood()

  controls.addEventListener('start', () => {
    // Cancel scripted camera transition immediately when user grabs the viewport
    transitionActive = false
  })

  if (!isSoftwareGl) {
    renderer.compile(scene, camera)
  }

  let frameId = 0
  let disposed = false
  let lastTime = performance.now()

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    gl.flush()
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync)
        return
      }
      const syncStatus = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS)
      if (syncStatus === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5)
      } else {
        if (sync) gl.deleteSync(sync)
        frameId = window.setTimeout(cb, 80)
      }
    }
    frameId = window.setTimeout(poll, 5)
  }

  function tick() {
    if (disposed) return
    const now = performance.now()
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
    lastTime = now

    currentExplode = THREE.MathUtils.damp(currentExplode, state.explode, 6, dt)
    currentSpeed = THREE.MathUtils.damp(currentSpeed, state.speed, 6, dt)

    // Animate active scene
    if (state.mode === 'orrery') {
      sunMesh.rotation.y += dt * 0.22 * (0.4 + currentSpeed * 0.6)
      sunHalo.rotation.z += dt * 0.14 * currentSpeed
      armillaryGroup.position.y = 2.48 + currentExplode * 0.45
      armillaryGroup.rotation.y += dt * 0.04 * currentSpeed
      meridianRing.scale.setScalar(1 + currentExplode * 0.12)
      eclipticRing.scale.setScalar(1 + currentExplode * 0.18)
      orreryBase.group.position.y = -currentExplode * 0.35

      for (const rig of planetRigs) {
        rig.angle += dt * 0.42 * rig.speed * currentSpeed
        rig.orbitPivot.rotation.y = rig.angle
        rig.planetMesh.rotation.y += dt * 0.65 * currentSpeed
        if (rig.cloudMesh) rig.cloudMesh.rotation.y += dt * 0.85 * currentSpeed
        if (rig.moonPivot) rig.moonPivot.rotation.y += dt * 1.9 * currentSpeed
        rig.trackGroup.position.y = rig.baseY + rig.explodeY * currentExplode
      }
    } else {
      atomCoreGroup.rotation.y += dt * 0.35 * currentSpeed
      atomCoreGroup.rotation.x += dt * 0.16 * currentSpeed
      atomBase.group.position.y = -currentExplode * 0.32
      for (const n of nucleonMeshes) {
        n.mesh.position.copy(n.base).multiplyScalar(1 + currentExplode * 0.65)
      }
      for (const shell of shellRigs) {
        shell.orbitPivot.rotation.z += dt * 1.1 * shell.speed * currentSpeed
        const targetScale = 1 + (shell.explodeScale - 1) * currentExplode
        shell.ringGroup.scale.setScalar(targetScale)
      }
    }

    if (transitionActive) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamPos.x, 5, dt)
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamPos.y, 5, dt)
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamPos.z, 5, dt)
      controls.target.x = THREE.MathUtils.damp(controls.target.x, targetLookAt.x, 5, dt)
      controls.target.y = THREE.MathUtils.damp(controls.target.y, targetLookAt.y, 5, dt)
      controls.target.z = THREE.MathUtils.damp(controls.target.z, targetLookAt.z, 5, dt)
      if (
        camera.position.distanceTo(targetCamPos) < 0.03 &&
        controls.target.distanceTo(targetLookAt) < 0.03
      ) {
        transitionActive = false
      }
    }

    controls.update()
    renderer.render(scene, camera)

    if (isSoftwareGl) {
      afterDraw(tick)
    } else {
      frameId = window.requestAnimationFrame(tick)
    }
  }

  tick()

  const handleResize = () => {
    if (disposed) return
    const w = Math.max(container.clientWidth, 320)
    const h = Math.max(container.clientHeight, 320)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setSize(w, h)
  }
  window.addEventListener('resize', handleResize)

  return {
    setState(next: LabSceneState) {
      const modeChanged = next.mode !== state.mode
      const moodChanged = next.mood !== state.mood
      const presetTriggered = next.presetNonce !== lastPresetNonce

      state.mode = next.mode
      state.mood = next.mood
      state.speed = next.speed
      state.explode = next.explode
      state.preset = next.preset
      state.presetNonce = next.presetNonce

      if (modeChanged) {
        orreryGroup.visible = state.mode === 'orrery'
        atomGroup.visible = state.mode === 'atom'
      }
      if (moodChanged) {
        applyMood()
      }
      if (modeChanged || presetTriggered) {
        lastPresetNonce = next.presetNonce
        const p = CAMERA_PRESETS[state.mode][state.preset]
        targetCamPos = new THREE.Vector3(...p.pos)
        targetLookAt = new THREE.Vector3(...p.target)
        transitionActive = true
      }
    },
    dispose() {
      disposed = true
      window.cancelAnimationFrame(frameId)
      window.clearTimeout(frameId)
      window.removeEventListener('resize', handleResize)
      controls.dispose()
      for (const item of disposables) {
        item.dispose()
      }
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    },
  }
}
