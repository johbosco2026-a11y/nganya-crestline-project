import { useEffect, useRef, useState } from 'react'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { buildBus, cabinFinishes, corleoneDecals, roofedDecals, pharaohDecals, doorClips, doors, passengerSeats, poseDoors, updateCabinVisuals, views, vipRows, type CorleoneMaps, type RoofedMaps } from './bus'
import { buildCrestline, crestlineFile, poseCrestlineDoors } from './crestline'
import { Road, ThreeRoads } from 'three-roads'

const paths: Record<string, React.ReactNode> = {
  cube: <><path d="m12 2 9 5v10l-9 5-9-5V7l9-5Z"/><path d="m3 7 9 5 9-5M12 12v10M7.5 4.5l9 5"/></>,
  side: <><path d="M3 16H2v-5l3-5h16v10h-2m-4 0H8M3 11h18M8 6v5m4-5v5m4-5v5"/><circle cx="6" cy="16" r="2"/><circle cx="17" cy="16" r="2"/></>,
  rear: <><path d="M5 20V7l2-3h10l2 3v13H5ZM5 7h14M8 16v-4m8 4v-4m-6 5h4M3 4h18"/></>,
  image: <><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9" r="1.5"/><path d="m3 17 5-5 4 4 4-5 5 5"/></>,
  download: <path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>,
  screen: <path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  plus: <path d="M12 5v14M5 12h14"/>,
  minus: <path d="M5 12h14"/>,
  reset: <path d="M4 10a8 8 0 1 1 1.7 7.6M4 4v6h6"/>,
  orbit: <><circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="6" transform="rotate(-32 12 12)"/><path d="m17 4 3 .2-.4 3"/></>,
  arrow: <path d="M7 17 17 7M7 7h10v10"/>,
  pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
  door: <><path d="M4 21h16M6 21V4h11v17M6 4l8-2v17l-8 2m5-10v2"/></>,
  plan: <><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 8v2m4-2v2m4-2v2m3-2v2M7 14v2m4-2v2m4-2v2m3-2v2"/></>,
}

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

const specs = [
  ['Seating', `${vipRows.length} rows of 2+2 · 5-seat rear bench`],
  ['Front partition', 'Padded bulkhead · Curtained passage'],
  ['Centerpiece', '60-inch flush-mounted TV'],
  ['Overhead coves', '10 × 28-inch TVs · Midrange + tweeters'],
  ['Seatback displays', '14 padded widescreen TVs'],
  ['Rear audio wall', '4 × 18-inch subs · Ported MDF'],
  ['Cabin finish', 'Diamond-stitched leather · Riveted display coves · Illuminated speaker rings'],
]
const palette = [['#144BFF', 'Electric blue'], ['#0D1422', 'Ink black'], ['#F5F7FC', 'Pearl white']]
const corleonePalette = [['#282a30', 'Graphite'], ['#bf202a', 'Crimson'], ['#cfcbbe', 'Satin alloy']]
const sneakerPalette = [['#0877bd','Sneaker blue'], ['#f36113','Safety orange'], ['#e6effc','Pearl white']]
const pharaohSpecs = [
  ['Seating', `${vipRows.length} rows of 2+2 · Raised 5-seat rear bench`],
  ['Cabin displays', 'Centerpiece TV · 6 overhead screens'],
  ['Rear subwoofers', '4 in a ported enclosure below the rear bench'],
  ['Rear midrange', '4 above the rear headrests'],
  ['Lighting', 'Sapphire pyramid ceiling · Amber aisle and speaker halos'],
]
const valkyrieSpecs = [
  ['Seating', `${vipRows.length} rows of 2+2 · 5-seat rear bench`],
  ['Cabin displays', 'Central telemetry board · 4 overhead displays · Rear repeater'],
  ['Rear audio', 'Twin under-seat bass pods · Upper corner midrange'],
  ['Lighting', 'White and amber chevron ceiling · Checkered aisle'],
]
const foundrySpecs = [
  ['Seating', `${vipRows.length} rows of 2+2 · Raised 5-seat rear bench`],
  ['Cabin displays', 'Furnace control screen · 4 overhead displays · Rear status screen'],
  ['Rear audio', '3 under-bench subwoofers · 4 upper midrange drivers'],
  ['Lighting', 'Molten ceiling slats and caged amber lamps · Exposed copper conduits'],
]
const crestlineSpecs = [
  ['Fleet unit','CL-014 · KDX 412L'],
  ['Route board','CBD · Westlands · Kikuyu'],
  ['Seating','33 passenger seats · Right-hand drive'],
  ['Passenger entry','Left folding door · Yellow stair nosings'],
  ['Inferred rear','Tinted window, service hatch, vertical lamp stacks and navy bumper'],
]
const editions = {
  crestline: { number:'008', name:'Crestline Express', title:'Crestline Express · CL-014', accent:'#177a67', palette:[['#f3f3ef','Fleet white'],['#112742','Navy'],['#19947b','Jade'],['#e2b638','Safety yellow']], file:crestlineFile, image:'', alt:'' },
  original: { number:'001', name:'Original', title:'Nganya VIP party bus', accent:'#184bf2', palette, file:null, image:'nganya-studio.webp', alt:'Studio concept of a blue, white and black Kenyan Nganya bus viewed from the front and left.' },
  corleone: { number:'002', name:'Corleone', title:'Corleone edition', accent:'#bf202a', palette:corleonePalette, file:'Isuzu-NQR81-Nganya-33-Corleone.glb', image:'corleone/reference.jpg', alt:'Uploaded Corleone reference: charcoal Nganya with La Famiglia side mural, red trim and chrome grille.' },
  'sneaker-mania': { number:'003', name:'Sneaker Mania', title:'Sneaker Mania edition', accent:'#f36113', palette:sneakerPalette, file:'Isuzu-NQR81-Nganya-33-Sneaker-Mania.glb', image:'sneaker-mania/reference.jpg', alt:'Uploaded Sneaker Mania livery sheet with orange front, sneaker collage on the blue sides and roof, and the rear wordmark.' },
  'bushido-x': { number:'004', name:'Bushido X', title:'Bushido X edition', accent:'#c76a39', palette:[['#191d32','Midnight navy'],['#9be326','Acid green'],['#e44fa4','Graffiti pink'],['#c76a39','Copper']], file:'Isuzu-NQR81-Nganya-33-Bushido-X.glb', image:'bushido-x/reference.jpg', alt:'Uploaded Bushido X livery sheet with neon graffiti, koi, fox masks, and a red sneaker-patterned roof.' },
  'ras-throne': { number:'005', name:'Ra’s Throne', title:'Pharaoh · Ra’s Throne', accent:'#a77b40', palette:[['#17222d','Midnight'],['#152c65','Cobalt'],['#e1b66a','Gold']], file:'Isuzu-NQR81-Nganya-33-Ras-Throne.glb', image:'ras-throne/reference.jpg', alt:'Ra’s Throne livery sheet with a gold winged-sun grille, cobalt pyramids, and gold Egyptian artwork.' },
  'valkyrie-99': { number:'006', name:'Valkyrie 99', title:'Valkyrie 99 · Apex edition', accent:'#f57b24', palette:[['#232529','Graphite'],['#f57b24','Apex orange'],['#f0e9dd','Off-white']], file:'Isuzu-NQR81-Nganya-33-Valkyrie-99.glb', image:'valkyrie-99/reference.jpg', alt:'Uploaded Valkyrie 99 livery sheet with split front intakes, engine blueprints, orange and black race graphics, and a numbered rear wing.' },
  'magma-foundry': { number:'007', name:'Magma Foundry 777', title:'Magma Foundry 777 · Iron & Fire', accent:'#e87031', palette:[['#514d49','Dark iron'],['#82533c','Oxidized copper'],['#ff8730','Molten orange']], file:'Isuzu-NQR81-Nganya-33-Magma-Foundry-777.glb', image:'magma-foundry/reference.jpg', alt:'Magma Foundry 777 in a workshop, with riveted copper panels, a glowing furnace grille and caged round headlights.' },
} as const
type Edition = keyof typeof editions
const editionGroups = [
  {label:'Models', ids:['original','corleone','sneaker-mania','bushido-x']},
  {label:'Level 2', ids:['ras-throne','valkyrie-99','magma-foundry']},
  {label:'Fleet', ids:['crestline']},
] as const satisfies readonly {label:string,ids:readonly Edition[]}[]
const interiorViews = [
  { id: 'cutaway', label: 'Cutaway' },
  { id: 'cabin', label: 'Aisle' },
  { id: 'audio', label: 'Rear subs' },
  { id: 'cockpit', label: 'Cockpit' },
] as const
type InteriorView = typeof interiorViews[number]['id']
type DetailView = Exclude<InteriorView, 'cutaway'>
const detailCameras = {
  cabin: { eye: [3.19,1.984,0], target: [-1.94,1.955,0], lens: 65 },
  audio: { eye: [1.35,2.2,0], target: [3.37,2.306,0], lens: 53 },
  cockpit: { eye: [-2.15,2.08,.31], target: [-3.20,2.015,-.073], lens: 60 },
} as const
const rearAudioCamera = { eye:[2.18,1.81,0], target:[3.20,1.84,0], lens:83 } as const
const crestlineCameras = {
  cabin: {eye:[3.14,2.03,0],target:[-1.31,1.78,0],lens:65},
  audio: {eye:[1.32,2.12,0],target:[3.58,1.83,0],lens:60},
  cockpit: {eye:[-2.04,1.92,.46],target:[-3.47,1.55,-.24],lens:59},
} as const
const crestlineRequested = () => new URLSearchParams(window.location.search).get('vehicle') === 'crestline'

const Label = ({ children }: { children: React.ReactNode }) =>
  <span className="font-mono text-xs font-semibold tracking-[.15em] uppercase">{children}</span>

function SeatPlan() {
  return <div className="absolute inset-0 grid content-center gap-3 px-5 text-center text-sm font-semibold text-[#304663]">
    <svg viewBox="-4.75 -1.38 9.5 2.76" className="mx-auto w-full max-w-[720px]" role="img" aria-label="Top-down plan: 33 passenger seats plus the right-hand driver, center aisle, and left stairwell.">
      <rect x="-4.58" y="-1.14" width="9.16" height="2.28" rx=".23" fill="#f9fbff" stroke="#6b809d" strokeWidth=".038"/>
      <path d="M-2.48 0h6.24" stroke="#8295b1" strokeWidth=".026" strokeDasharray=".13 .09"/>
      <path d="M-1.35 1.14h.9v-.54h-.9zM-1.35 .78h.9M-1.35 .96h.9" fill="none" stroke="#597394" strokeWidth=".032"/>
      <rect x="-3.53" y="-.90" width=".44" height=".48" rx=".08" fill="#101827"/>
      <text x="-3.31" y="-.655" fontSize=".17" textAnchor="middle" dominantBaseline="central" fill="white">D</text>
      {passengerSeats.map(({x,z},i) => <g key={i}>
        <rect x={x-.225} y={z-.19} width=".45" height=".38" rx=".068" fill="#1943bf"/>
        <text x={x} y={z} textAnchor="middle" dominantBaseline="central" fontSize=".18" fill="white">{i+1}</text>
      </g>)}
    </svg>
    <p>Seating plan · WebGL unavailable</p>
  </div>
}

function App() {
  const [mode, setMode] = useState<'vip' | 'render' | 'model' | 'interior'>(() => crestlineRequested() ? 'model' : 'vip')
  const [edition, setEdition] = useState<Edition>(() => crestlineRequested() ? 'crestline' : 'original')
  const [loadingEdition, setLoadingEdition] = useState<Edition | null>(null)
  const [view, setView] = useState(0)
  const [interiorView, setInteriorView] = useState<InteriorView>('cabin')
  const detailRef = useRef<DetailView | null>(null)
  const [openDoors, setOpenDoors] = useState(doors.map(() => false))
  const doorProgress = useRef(doors.map(() => 0))
  const [expanded, setExpanded] = useState(false)
  const [failed, setFailed] = useState(false)
  const [failedImages, setFailedImages] = useState<Partial<Record<Edition,boolean>>>({})
  const [vipImageFailed, setVipImageFailed] = useState(false)
  const [foundrySheet, setFoundrySheet] = useState(false)
  const [foundrySheetFailed, setFoundrySheetFailed] = useState(false)
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [notice, setNotice] = useState('')
  const [exporting, setExporting] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const screenButton = useRef<HTMLButtonElement>(null)
  const canvas = useRef<HTMLDivElement>(null)
  const model = useRef<T.Group | null>(null)
  const assets = useRef<Partial<Record<Edition,T.Group>>>({})
  const sceneRef = useRef<T.Scene | null>(null)
  const rig = useRef<{ controls: OrbitControls; camera: T.PerspectiveCamera } | null>(null)
  const invalidate = useRef(() => {})
  const isModelView = mode === 'model' || mode === 'interior'
  const activeEdition = editions[edition]
  const isCrestline = edition === 'crestline'
  const cabinFinish = edition === 'crestline' ? {name:'Crestline Express',detail:'Navy cloth with light gray headrests and a charcoal aisle'} : cabinFinishes[edition]
  const isPharaoh = edition === 'ras-throne'
  const isValkyrie = edition === 'valkyrie-99'
  const isFoundry = edition === 'magma-foundry'
  const isLevelTwo = isPharaoh || isValkyrie || isFoundry
  const isReference = edition !== 'original'
  const showFoundrySheet = isFoundry && foundrySheet
  const exteriorImageFailed = showFoundrySheet ? foundrySheetFailed : failedImages[edition]

  // ── Vehicle & game loop ────────────────────────────────────────────
  const [game, setGame] = useState<{
    lap: number
    checkpoint: number
    raceState: 'running' | 'finished' | 'reset'
    position: THREE.Vector3
    velocity: THREE.Vector3
    angularVelocity: THREE.Vector3
    finishLineCrossed: boolean
  }>({ lap: 1, checkpoint: 0, raceState: 'running', position: new THREE.Vector3(), velocity: new THREE.Vector3(), angularVelocity: new THREE.Vector3(), finishLineCrossed: false })

  // Vehicle state with GLB model support
  const vehicle = useRef<{
    mesh: T.Group
    chassisBody: T.Mesh | null
    frontWheel: T.Mesh | null
    rearWheel: T.Mesh | null
    steer: number
    motorForce: number
    brake: boolean
    lastLapTime: number
    currentLapStart: number
    lapsCompleted: number
    checkpointsPassed: number
    // GLB model data
    glbChassisName: string
    glbWheelNames: string[]
  }>({ mesh: assets.current?.original ?? assets.current?.crestline ?? assets.current?.corleone ?? assets.current?.original!, chassisBody: null, frontWheel: null, rearWheel: null, steer: 0, motorForce: 0, brake: false, lastLapTime: 0, currentLapStart: performance.now(), lapsCompleted: 0, checkpointsPassed: 0, glbChassisName: '', glbWheelNames: [] })

  // GLB car model loader
  const loadedGlb = useRef<{ chassis: T.Mesh; frontWheel: T.Mesh; rearWheel: T.Mesh } | null>(null)

  // Load nganya GLB car model and traverse scene graph
  useEffect(() => {
    if (!model.current) return

    const loader = new GLTFLoader()
    // Load from the public Assets/Nganyas folder
    const modelPath = '/nganya-crestline-project/public/Isuzu-NQR81-Nganya-33.glb'

    loader.load(
      modelPath,
      (gltf) => {
        const root = gltf.scene
        model.current.add(root)

        // Traverse scene graph to find chassis and wheels
        root.traverse((node: T.Object3D) => {
          // Look for chassis body (typically a large mesh with specific names)
          if (node.isMesh) {
            const name = (node as T.Mesh).name?.toLowerCase() || ''
            // Common chassis/body name patterns
            if (
              name.includes('chassis') ||
              name.includes('body') ||
              name.includes('frame') ||
              name.includes('frame_body') ||
              (name.includes('isuzu') && !name.includes('wheel'))
            ) {
              ;(vehicle.current as any).chassisBody = node as T.Mesh
              vehicle.current.glbChassisName = node.name || 'chassis'
              console.log('🔍 Found chassis body:', node.name)
            }

            // Look for wheel nodes
            if (name.includes('wheel') || name.includes('tire') || name.includes('rim')) {
              const wheelData: any = { mesh: node as T.Mesh, name: node.name || 'wheel' }
              // Classify as front or rear based on position
              const pos = node.position
              if (pos.x > 0) {
                ;(vehicle.current as any).rearWheel = node as T.Mesh
                wheelData.isRear = true
              } else {
                ;(vehicle.current as any).frontWheel = node as T.Mesh
                wheelData.isFront = true
              }
              vehicle.current.glbWheelNames.push(node.name || 'wheel')
              console.log('🔍 Found wheel:', node.name, 'position.x:', pos.x)
            }
          }
        })

        // Store the loaded GLB for reference
        loadedGlb.current = {
          chassis: vehicle.current.chassisBody || new T.Mesh(new T.BoxGeometry(1, 1, 1)),
          frontWheel: vehicle.current.frontWheel || new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.5)),
          rearWheel: vehicle.current.rearWheel || new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.5)),
        }

        console.log('📦 GLB model loaded successfully')
        console.log('Chassis:', vehicle.current.glbChassisName)
        console.log('Wheels:', vehicle.current.glbWheelNames)
      },
      (xhr) => {
        console.log('Loading GLB: ' + (xhr.loaded / xhr.total * 100) + '% loaded')
      },
      (error) => {
        console.error('Error loading GLB:', error)
        // Fallback: create simple placeholder meshes
        vehicle.current.chassisBody = new T.Mesh(new T.BoxGeometry(2, 1, 3), new T.MeshStandardMaterial({ color: 0x555555 }))
        vehicle.current.frontWheel = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 1), new T.MeshStandardMaterial({ color: 0x333333 }))
        vehicle.current.rearWheel = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 1), new T.MeshStandardMaterial({ color: 0x333333 }))
        vehicle.current.glbChassisName = 'placeholder-chassis'
        vehicle.current.glbWheelNames = ['placeholder-front', 'placeholder-rear']
      }
    )
  }, [model.current])

  // Simple physics constants

  // Track checkpoints (from LEVEL)
  const checkpoints = useRef(LEVEL.checkpoints || [
    { x: 4, y: 1.5, name: 'START' },
    { x: 82, y: 6.5, name: 'RELAY ROW' },
    { x: 188, y: 7.5, name: 'SPIRE DISTRICT' },
  ])

  // Simple physics constants
  const MAX_SPEED = 30
  const ACCELERATION = 20
  const BRAKE_DECEL = 15
  const TURN_SPEED = 2.5
  const CHECKPOINT_RADIUS = 8

  // Input state
  const keys = { accelerate: false, brake: false, left: false, right: false }

  // Start/stop race
  const startRace = () => {
    setGame(prev => ({
      ...prev,
      raceState: 'running',
      lap: 1,
      checkpoint: 0,
      checkpointsPassed: 0,
      currentLapStart: performance.now(),
      finishLineCrossed: false,
    }))
  }

  const resetRace = () => {
    setGame(prev => ({
      ...prev,
      raceState: 'reset',
      lap: 1,
      checkpoint: 0,
      checkpointsPassed: 0,
      currentLapStart: performance.now(),
      finishLineCrossed: false,
    }))
  }

  // Checkpoint logic
  const updateCheckpoints = () => {
    if (game.raceState !== 'running') return
    const cp = checkpoints.current[game.checkpoint]
    if (!cp) return

    const dist = Math.hypot(
      vehicle.current.mesh.position.x - cp.x,
      vehicle.current.mesh.position.y - cp.y
    )

    if (dist < CHECKPOINT_RADIUS) {
      game.checkpoint++
      game.checkpointsPassed++

      // Lap completed - cross the finish line (last checkpoint is near finish)
      if (game.checkpoint >= checkpoints.current.length - 1) {
        game.lap++
        game.checkpoint = 0
        game.checkpointsPassed = 0
        game.currentLapStart = performance.now()
        // Check if race is complete (e.g., 3 laps)
        if (game.lap >= 3) {
          game.raceState = 'finished'
          game.finishLineCrossed = true
        }
      }
      setGame(prev => ({ ...prev, checkpoint: game.checkpoint }))
    }
  }

  // Physics step
  const stepPhysics = (dt: number) => {
    if (game.raceState !== 'running') return

    const vehicleRef = vehicle.current
    const pos = vehicleRef.mesh.position
    const forward = new THREE.Vector3(0, 0, 1)
    forward.applyQuaternion(vehicleRef.mesh.quaternion)
    const right = new THREE.Vector3(1, 0, 0)
    right.applyQuaternion(vehicleRef.mesh.quaternion)

    // Motor force
    if (keys.accelerate) {
      vehicleRef.motorForce = Math.min(vehicleRef.motorForce + ACCELERATION * dt, MAX_SPEED)
    } else if (keys.brake) {
      vehicleRef.motorForce = Math.max(vehicleRef.motorForce - BRAKE_DECEL * dt, -MAX_SPEED * 0.5)
    } else {
      // Drag / coasting
      vehicleRef.motorForce *= 0.98
    }

    // Apply motor force to rear wheel (simplified)
    if (vehicleRef.rearWheel) {
      const wheelForward = new THREE.Vector3(0, 0, 1)
      wheelForward.applyQuaternion(vehicleRef.rearWheel.quaternion)
      vehicleRef.mesh.position.add(wheelForward.multiplyScalar(vehicleRef.motorForce * dt))
    }

    // Steering
    if (keys.left) {
      vehicleRef.steer = Math.max(vehicleRef.steer - TURN_SPEED * dt, -0.5)
    } else if (keys.right) {
      vehicleRef.steer = Math.min(vehicleRef.steer + TURN_SPEED * dt, 0.5)
    } else {
      // Auto-center steering
      vehicleRef.steer *= 0.9
    }

     // Apply steering to front wheels
    if (vehicleRef.frontWheel) {
      vehicleRef.frontWheel.rotation.z = vehicleRef.steer
    }
    if (vehicleRef.chassisBody) {
      vehicleRef.chassisBody.rotation.z = vehicleRef.steer * 0.3
    }

    // Calibrate steering based on wheel positions
    const wheelBase = 1.5 // Default wheelbase
    if (vehicleRef.frontWheel && vehicleRef.rearWheel) {
      const frontPos = new THREE.Vector3()
      const rearPos = new THREE.Vector3()
      vehicleRef.frontWheel.getWorldPosition(frontPos)
      vehicleRef.rearWheel.getWorldPosition(rearPos)
      wheelBase = Math.hypot(frontPos.x - rearPos.x, frontPos.y - rearPos.y)
    }

    // Steering with wheelbase calibration
    if (keys.left) {
      vehicleRef.steer = Math.max(vehicleRef.steer - TURN_SPEED * dt * (wheelBase / 2), -0.5)
    } else if (keys.right) {
      vehicleRef.steer = Math.min(vehicleRef.steer + TURN_SPEED * dt * (wheelBase / 2), 0.5)
    } else {
      // Auto-center steering with calibration
      vehicleRef.steer *= 0.95
    }

    // Update velocity based on motor force and drag
    const speed = Math.abs(vehicleRef.motorForce)
    vehicleRef.mesh.position.x += Math.sin(vehicleRef.mesh.rotation.z) * speed * dt
    vehicleRef.mesh.position.y += Math.cos(vehicleRef.mesh.rotation.z) * speed * dt * 0.5

    // Update checkpoint logic
    updateCheckpoints()

    // ── Smooth camera follow ─────────────────────────────────────────
    const targetX = pos.x + vehicleRef.velocity.x * 0.15
    const targetY = pos.y + 3
    const k = 1 - Math.exp(-6.0 * dt)
    camera.position.x += (targetX - camera.position.x) * k
    camera.position.y += (targetY - camera.position.y) * k * 0.8

    const targetZ = 15 + Math.min(Math.abs(vehicleRef.motorForce) * 0.2, 3.0)
    camera.position.z += (targetZ - camera.position.z) * k

    // Wrap position if going too far (track boundaries)
    if (pos.x > 250) pos.x = -250
    if (pos.x < -250) pos.x = 250
  }

  // Keyboard handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.accelerate = true
      if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.brake = true
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true
      if (e.code === 'KeyR') resetRace()
      if (e.code === 'KeyF') {
        // Flip recovery - invert position and rotation
        vehicle.current.mesh.position.y = 2
        vehicle.current.mesh.rotation.z = 0
        vehicle.current.steer = 0
        vehicle.current.motorForce = 0
      }
    }
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.accelerate = false
      if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.brake = false
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false
    }
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [])

 // Game loop / render tick
  useEffect(() => {
    let animationId: number
    const clock = new THREE.Clock()

    // Post-processing setup with bloom
    const composer = new THREE.EffectComposer(renderer)
    composer.addPass(new THREE.RenderPass(sceneRef.current, camera))
    const bloomPass = new THREE.UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.8,   // strength
      0.4,   // radius
      0.3    // threshold
    )
    composer.addPass(bloomPass)
    composer.addPass(new THREE.OutputPass())

    const tick = () => {
      const dt = Math.min(clock.getDelta(), 0.05)
      stepPhysics(dt)

      // Update AI rival cars
      aiRivals.current.forEach(rival => {
        if (!rival.userData) return
        const { profile, targetCheckpoint, speed, braking, aiState } = rival.userData
        const checkpoints = checkpoints.current

        // Move rival toward next checkpoint
        if (targetCheckpoint < checkpoints.length) {
          const cp = checkpoints[targetCheckpoint]
          const dx = cp.x - rival.position.x
          const dy = cp.y - rival.position.y
          const dist = Math.hypot(dx, dy)

          if (dist > 1) {
            // Normalized direction
            const nx = (dx / dist) * speed * dt
            const ny = (dy / dist) * speed * dt * 0.5
            rival.position.x += nx
            rival.position.y += ny
          } else {
            // Arrive at checkpoint, move to next
            rival.userData.targetCheckpoint = Math.min(
              targetCheckpoint + 1,
              checkpoints.length - 1
            )
          }
        }

        // AI braking behavior based on profile
        if (aiState === 'racing' && Math.random() < profile.braking * dt) {
          rival.userData.brakingTimer = (rival.userData.brakingTimer || 0) + dt
          if (rival.userData.brakingTimer > 1) {
            // Apply reverse force (brake)
            rival.userData.motorForce = -rival.userData.speed * 0.5
            rival.userData.aiState = 'braking'
          }
        }

        // Update wheel rotation
        if (rival.children && rival.children.length > 0) {
          const wheels = rival.children.filter(c => c.isMesh && (c.name?.includes('wheel') || c.name?.includes('tire')))
          wheels.forEach(wheel => {
            wheel.rotation.z += 0.5 * dt * (rival.userData.motorForce || 0)
          })
        }
      })

      // Render with post-processing
      composer.render()

      animationId = requestAnimationFrame(tick)
    }

    animationId = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(animationId)
      composer.dispose()
    }
  }, [camera, model, renderer, sceneRef])

  // AI rivals system
  const aiRivals = useRef<any[]>([])
  useEffect(() => {
    // Define rival profiles with different driving behaviors
    const rivalProfiles = [
      { name: 'Speedy', color: 0xffa500, braking: 0.3, speedMultiplier: 1.5, description: 'Aggressive straightaway speed' },
      { name: 'Cautious', color: 0x1e90ff, braking: 0.8, speedMultiplier: 0.8, description: 'Early braking, conservative' },
      { name: 'Racer', color: 0xdc143c, braking: 0.5, speedMultiplier: 1.3, description: 'Balanced performance' },
      { name: 'Drifter', color: 0x9370db, braking: 0.4, speedMultiplier: 1.2, description: 'Later braking, cornering focus' },
    ]

    const checkpoints = checkpoints.current
    const numRivals = 3

    // Create AI rival cars at positions along the track
    for (let i = 0; i < numRivals; i++) {
      const profile = rivalProfiles[i % rivalProfiles.length]
      const cpIndex = i % (checkpoints.length - 1)
      const cp = checkpoints[cpIndex]
      const nextCp = checkpoints[cpIndex + 1]

      // Create a simple rival car mesh (placeholder - would use GLB model)
      const rivalCar = new T.Group()

      // Chassis
      const chassis = new T.Mesh(
        new T.BoxGeometry(1.8, 1, 3),
        new T.MeshStandardMaterial({ color: profile.color, metalness: 0.6, roughness: 0.4 })
      )
      chassis.position.y = 0.6
      rivalCar.add(chassis)

      // Front wheel
      const frontWheel = new T.Mesh(
        new T.CylinderGeometry(0.5, 0.5, 1),
        new T.MeshStandardMaterial({ color: 0x333333 })
      )
      frontWheel.position.set(-0.8, 0.5, 0.5)
      frontWheel.rotation.z = 0
      rivalCar.add(frontWheel)

      // Rear wheel
      const rearWheel = new T.Mesh(
        new T.CylinderGeometry(0.5, 0.5, 1),
        new T.MeshStandardMaterial({ color: 0x333333 })
      )
      rearWheel.position.set(0.8, 0.5, 0.5)
      rearWheel.rotation.z = 0
      rivalCar.add(rearWheel)

      // Position rival on track
      rivalCar.position.set(cp.x + (Math.random() - 0.5) * 5, cp.y, 0)
      rivalCar.userData = {
        profile,
        targetCheckpoint: cpIndex + 1,
        speed: profile.speedMultiplier,
        braking: profile.braking,
        aiState: 'racing',
        timer: 0
      }

      // Add to scene
      sceneRef.current.add(rivalCar)
      aiRivals.current.push(rivalCar)
    }

    // Cleanup on unmount
    return () => {
      aiRivals.current.forEach(rival => sceneRef.current?.remove(rival))
      aiRivals.current = []
    }
  }, [sceneRef, checkpoints, game.raceState])

  // Guidance towers at track turn exits
  const guidanceTowers = useRef<T.Group | null>(null)
  useEffect(() => {
    if (!sceneRef.current || !model.current) return
    const checkpoints = LEVEL.checkpoints || [
      { x: 4, y: 1.5, name: 'START' },
      { x: 82, y: 6.5, name: 'RELAY ROW' },
      { x: 188, y: 7.5, name: 'SPIRE DISTRICT' },
    ]
    const group = new T.Group()
    checkpoints.forEach((cp, i) => {
      const tower = new T.Mesh(
        new T.ConeGeometry(0.5, 2, 8),
        new T.MeshStandardMaterial({ color: 0xff0000, emissive: 0xff0000, emissiveIntensity: 0.5 })
      )
      tower.position.set(cp.x, cp.y + 1, 0)
      tower.rotation.x = -Math.PI / 2
      tower.userData.checkpointIndex = i
      group.add(tower)
      // Add a light at the top
      const light = new T.PointLight(0xffa500, 2, 4)
      light.position.set(0, 1.5, 0)
      tower.add(light)
    })
    group.visible = game.raceState === 'running'
    sceneRef.current.add(group)
    guidanceTowers.current = group
    // Update visibility when race state changes
    const updateVis = () => {
      if (guidanceTowers.current) guidanceTowers.current.visible = game.raceState === 'running'
    }
    return () => {
      sceneRef.current?.remove(guidanceTowers.current!)
      guidanceTowers.current = null
    }
  }, [sceneRef, model, game.raceState])

  // Track centerline and road markings
  const trackCenterline = useRef<T.Group | null>(null)
  useEffect(() => {
    if (!sceneRef.current || checkpoints.current.length < 2) return
    const group = new T.Group()
    const cps = checkpoints.current
    // Create centerline segments between checkpoints
    for (let i = 0; i < cps.length - 1; i++) {
      const start = cps[i]
      const end = cps[i + 1]
      const midX = (start.x + end.x) / 2
      const midY = (start.y + end.y) / 2
      // Calculate direction
      const dx = end.x - start.x
      const dy = end.y - start.y
      const length = Math.sqrt(dx * dx + dy * dy)
      // Create centerline segment (a thin box)
      const segment = new T.Mesh(
        new T.BoxGeometry(length > 0 ? length : 1, 0.1, 0.2),
        new T.MeshStandardMaterial({ color: 0xffffff })
      )
      segment.position.set(midX, midY, 0)
      // Rotate to face the direction
      const angle = Math.atan2(dy, dx)
      segment.rotation.z = angle
      group.add(segment)
      // Add dashed effect by creating multiple segments
      if (i % 2 === 0) {
        // Add side markers (small cones)
        const leftMarker = new T.Mesh(
          new T.ConeGeometry(0.3, 0.8, 6),
          new T.MeshStandardMaterial({ color: 0xffffff })
        )
        leftMarker.position.set(start.x - dx * 0.1, start.y - dy * 0.1, 0)
        leftMarker.rotation.z = angle + Math.PI / 2
        group.add(leftMarker)

        const rightMarker = new T.Mesh(
          new T.ConeGeometry(0.3, 0.8, 6),
          new T.MeshStandardMaterial({ color: 0xffffff })
        )
        rightMarker.position.set(start.x + dx * 0.1, start.y + dy * 0.1, 0)
        rightMarker.rotation.z = angle - Math.PI / 2
        group.add(rightMarker)
      }
    }
    // Add finish line marker at the end
    const finishCp = cps[cps.length - 1]
    if (finishCp) {
      const finishMarker = new T.Mesh(
        new T.BoxGeometry(8, 0.2, 0.5),
        new T.MeshStandardMaterial({ color: 0xff0000 })
      )
      finishMarker.position.set(finishCp.x, finishCp.y + 0.1, 0)
      group.add(finishMarker)
    }
    group.visible = game.raceState === 'running'
    sceneRef.current.add(group)
    trackCenterline.current = group
    // Update visibility when race state changes
    const updateVis = () => {
      if (trackCenterline.current) trackCenterline.current.visible = game.raceState === 'running'
    }
    return () => {
      sceneRef.current?.remove(trackCenterline.current!)
      trackCenterline.current = null
    }
  }, [sceneRef, checkpoints, game.raceState])

  // Expose test results for playtesting

  // Test: Force skip a checkpoint (jump ahead)
  const testSkipCheckpoint = () => {
    if (game.raceState !== 'running') return
    // Skip to next checkpoint without passing through geometry
    const currentCp = checkpoints.current[game.checkpoint]
    const nextCp = checkpoints.current[Math.min(game.checkpoint + 1, checkpoints.current.length - 1)]

    if (currentCp && nextCp) {
      // Instantly move position to next checkpoint area
      vehicle.current.mesh.position.x = nextCp.x
      vehicle.current.mesh.position.y = nextCp.y
      game.checkpoint = Math.min(game.checkpoint + 1, checkpoints.current.length - 1)
      game.checkpointsPassed++
      setGame(prev => ({ ...prev, checkpoint: game.checkpoint, checkpointsPassed: game.checkpointsPassed }))
      console.log('🧪 Anti-cheat: checkpoint skip test executed')
    }
  }

  // Test: Finish line crossed backward (reverse across finish)
  const testBackwardFinish = () => {
    if (game.raceState !== 'running') return
    // Simulate crossing finish line in reverse direction
    const finishCp = checkpoints.current[checkpoints.current.length - 1]
    if (finishCp) {
      // Position at finish but with negative velocity (backward)
      vehicle.current.mesh.position.x = finishCp.x
      vehicle.current.mesh.position.y = finishCp.y
      // Set velocity backward to simulate anti-cheat detection
      game.finishLineCrossed = true
      if (game.lap < 3) {
        game.lap++
        game.checkpoint = 0
        game.checkpointsPassed = 0
        game.currentLapStart = performance.now()
      }
      setGame(prev => ({ ...prev, finishLineCrossed: game.finishLineCrossed, lap: game.lap }))
      console.log('🧪 Anti-cheat: backward finish test executed')
    }
  }

  // Test: Mid-lap restart (reset at arbitrary checkpoint)
  const testMidLapRestart = () => {
    if (game.raceState !== 'running') return
    // Reset race state at current checkpoint
    game.checkpoint = 0
    game.checkpointsPassed = 0
    game.lap = 1
    game.raceState = 'running'
    game.finishLineCrossed = false
    vehicle.current.mesh.position.x = checkpoints.current[0].x
    vehicle.current.mesh.position.y = checkpoints.current[0].y + 2
    vehicle.current.motorForce = 0
    vehicle.current.steer = 0
    game.currentLapStart = performance.now()
    setGame(prev => ({ ...prev, checkpoint: 0, checkpointsPassed: 0, lap: 1, raceState: 'running' }))
    console.log('🧪 Anti-cheat: mid-lap restart test executed')
  }

  // Run all anti-cheat tests automatically after delays
  useEffect(() => {
    if (!antiCheatTests.current.testCheckpointSkip) {
      antiCheatTests.current.testCheckpointSkip = true
      setTimeout(testSkipCheckpoint, 1000)
    }
    if (!antiCheatTests.current.testBackwardFinish) {
      antiCheatTests.current.testBackwardFinish = true
      setTimeout(testBackwardFinish, 2000)
    }
    if (!antiCheatTests.current.testMidLapRestart) {
      antiCheatTests.current.testMidLapRestart = true
      setTimeout(testMidLapRestart, 3000)
    }
  }, [])

// Expose game state for playtesting
  window.__game = {
    get lap() { return game.lap; },
    get raceState() { return game.raceState; },
    get checkpointsPassed() { return game.checkpointsPassed; },
    get finishLineCrossed() { return game.finishLineCrossed; },
    startRace,
    resetRace,
    testSkipCheckpoint,
    testBackwardFinish,
    testMidLapRestart,
  }

  useEffect(() => {
    model.current?.traverse(node => {
      if (node.userData.cutawayRoof) node.visible = mode !== 'interior' || interiorView !== 'cutaway'
      if (node.userData.rearAudioForeground) node.visible = mode !== 'interior' || interiorView !== 'audio'
    })
    if (mode === 'model' || mode === 'interior') invalidate.current()
  }, [edition, mode, interiorView])

  useEffect(() => {
    const asset = model.current
    if (mode !== 'interior' || interiorView !== 'cabin' || !asset || failed || !playing || exporting || edition === 'crestline') return
    const timer = window.setInterval(() => {
      if (document.hidden) return
      updateCabinVisuals(asset,performance.now()/1000)
      invalidate.current()
    }, 83)
    return () => window.clearInterval(timer)
  }, [edition,mode,interiorView,playing,failed,exporting])

  useEffect(() => {
    const asset = model.current
    if (!asset) return
    const from = [...doorProgress.current]
    const to = openDoors.map(open => open ? 1 : 0)
    if (from.every((p,i) => p === to[i])) return
    let frame = 0
    const start = performance.now()
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const update = (now: number) => {
      const t = reduce ? 1 : T.MathUtils.clamp((now-start)/560,0,1)
      doorProgress.current = from.map((p,i) => T.MathUtils.lerp(p,to[i],t*t*(3-2*t)))
      const pose = edition === 'crestline' ? poseCrestlineDoors : poseDoors
      pose(asset,doorProgress.current)
      invalidate.current()
      if (t < 1) frame = requestAnimationFrame(update)
    }
    if (reduce) update(start)
    else frame = requestAnimationFrame(update)
    return () => cancelAnimationFrame(frame)
  }, [edition,openDoors])

  useEffect(() => {
    const onChange = () => {
      setExpanded(document.fullscreenElement === panel.current)
      if (!document.fullscreenElement) screenButton.current?.focus()
    }
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  function position(index: number) {
    detailRef.current = null
    if (!rig.current) return
    const { camera, controls } = rig.current
    const [x, y, z] = views[index].position
    controls.target.set(0,1.62,0)
    controls.enabled = true
    controls.minDistance = 5
    controls.maxPolarAngle = Math.PI*.57
    camera.fov = camera.aspect < 1.35 ? 48 : 37
    camera.updateProjectionMatrix()
    camera.position.set(x, y, z)
    if (canvas.current && canvas.current.clientWidth < 530) {
      camera.position.sub(controls.target).multiplyScalar(1.27).add(controls.target)
    }
    controls.update()
    invalidate.current()
  }
  function selectView(index: number) {
    setView(index); setMode('model'); position(index)
  }
  async function selectEdition(next: Edition) {
    if (next === edition || loadingEdition || exporting) return
    setNotice('')
    if (!assets.current[next] && !failed && (next === 'crestline' || next === 'original')) {
      assets.current[next] = next === 'crestline' ? buildCrestline() : buildBus()
    } else if (!assets.current[next] && next !== 'original' && next !== 'crestline' && !failed) {
      setLoadingEdition(next)
      try {
        const loader = new T.TextureLoader()
        const keys = next === 'corleone' ? corleoneDecals : next === 'ras-throne' ? pharaohDecals : roofedDecals
        const entries = await Promise.all(keys.map(async key => {
          const map = await loader.loadAsync(`${import.meta.env.BASE_URL}${next}/${key}.jpg`)
          map.colorSpace = T.SRGBColorSpace
          map.anisotropy = 8
          return [key,map] as const
        }))
        const maps = Object.fromEntries(entries)
        assets.current[next] = next === 'corleone' ? buildBus(maps as CorleoneMaps) : buildBus(undefined, maps as RoofedMaps, next)
      } catch {
        setNotice(`Couldn’t load ${editions[next].name}. Select it again to retry.`)
        return
      } finally {
        setLoadingEdition(null)
      }
    }
    const nextModel = assets.current[next]
    if (nextModel) {
      model.current?.removeFromParent()
      model.current = nextModel
      const pose = next === 'crestline' ? poseCrestlineDoors : poseDoors
      pose(nextModel,doorProgress.current)
      sceneRef.current?.add(nextModel)
    }
    setEdition(next)
    selectView(0)
  }
  function positionInterior(shot: InteriorView = interiorView) {
    detailRef.current = shot === 'cutaway' ? null : shot
    const r = rig.current
    if (!r) return
    if (shot !== 'cutaway') {
      const rearAudio = isLevelTwo && shot === 'audio'
      const { eye, target, lens } = rearAudio ? rearAudioCamera : (isCrestline ? crestlineCameras : detailCameras)[shot]
      const [ex,ey,ez] = eye, [tx,ty,tz] = target
      r.controls.enabled = false
      r.controls.minDistance = .1
      r.controls.maxPolarAngle = Math.PI*.72
      r.controls.target.set(tx,ty,tz)
      r.camera.position.set(ex,ey,ez)
      r.camera.fov = lens + (r.camera.aspect < 1.25 ? rearAudio ? 17 : 10 : 0)
      r.camera.updateProjectionMatrix()
      r.controls.update(); invalidate.current()
      return
    }
    r.controls.enabled = true
    r.controls.minDistance = 5
    r.camera.fov = r.camera.aspect < 1.35 ? 48 : 37
    r.camera.updateProjectionMatrix()
    r.controls.target.set(0,1.28,0)
    const distance = 4.48/(Math.tan(T.MathUtils.degToRad(r.camera.fov/2))*r.camera.aspect)
    r.controls.maxPolarAngle = Math.PI*.42
    r.camera.position.set(0,1.28+Math.max(7.3,distance),.13)
    r.controls.update()
    invalidate.current()
  }
  function inspectInterior(shot: InteriorView = interiorView) {
    setMode('interior'); setInteriorView(shot); positionInterior(shot)
  }
  function toggleDoor(index: number) {
    if (!isModelView || mode === 'model' && !openDoors[index] && view !== doors[index].view) selectView(doors[index].view)
    setOpenDoors(current => current.map((open,i) => i === index ? !open : open))
  }
  function toggleAllDoors() {
    const next = !openDoors.every(Boolean)
    if (!isModelView || mode === 'model' && next) selectView(0)
    setOpenDoors(doors.map(() => next))
  }
  function zoom(factor: number) {
    const r = rig.current
    if (!r) return
    if (detailRef.current) {
      r.camera.fov = T.MathUtils.clamp(r.camera.fov * factor,33,isLevelTwo && detailRef.current === 'audio' ? 108 : 83)
      r.camera.updateProjectionMatrix(); invalidate.current()
      return
    }
    const delta = r.camera.position.clone().sub(r.controls.target)
    delta.setLength(Math.max(5, Math.min(34, delta.length() * factor)))
    r.camera.position.copy(r.controls.target).add(delta)
    r.controls.update(); invalidate.current()
  }
  async function toggleScreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await panel.current?.requestFullscreen()
    } catch {
      setNotice('Full screen is unavailable in this preview.')
    }
  }
  async function download() {
    if (exporting) return
    setExporting(true); setNotice('')
    try {
      const asset = model.current ?? buildBus()
      model.current = asset
      const exportModel = asset.clone()
      exportModel.traverse(node => { if (node.userData.cutawayRoof) node.visible = true })
      poseDoors(exportModel,doors.map(() => 0))
      const buffer = await new GLTFExporter().parseAsync(exportModel, { binary: true, maxTextureSize: 2048, animations: doorClips() })
      if (!(buffer instanceof ArrayBuffer)) throw new Error('Invalid GLB')
      const url = URL.createObjectURL(new Blob([buffer], { type: 'model/gltf-binary' }))
      const a = document.createElement('a')
      a.href = url; a.download = 'Isuzu-NQR81-Nganya-33.glb'
      document.body.append(a); a.click(); a.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 5000)
      setNotice('GLB export ready.')
    } catch {
      setNotice('Could not export the GLB. Please try again.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f5f6f8] text-[#101827]">
      <header className="border-b border-[#dee3ec] bg-white">
        <div className="mx-auto flex h-[70px] max-w-[1512px] items-center justify-between px-5 sm:px-9 lg:px-12">
          <div className="flex items-center gap-3">
            <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#1746ee] text-white"><Icon name="cube" size={21}/></div>
            <span className="font-display text-[18px] font-bold tracking-[-.055em] sm:text-[21px]">Form<span className="text-[#1746ee]">/</span>Studio</span>
            <span className="ml-3 hidden border-l border-[#dce2eb] pl-5 text-sm font-semibold text-[#505e72] sm:inline">Vehicle studies</span>
          </div>
          <span className="flex items-center gap-2 rounded-full border border-[#dce3ed] px-3 py-1.5 text-xs font-bold text-[#3c4c62]"><span className="size-2 rounded-full" style={{background:activeEdition.accent}}/> Asset {activeEdition.number}</span>
        </div>
      </header>

      <main className="mx-auto max-w-[1512px] px-5 pb-6 sm:px-9 lg:px-12">
        <section className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 pb-7 pt-8 sm:pb-8 sm:pt-10">
          <div>
            <div className="mb-2.5 flex items-center gap-2.5 text-[#1642d2]"><span className="h-px w-6 bg-[#1c4df3]"/><Label>{isCrestline ? 'Fleet study' : 'Kenyan matatu series'} / {activeEdition.number}</Label></div>
            <h1 className="font-display text-[44px] font-bold leading-[.99] tracking-[-.068em] sm:text-[65px] xl:text-[76px]">Isuzu NQR 81<span className="text-[#1746ee]">.</span></h1>
            <p className="mt-3 text-[15px] font-medium text-[#47566b] sm:text-[17px]">{activeEdition.title} <span className="mx-1 text-[#60718a]">·</span> 33-seater long wheelbase</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {activeEdition.file ? <a href={`${import.meta.env.BASE_URL}${activeEdition.file}`} download={activeEdition.file} className="flex min-h-12 items-center gap-2.5 rounded-lg border border-[#c3cfea] bg-white px-4 text-sm font-bold text-[#143dcd] hover:bg-[#e9efff]">
              <Icon name="download" size={18}/>Download {activeEdition.name} GLB
            </a> : <button type="button" onClick={download} disabled={exporting || !!loadingEdition} className="flex min-h-12 items-center gap-2.5 rounded-lg border border-[#c3cfea] bg-white px-4 text-sm font-bold text-[#143dcd] transition-colors hover:bg-[#e9efff] disabled:cursor-wait">
              <Icon name="download" size={18}/>{exporting ? 'Exporting…' : 'Download GLB'}
            </button>}
            <a href={`${import.meta.env.BASE_URL}nganya-crestline-complete-project.zip`} download="nganya-crestline-complete-project.zip" className="flex min-h-12 items-center gap-2.5 rounded-lg bg-[#1746ee] px-4 text-sm font-bold text-white transition-colors hover:bg-[#1137c8]">
              <Icon name="download" size={18}/>Download complete project ZIP
            </a>
          </div>
        </section>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_304px] xl:grid-cols-[minmax(0,1fr)_322px]">
          <div className="min-w-0">
            <section ref={panel} aria-label="Bus viewer" className="flex flex-col overflow-hidden rounded-xl border border-[#dbe2ed] bg-white fullscreen:rounded-none">
              <div aria-busy={!!loadingEdition} className="divide-y divide-[#dce5f0] border-b border-[#dce5f0] bg-[#f7f9fd]">
                {editionGroups.map(({label,ids}) => <div key={label} role="group" aria-label={label} className="flex flex-wrap items-center gap-1.5 px-3 py-1 sm:px-4">
                  <span className="mr-1 text-[#344c69]"><Label>{label}</Label></span>
                  {ids.map(id => <button key={id} type="button" aria-pressed={edition === id} disabled={!!loadingEdition || exporting} onClick={() => selectEdition(id)} className={`min-h-11 rounded-md px-3 text-sm font-bold focus-visible:outline-2 focus-visible:outline-[#1746ee] disabled:cursor-wait ${edition === id ? 'bg-[#e5ecff] text-[#143dcd]' : 'text-[#536177] hover:bg-[#e9efff]'}`}>{editions[id].number.slice(1)} · {editions[id].name}</button>)}
                </div>)}
                {loadingEdition && <span role="status" className="px-2 text-sm font-medium text-[#47566b]">Loading {editions[loadingEdition].name}…</span>}
              </div>
              <div className="flex min-h-[58px] flex-wrap items-center justify-between gap-x-2 border-b border-[#dce5f0] px-2.5 sm:px-4">
                <div className="flex flex-wrap gap-1" aria-label="Viewer mode">
                  {([['vip','image','VIP render'],['interior','plan','Interior 3D'],['model','cube','Exterior 3D'],['render','image','Exterior render']] as const).filter(([id]) => isCrestline ? id === 'interior' || id === 'model' : !isLevelTwo || id !== 'vip').map(([id,icon,title]) => (
                    <button key={id} type="button" aria-pressed={mode === id} onClick={() => id === 'vip' || id === 'render' ? setMode(id) : id === 'interior' ? inspectInterior(failed ? 'cutaway' : interiorView) : selectView(view)} className={`flex min-h-11 items-center gap-1.5 rounded-md px-2 text-sm font-bold sm:gap-2 sm:px-3 ${mode === id ? 'bg-[#e9efff] text-[#143dcd]' : 'text-[#536177] hover:bg-[#f2f5fa]'}`}><span className="hidden sm:inline-flex"><Icon name={icon} size={17}/></span>{isReference && id === 'render' ? 'Exterior reference' : title}</button>
                  ))}
                </div>
                <button ref={screenButton} type="button" aria-label={expanded ? 'Exit full screen' : 'Full screen'} onClick={toggleScreen} className="grid size-11 place-items-center rounded-md text-[#45556d] hover:bg-[#eff3f9]"><Icon name={expanded ? 'close' : 'screen'} size={19}/></button>
              </div>
              {mode === 'interior' && <div role="group" aria-label="Interior viewpoints" className="flex flex-wrap gap-1 border-b border-[#dce5f0] bg-[#f7f9fd] px-3 py-1 sm:px-4">
                {interiorViews.map(({id,label}) => <button key={id} type="button" aria-pressed={id === interiorView} disabled={failed && id !== 'cutaway'} onClick={() => inspectInterior(id)} className={`min-h-11 rounded-md px-2.5 text-sm font-bold disabled:text-[#5d6880] ${id === interiorView ? 'bg-[#e5ecff] text-[#143dcd]' : 'text-[#536177] hover:bg-[#e9efff]'}`}>{id === 'audio' && isCrestline ? 'Rear cabin' : isLevelTwo && id === 'audio' ? 'Rear audio cutaway' : label}</button>)}
                {interiorView === 'cabin' && !failed && !isCrestline && <button type="button" onClick={() => setPlaying(p => !p)} className="ml-auto min-h-11 rounded-md px-2.5 text-sm font-bold text-[#143dcd] hover:bg-[#e9efff]">{playing ? 'Pause visuals' : 'Play visuals'}</button>}
              </div>}
              {isFoundry && (mode === 'render' || failed && mode === 'model') && <div role="group" aria-label="Magma Foundry reference images" className="flex gap-1 border-b border-[#dce5f0] bg-[#f7f9fd] px-3 py-1 sm:px-4">
                {([['Workshop concept',false],['Livery sheet',true]] as const).map(([label,sheet]) => <button key={label} type="button" aria-pressed={foundrySheet === sheet} onClick={() => setFoundrySheet(sheet)} className={`min-h-11 rounded-md px-2.5 text-sm font-bold ${foundrySheet === sheet ? 'bg-[#e5ecff] text-[#143dcd]' : 'text-[#536177] hover:bg-[#e9efff]'}`}>{label}</button>)}
              </div>}
              <div className={`relative isolate h-[310px] overflow-hidden sm:h-[clamp(380px,35vw,530px)] fullscreen:h-auto fullscreen:flex-1 ${mode === 'vip' || mode === 'interior' && interiorView !== 'cutaway' ? 'bg-[#080b1a]' : 'bg-[#e6edf7]'}`}>
                <div ref={canvas} role="region" aria-label={mode === 'interior' && interiorView !== 'cutaway' ? `${interiorView} inspection. Use plus or minus to zoom.` : 'Orbitable model. Use the arrow keys to rotate and plus or minus to zoom.'} tabIndex={isModelView && !failed ? 0 : -1} onKeyDown={(event) => {
                  if (event.key === '+' || event.key === '=') { event.preventDefault(); zoom(.86); return }
                  if (event.key === '-') { event.preventDefault(); zoom(1.16); return }
                  if (!event.key.startsWith('Arrow') || !rig.current || !rig.current.controls.enabled) return
                  event.preventDefault()
                  const { camera, controls } = rig.current
                  const spherical = new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target))
                  if (event.key === 'ArrowLeft') spherical.theta += .16
                  if (event.key === 'ArrowRight') spherical.theta -= .16
                  if (event.key === 'ArrowUp') spherical.phi -= .12
                  if (event.key === 'ArrowDown') spherical.phi += .12
                  spherical.phi = T.MathUtils.clamp(spherical.phi, .08, controls.maxPolarAngle)
                  camera.position.setFromSpherical(spherical).add(controls.target)
                  controls.update(); invalidate.current()
                }} className={`absolute inset-0 touch-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#1746ee] ${mode === 'interior' && interiorView !== 'cutaway' ? '' : 'cursor-grab active:cursor-grabbing'} ${isModelView && !failed ? '' : 'invisible'}`}/>
                {mode === 'vip' && (vipImageFailed ? <div className="absolute inset-0 grid place-items-center px-5 text-center text-sm font-bold text-white">VIP render unavailable. Open Interior 3D to inspect the model.</div> : <img src="/nganya-vip.webp" onError={() => setVipImageFailed(true)} alt="Photoreal VIP cabin concept looking forward from the rear. Blue and violet ceiling strips illuminate dark leather seats and synchronized displays on the seatbacks, angled soffits, and front partition." className="absolute inset-0 h-full w-full object-contain sm:object-cover fullscreen:object-contain"/>)}
                {(mode === 'render' || failed && mode === 'model') && !exteriorImageFailed && !isCrestline && <img key={showFoundrySheet ? 'foundry-livery-sheet' : edition} src={`${import.meta.env.BASE_URL}${showFoundrySheet ? 'magma-foundry/livery-sheet.jpg' : activeEdition.image}`} onError={() => showFoundrySheet ? setFoundrySheetFailed(true) : setFailedImages(images => ({...images,[edition]:true}))} alt={showFoundrySheet ? 'Magma Foundry livery sheet showing the locomotive and anvil side wraps, Forge 777 rear panel, and copper roof.' : activeEdition.alt} className={`absolute inset-0 h-full w-full object-contain fullscreen:object-contain ${edition === 'original' || edition === 'corleone' ? 'sm:object-cover' : ''}`}/>}
                {(mode === 'render' || failed && mode === 'model') && exteriorImageFailed && <div className="absolute inset-0 grid place-items-center text-center text-sm font-bold text-[#3a4e68]">Exterior image unavailable.</div>}
                {mode === 'interior' && failed && !isCrestline && <SeatPlan/>}
                {isCrestline && failed && <div className="absolute inset-0 grid place-items-center px-5 text-center text-sm font-bold text-[#526378]">3D preview unavailable. Download the Crestline Express GLB to inspect the bus in a 3D app.</div>}
                <div className="pointer-events-none absolute inset-x-4 top-4 flex items-start justify-between gap-2.5 sm:inset-x-5 sm:top-5">
                  <span className="flex items-center gap-2 rounded-md border border-white/80 bg-[#f6f9ff]/95 px-2.5 py-2 text-[#28415f]"><span className="size-1.5 rounded-full bg-[#1649ef]"/><Label>{mode === 'vip' ? 'VIP / After dark' : mode === 'interior' ? interiorView === 'cockpit' ? 'Cockpit / RHD' : `Interior / ${passengerSeats.length} + driver` : mode === 'render' || failed ? `${isReference ? 'Reference' : 'Concept'} / ${activeEdition.number.slice(1)}` : `View / 0${view + 1}`}</Label></span>
                  <span className="hidden rounded-md border border-white/80 bg-[#f6f9ff]/95 px-2.5 py-2 text-[#28415f] sm:inline"><Label>NQR–81 / 033</Label></span>
                </div>
                {isModelView && !failed && <div className="absolute bottom-4 right-4 flex gap-1 rounded-lg border border-[#dbe3ef] bg-white p-0.5 text-[#324766]">
                  {([['minus','Zoom out',() => zoom(1.16)],['plus','Zoom in',() => zoom(.86)],['reset','Reset camera',() => mode === 'interior' ? positionInterior() : position(view)]] as const).map(([icon,label,action]) => <button key={icon} type="button" aria-label={label} onClick={action} className="grid size-11 place-items-center rounded-md hover:bg-[#e9efff]"><Icon name={icon} size={18}/></button>)}
                </div>}
                <div className="pointer-events-none absolute bottom-5 left-5 flex items-center gap-2 rounded bg-[#f6f9ff]/95 px-2 py-1.5 text-[#344c69]">
                  <Icon name={mode === 'interior' ? 'plan' : !isModelView || failed ? 'image' : 'orbit'} size={16}/><span className="text-xs font-bold">{mode === 'vip' ? 'Concept · Rear to front' : mode === 'interior' ? interiorView === 'cutaway' ? 'Roof cutaway' : 'Detail camera' : mode === 'render' ? isReference ? 'Uploaded reference' : 'Original concept' : failed ? '3D unavailable' : 'Drag to orbit'}</span>
                </div>
              </div>
              <div role="group" aria-label="Door controls" className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-[#dce5f0] px-3 py-2 sm:px-4">
                <span className="flex items-center gap-2 pr-1 text-[#344c69]"><Icon name="door" size={17}/><Label>Doors</Label></span>
                {doors.map(({id,label}, i) => <button key={id} type="button" aria-pressed={openDoors[i]} aria-label={label} onClick={() => toggleDoor(i)} disabled={failed} className={`flex min-h-11 items-center gap-2 rounded-md px-2.5 text-sm font-bold disabled:opacity-60 ${openDoors[i] ? 'bg-[#e9efff] text-[#143dcd]' : 'text-[#536177] hover:bg-[#f2f5fa]'}`}>
                  <span aria-hidden="true" className={`size-2 rounded-full border ${openDoors[i] ? 'border-[#1746ee] bg-[#1746ee]' : 'border-[#67768a]'}`}/>{label}
                </button>)}
                <button type="button" onClick={toggleAllDoors} disabled={failed} className="ml-auto min-h-11 rounded-md px-2.5 text-sm font-bold text-[#143dcd] hover:bg-[#e9efff] disabled:opacity-60">{openDoors.every(Boolean) ? 'Close all' : 'Open all'}</button>
              </div>
              {failed && mode === 'model' && <p className="px-4 py-3 text-sm text-[#4e5d74]">WebGL is unavailable here. You can still download the model.</p>}
            </section>

            <section aria-label="Camera presets" className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 2xl:grid-cols-5">
              {views.map(({title,caption,icon}, i) => {
                const active = mode === 'model' && view === i
                return <button type="button" key={title} onClick={() => selectView(i)} aria-pressed={mode === 'model' && view === i} className={`flex min-h-[71px] min-w-0 items-center gap-2.5 rounded-lg border px-2.5 text-left transition-colors xl:px-3 ${active ? 'border-[#3259ee] bg-[#eef2ff]' : 'border-[#dce2ed] bg-white hover:border-[#657de4]'}`}>
                  <span className={`grid size-9 shrink-0 place-items-center rounded-md ${active ? 'bg-[#dce5ff] text-[#1746df]' : 'bg-[#eef2f7] text-[#455873]'}`}><Icon name={icon} size={19}/></span>
                  <span className="min-w-0"><strong className="block text-sm leading-5">{title}</strong><span className="block text-sm leading-5 text-[#4e5d73]">{isCrestline && i === 3 ? 'Inferred rear design' : caption}</span></span>
                </button>
              })}
            </section>
          </div>

          <aside aria-label="Vehicle dossier" className="overflow-hidden rounded-xl border border-[#dbe2ed] bg-white">
            <div className="border-b border-[#e0e6ef] px-5 py-[19px]">
              <div className="mb-1.5 text-[#1843ce]"><Label>{isCrestline ? 'CL-014 / Fleet dossier' : isLevelTwo ? 'Level 2 / Cabin dossier' : '01 / VIP cabin dossier'}</Label></div>
              <h2 className="font-display text-[25px] leading-tight font-bold tracking-[-.045em]">{cabinFinish.name} cabin</h2>
            </div>
            <dl className="px-5">
              <div className="border-b border-[#e4e9f1] py-3.5">
                <dt className="mb-0.5 text-sm font-medium text-[#4e5b71]">Interior palette</dt>
                <dd className="text-sm font-bold text-[#172236]">{cabinFinish.detail}</dd>
              </div>
              {(isCrestline ? crestlineSpecs : isFoundry ? foundrySpecs : isValkyrie ? valkyrieSpecs : isPharaoh ? pharaohSpecs : specs).map(([k,v]) => <div key={k} className="border-b border-[#e4e9f1] py-3.5 last:border-0">
                <dt className="mb-0.5 text-sm font-medium text-[#4e5b71]">{k}</dt>
                <dd className="text-sm font-bold text-[#172236]">{v}</dd>
              </div>)}
            </dl>
            <div className="border-t border-[#e0e6ef] px-5 pb-5 pt-4">
              <div className="mb-3 text-[#354765]"><Label>Livery / Street art</Label></div>
              <div className="flex gap-2.5">{activeEdition.palette.map(([hex, name]) => <span key={hex} role="img" aria-label={name} title={`${name} · ${hex}`} style={{ background: hex }} className="h-8 flex-1 rounded-md border border-[#cdd6e5]"/>)}</div>
              <p className="mt-3 text-sm font-medium text-[#4e5b71]">{activeEdition.palette.map(([,name]) => name).join(', ')}</p>
              <div className="mt-3 text-sm font-medium text-[#3a4e68]">
                <Label>Live Tweak Mode</Label>
                <button type="button" onClick={() => setDevtoolsMode(d => !d)} className={`flex min-h-10 items-center gap-2 rounded-md px-3 text-sm font-bold ${devtoolsMode ? 'bg-[#e9efff] text-[#143dcd]' : 'text-[#536177] hover:bg-[#f2f5fa]'}`}>
                  {devtoolsMode ? 'Disable Tweaks' : 'Enter Tweak Mode'}
                </button>
              </div>
            </div>
            {devtoolsMode && (
              <div className="border-t border-[#e0e6ef] px-5 py-4">
                <div className="mb-3 text-[#354765]"><Label>Material Tweaks</Label></div>
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <div>
                    <Label>Chassis Color</Label>
                    <input
                      type="color"
                      value="#{activeEdition.palette[0][0]}"
                      onChange={(e) => {
                        const newColor = e.target.value
                        // Apply color change to all models
                        model.current?.traverse(node => {
                          if (node.isMesh && node.material) {
                            node.material.color.set(newColor)
                          }
                        })
                        setNotice(`Chassis color updated to ${newColor}`)
                      }}
                      className="w-full py-2 rounded-border border-[#dce2ed]"
                    />
                  </div>
                  <div>
                    <Label>Bloom Strength</Label>
                    <input
                      type="range"
                      min="0"
                      max="2"
                      step="0.1"
                      value="0.8"
 onChange={(e) => {
                         const strength = parseFloat(e.target.value)
                         bloomPass!.strength = strength
                         setNotice(`Bloom strength: ${strength}`)
                       }}
                      className="w-full py-2 rounded-border border-[#dce2ed]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <div>
                    <Label>Brake Decal Opacity</Label>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.1"
                      value="0.5"
                      onChange={(e) => {
                        const opacity = parseFloat(e.target.value)
                        // Apply brake decal opacity change
                        model.current?.traverse(node => {
                          if (node.isMesh && node.userData.brakeDecal) {
                            if (node.material) {
                              node.material.opacity = opacity
                            }
                          }
                        })
                        setNotice(`Brake decal opacity: ${opacity}`)
                      }}
                      className="w-full py-2 rounded-border border-[#dce2ed]"
                    />
                  </div>
                  <div>
                    <Label>Environment Intensity</Label>
                    <input
                      type="range"
                      min="0"
                      max="2"
                      step="0.1"
                      value="1.15"
 onChange={(e) => {
                         const intensity = parseFloat(e.target.value)
                         sceneRef.current!.environment!.intensity = intensity
                         setNotice(`Environment intensity: ${intensity}`)
                        }}
                       className="w-full py-2 rounded-border border-[#dce2ed]"
                type="button"
                onClick={() => {
                  // Save current configuration
                  const config = {
                    chassisColor: '#ffffff',
                    bloomStrength: bloomPass?.strength || 0.8,
                    timestamp: new Date().toISOString()
                  }
                  localStorage.setItem('nganya-config', JSON.stringify(config))
                  setNotice('Configuration saved to localStorage')
                }}
                className="mt-3 w-full py-2 rounded-md bg-[#1746ee] text-white font-semibold">
                Save Configuration
              </button>
            )}
          </aside>
        </div>
        <footer className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#dce2ec] py-4 text-[#47566e]">
          <span className="flex items-center gap-2 text-sm font-semibold"><Icon name="pin" size={17}/> Nairobi, Kenya</span>
          <p role="status" className="text-sm font-semibold text-[#1842c7]">{notice}</p>
          <Label>Vehicle study <span className="mx-1">/</span> Render + GLB</Label>
        </footer>
      </main>
    </div>
  )
}

export default App
