import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const views = [
  { title: 'Front ¾', caption: 'Studio angle', position: [-6.4, 3.7, 9.7], icon: 'cube' },
  { title: 'Left side', caption: 'Passenger entry', position: [0, 1.62, 12], icon: 'side' },
  { title: 'Right side', caption: 'Driver side', position: [0, 1.62, -12], icon: 'side' },
  { title: 'Rear ¾', caption: 'Spoiler & diffuser', position: [7.3, 3.58, 9.5], icon: 'rear' },
  { title: 'Front face', caption: 'Grille & lamps', position: [-9.5, 1.71, .05], icon: 'rear' },
] as const

export const doors = [
  { id: 'LeftCabHinge', label: 'Left cab', kind: 'butterfly', side: 1, view: 1 },
  { id: 'PassengerHinge', label: 'Passenger entry', kind: 'inward', side: 1, view: 1 },
  { id: 'DriverHinge', label: 'Right driver', kind: 'butterfly', side: -1, view: 2 },
] as const

const foldId = 'PassengerFoldHinge'
type Door = typeof doors[number]
const xAxis = new T.Vector3(1,0,0), yAxis = new T.Vector3(0,1,0), zAxis = new T.Vector3(0,0,1)
export function doorPose(door: Door, t: number, fold = false) {
  if (door.kind === 'inward') return new T.Quaternion().setFromAxisAngle(yAxis, (fold ? -2.94 : 1.47)*t)
  const { side } = door
  const clearance = Math.sin(t*Math.PI/2)
  return new T.Quaternion().setFromAxisAngle(zAxis, 1.07*t)
    .multiply(new T.Quaternion().setFromAxisAngle(yAxis, -side*.71*clearance))
    .multiply(new T.Quaternion().setFromAxisAngle(xAxis, -side*.47*clearance))
}

export function poseDoors(asset: T.Group, steps: readonly number[]) {
  doors.forEach((door, i) => {
    asset.getObjectByName(door.id)?.quaternion.copy(doorPose(door,steps[i]))
    if (door.kind === 'inward') asset.getObjectByName(foldId)?.quaternion.copy(doorPose(door,steps[i],true))
  })
}

export function doorClips() {
  const times = Array.from({length:41}, (_,i) => i*.05)
  return doors.map(door => {
    const track = (name: string, fold: boolean) => new T.QuaternionKeyframeTrack(`${name}.quaternion`,times,times.flatMap(time => {
      const t = Math.min(1,time/.7,(2-time)/.7)
      return doorPose(door,t*t*(3-2*t),fold).toArray()
    }))
    return new T.AnimationClip(`${door.label} · open and close`,2,[
      track(door.id,false), ...(door.kind === 'inward' ? [track(foldId,true)] : []),
    ])
  })
}

const row = (x: number, zs: number[]) => zs.map(z => ({x,z}))
export const vipRows = [-1.94,-.105,.585,1.275,1.965,2.655,3.345]
export const passengerSeats = [
  ...vipRows.flatMap(x => row(x,[-.80,-.37,.37,.80])),
  ...row(4.16,[-.85,-.425,0,.425,.85]),
]

function artwork(rear = false) {
  const canvas = document.createElement('canvas')
  canvas.width = rear ? 768 : 2048
  canvas.height = 768
  const g = canvas.getContext('2d')!
  const w = canvas.width
  let seed = 824
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  const colors = ['#071022', '#0554ee', '#003097', '#17306c', '#e9f4ff', '#1789ff', '#090d17']
  g.fillStyle = '#10172b'; g.fillRect(0, 0, w, 768)
  for (let i = 0; i < 170; i++) {
    const x = random() * w, y = random() * 768, r = 12 + random() * 230
    g.fillStyle = colors[Math.floor(random() * colors.length)]
    g.beginPath(); g.moveTo(x - r, y + r * .55); g.lineTo(x + r * .75, y - r * .7)
    g.lineTo(x + r * .12, y - r * .15); g.lineTo(x + r, y - r * .26); g.lineTo(x - r * .6, y + r * .8); g.fill()
  }
  for (let i = 0; i < 510; i++) {
    g.globalAlpha = .45
    g.fillStyle = i % 4 ? '#070e21' : '#d8ebff'
    g.beginPath(); g.arc(random() * w, random() * 768, 1 + random() * 5, 0, 2 * Math.PI); g.fill()
  }
  g.globalAlpha = 1
  function shoe(x: number, y: number, s: number, angle: number) {
    g.save(); g.translate(x, y); g.rotate(angle); g.scale(s, s)
    g.lineJoin = 'round'
    const outline = new Path2D('M 5 142 L 10 86 Q 12 72 28 70 L 48 75 Q 59 93 80 70 L 99 27 Q 104 15 117 23 L 145 31 L 172 102 L 205 113 Q 243 107 255 130 L 264 156 Q 247 173 215 174 L 38 174 Q 8 170 5 155 Z')
    g.fillStyle = '#acc5e4'; g.fill(outline); g.lineWidth = 8; g.strokeStyle = '#0b1124'; g.stroke(outline)
    g.fillStyle = '#124af1'; g.fill(new Path2D('M 28 75 L 51 81 L 73 86 L 100 33 L 120 41 L 140 82 L 110 145 L 16 145 Z'))
    g.fillStyle = '#edf5ff'; g.fill(new Path2D('M 10 142 L 103 146 L 201 143 L 254 135 L 262 154 L 219 168 L 33 167 L 10 157 Z'))
    g.strokeStyle = '#0c1732'; g.lineWidth = 5
    g.stroke(new Path2D('M 10 151 Q 113 163 252 147 M 41 87 L 35 133 L 81 137 L 107 96 M 172 103 Q 146 124 121 139'))
    for (let i = 0; i < 5; i++) {
      const l = new Path2D(`M ${104 - i * 4} ${49 + i * 10} l ${46 + i * 2} 3`)
      g.lineWidth = 8; g.strokeStyle = '#0c1732'; g.stroke(l)
      g.lineWidth = 4; g.strokeStyle = '#f2f7ff'; g.stroke(l)
    }
    g.restore()
  }
  if (rear) {
    shoe(145, 10, 2.05, .25); shoe(40, 490, 1.8, -.23)
  } else {
    shoe(25, 410, 1.1, -.3); shoe(460, 495, 1.65, -.4)
    shoe(1460, 480, 1.78, -.35); shoe(1030, 50, .83, .12)
  }
  g.save(); g.translate(w * .53, rear ? 410 : 555); g.rotate(-.105)
  g.transform(1, 0, -.2, 1, 0, 0)
  g.textAlign = 'center'; g.lineJoin = 'round'; g.font = `900 ${rear ? 132 : 210}px Arial, sans-serif`
  g.lineWidth = 28; g.strokeStyle = '#070d1e'; g.strokeText('NGANYA', 0, 0)
  g.lineWidth = 8; g.strokeStyle = '#2365fd'; g.strokeText('NGANYA', 0, 0)
  g.fillStyle = '#f2f8ff'; g.fillText('NGANYA', 0, 0)
  g.font = `900 ${rear ? 25 : 37}px monospace`
  g.strokeStyle = '#080d1c'; g.lineWidth = 10; g.strokeText('NAIROBI  /  033', 0, 52)
  g.fillText('NAIROBI  /  033', 0, 52); g.restore()
  g.fillStyle = '#dcecff'
  if (!rear) {
    for (let i = 0; i < 8; i++) {
      g.font = 'italic 900 26px monospace'
      g.fillText(i % 2 ? 'STREET SPEC' : 'ELECTRIC / 81', 80 + 248 * i, 72)
    }
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}

function texture(width: number, height: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = width; c.height = height
  draw(c.getContext('2d')!)
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace
  return map
}

export const cabinFinishes = {
  original: { name:'After Dark', leather:'#192236', quilt:'#314765', trim:'#8faac8', rail:'#538dff', halo:'#98ceff', detail:'Ink leather, steel-blue quilting and ice-blue lighting' },
  corleone: { name:'La Famiglia', leather:'#221d21', quilt:'#632d39', trim:'#bb9b83', rail:'#df4360', halo:'#ff9a8a', detail:'Charcoal leather, oxblood quilting and warm alloy trim' },
  'sneaker-mania': { name:'Sneaker Lab', leather:'#202b3b', quilt:'#28587d', trim:'#d39b6e', rail:'#ff813b', halo:'#70d6ff', detail:'Indigo leather, cobalt quilting and safety-orange light rails' },
  'bushido-x': { name:'Bushido X', leather:'#252237', quilt:'#483456', trim:'#c88a67', rail:'#dc67a8', halo:'#bbeb74', detail:'Midnight leather, plum quilting and acid-green speaker halos' },
  'ras-throne': { name:'Ra’s Throne', leather:'#182a42', quilt:'#87633f', trim:'#d5ad72', rail:'#4b76ef', halo:'#ffc47b', detail:'Midnight leather, sand-gold quilting and sapphire light rails' },
  'valkyrie-99': { name:'Valkyrie 99', leather:'#24272c', quilt:'#454c55', trim:'#e18a55', rail:'#ff8241', halo:'#ffbf8a', detail:'Graphite bucket seats, slate quilting and Apex-orange accents' },
  'magma-foundry': { name:'Magma Foundry', leather:'#211e20', quilt:'#854732', trim:'#c1885f', rail:'#ff6332', halo:'#ffad55', detail:'Blackened leather, rust quilting and molten-amber speaker halos' },
} as const
type CabinFinish = (typeof cabinFinishes)[keyof typeof cabinFinishes]

function rivet(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  g.fillStyle = '#100e13'; g.beginPath(); g.arc(x,y,r+1,0,2*Math.PI); g.fill()
  g.fillStyle = color; g.beginPath(); g.arc(x,y-.4,r,0,2*Math.PI); g.fill()
  g.fillStyle = '#fff5dc'; g.fillRect(x-r*.45,y-r*.57,r*.65,1)
}

function quiltedLeather(finish: CabinFinish, crown = false) {
  const map = texture(384,384,g => {
    g.fillStyle = finish.leather; g.fillRect(0,0,384,384)
    const stepX=96, stepY=crown ? 100 : 67
    for (let j=-1;j<7;j++) for (let i=-1;i<5;i++) {
      const x=i*stepX+(j%2 ? stepX/2 : 0), y=j*stepY+35
      const cushion=g.createLinearGradient(x-16,y-stepY,x+19,y+stepY)
      cushion.addColorStop(0,'#211a20'); cushion.addColorStop(.46,finish.quilt); cushion.addColorStop(1,'#17151b')
      g.fillStyle=cushion; g.strokeStyle='#161217'; g.lineWidth=3
      g.beginPath(); g.moveTo(x,y-stepY); g.lineTo(x+stepX/2,y); g.lineTo(x,y+stepY); g.lineTo(x-stepX/2,y); g.closePath()
      g.fill(); g.stroke()
      g.save()
      g.translate(x,y); g.scale(.89,.89); g.translate(-x,-y)
      g.beginPath(); g.moveTo(x,y-stepY); g.lineTo(x+stepX/2,y); g.lineTo(x,y+stepY); g.lineTo(x-stepX/2,y); g.closePath()
      g.strokeStyle=finish.trim; g.globalAlpha=.78; g.lineWidth=1.45; g.setLineDash([3,4]); g.stroke(); g.restore()
    }
    const grain = g.getImageData(0,0,384,384)
    for(let i=0;i<grain.data.length;i+=4) {
      const n=((Math.imul(i,0x27d4eb2d)>>>24)%12)-6
      for(let c=0;c<3;c++) grain.data[i+c]+=n
    }
    g.putImageData(grain,0,0)
    if (!crown) return
    for (const x of [18,350]) {
      g.fillStyle=finish.leather; g.fillRect(x-8,0,24,384)
      g.fillStyle=finish.trim; g.fillRect(x,0,5,384)
    }
    g.fillStyle=finish.leather; g.fillRect(143,154,98,76)
    g.strokeStyle=finish.trim; g.lineWidth=2; g.strokeRect(143,154,98,76)
    g.fillStyle=finish.trim
    if (finish.name === 'Magma Foundry') {
      g.beginPath(); g.moveTo(156,174); g.lineTo(228,174); g.lineTo(228,182)
      g.bezierCurveTo(201,182,198,201,218,207); g.lineTo(218,212); g.lineTo(176,212)
      g.lineTo(176,205); g.bezierCurveTo(186,200,185,188,175,188); g.quadraticCurveTo(162,186,156,174); g.fill()
    } else {
      g.textAlign='center'; g.font='bold 16px sans-serif'
      const words=finish.name.split(' ')
      g.fillText(words.length > 1 ? words.slice(0,-1).join(' ').toUpperCase() : words[0].toUpperCase(),192,186,86)
      g.fillText(words.length > 1 ? words.at(-1)!.toUpperCase() : 'NQR 81',192,206,86)
    }
  })
  map.anisotropy=8
  return new T.MeshPhysicalMaterial({map,roughness:.53,clearcoat:.23,clearcoatRoughness:.43})
}

function headlinerFinish(finish: CabinFinish) {
  function paint(g: CanvasRenderingContext2D, lightOnly: boolean) {
    g.fillStyle=lightOnly ? '#000' : '#171921'; g.fillRect(0,0,1536,256)
    for(let i=0;i<7;i++) {
      const x=8+i*219
      if (!lightOnly) {
        g.fillStyle='#2b282e'; g.fillRect(x,8,207,240)
        g.strokeStyle=finish.trim; g.lineWidth=1.5; g.strokeRect(x+3,10,201,236)
        g.fillStyle='#11141d'; g.fillRect(x+13,82,181,92)
        for(const y of [17,239]) for(const dx of [12,56,106,156,195]) rivet(g,x+dx,y,2.5,finish.trim)
        g.fillStyle=finish.trim; g.textAlign='center'; g.font='bold 17px monospace'
        g.fillText(i%2 ? `MODULE ${String(i+1).padStart(2,'0')}` : finish.name.toUpperCase(),x+104,133,135)
        g.fillStyle='#68616b'; g.fillRect(x+48,148,112,1)
      }
      for (const y of [25,181]) for(let rib=0;rib<5;rib++) {
        const row=y+rib*11
        if (!lightOnly) {
          g.fillStyle='#0b0d12'; g.fillRect(x+9,row,189,9)
        }
        g.fillStyle=finish.rail; g.fillRect(x+16,row+3,175,3)
        g.fillStyle=finish.halo; g.fillRect(x+16,row+3,175,1)
      }
    }
  }
  return new T.MeshStandardMaterial({
    map:texture(1536,256,g=>paint(g,false)), emissiveMap:texture(1536,256,g=>paint(g,true)),
    emissive:'#ffffff', emissiveIntensity:1.55, metalness:.33, roughness:.43,
  })
}

function turbineGrille(finish: CabinFinish) {
  return texture(256,256,g => {
    const bowl=g.createRadialGradient(117,110,16,128,128,128)
    bowl.addColorStop(0,'#22232b'); bowl.addColorStop(.58,'#0b0e15')
    bowl.addColorStop(.84,'#24242b'); bowl.addColorStop(.95,'#0c0c10'); bowl.addColorStop(1,'#403632')
    g.fillStyle=bowl; g.fillRect(0,0,256,256)
    for(let i=0;i<12;i++) {
      const a=i*Math.PI/6
      g.save(); g.translate(128,128); g.rotate(a)
      g.beginPath(); g.moveTo(29,-7); g.bezierCurveTo(71,-13,91,-37,109,-53)
      g.strokeStyle='#08090c'; g.lineWidth=9; g.stroke()
      g.strokeStyle='#47404a'; g.lineWidth=4; g.stroke(); g.restore()
    }
    g.beginPath(); g.arc(128,128,36,0,2*Math.PI); g.fillStyle='#161720'; g.fill()
    g.strokeStyle=finish.trim; g.lineWidth=2; g.stroke()
    g.fillStyle=finish.trim; g.textAlign='center'; g.font='bold 15px monospace'; g.fillText('NQR',128,133)
  })
}

const cabinFeeds = new WeakMap<T.Group,(t: number) => void>()
export function updateCabinVisuals(bus: T.Group, time: number) {
  cabinFeeds.get(bus)?.(time)
}

function cabinMedia(bus: T.Group, finish: CabinFinish, theme?: 'race' | 'foundry') {
  const canvas = document.createElement('canvas')
  canvas.width = 512; canvas.height = 288
  const g = canvas.getContext('2d')!
  const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace
  function draw(t: number) {
    if (theme === 'foundry') {
      const heat = g.createRadialGradient(385,159,6,385,159,200)
      heat.addColorStop(0,'#fff1a3'); heat.addColorStop(.24,'#ff9527'); heat.addColorStop(.53,'#a43119'); heat.addColorStop(1,'#1c1720')
      g.fillStyle=heat; g.fillRect(0,0,512,288)
      for (let i=0;i<12;i++) {
        const x=305+i*19
        g.fillStyle=i%3 ? '#3217209e' : '#ffab5244'
        g.fillRect(x,25+i%4*12,12,221)
      }
      for (let i=0;i<30;i++) {
        const y=258-((i*31+t*(19+i%5*8))%215), x=372+Math.sin(i*21+y*.019)*((255-y)*.43+21)
        g.fillStyle=i%3 ? '#ff9b44' : '#ffe4a1'
        g.fillRect(x,y,1+i%3,2+i%6)
      }
      g.strokeStyle='#ffe1a0'; g.lineWidth=3
      for (let i=0;i<24;i++) {
        const r=83+(i%2)*12, a=i*Math.PI/12+t*.16
        g.beginPath(); g.moveTo(383+Math.cos(a)*r,148+Math.sin(a)*r)
        g.lineTo(383+Math.cos(a)*(r+12),148+Math.sin(a)*(r+12)); g.stroke()
      }
      g.beginPath(); g.arc(383,148,68,0,2*Math.PI); g.stroke()
      g.textAlign='left'; g.fillStyle='#ffe3bc'; g.font='bold 15px monospace'; g.fillText('IRON & FIRE  /  FORGE BAY',22,41)
      g.font='bold 38px sans-serif'; g.fillText('MAGMA',22,108); g.fillText('FOUNDRY',22,150)
      g.font='bold 27px monospace'; g.fillStyle='#ffa666'; g.fillText('777',22,193)
      g.font='13px monospace'; g.fillStyle='#ffe3bc'; g.fillText('FOUNDRY DISPLAY  /  SIMULATION',22,257)
      map.needsUpdate=true
      return
    }
    if (theme === 'race') {
      g.fillStyle='#161a20'; g.fillRect(0,0,512,288)
      g.fillStyle='#f98231'; g.fillRect(0,0,512,7)
      g.textAlign='left'; g.font='bold 17px monospace'; g.fillText('VALKYRIE / RACE TELEMETRY',20,34)
      g.fillStyle='#f6f4ed'; g.font='bold 106px sans-serif'; g.fillText('99',18,151)
      g.font='bold 15px monospace'; g.fillText('APEX  /  NQR 81',23,179)
      for (let i=0;i<6;i++) {
        g.fillStyle='#353b42'; g.fillRect(192,69+i*26,292,1)
      }
      g.beginPath(); g.strokeStyle='#ff914c'; g.lineWidth=3
      for (let i=0;i<32;i++) {
        const x=192+i*9.35, y=158-31*Math.sin(i*.34+t)-13*Math.cos(i*1.09+t*2)
        if (i===0) g.moveTo(x,y); else g.lineTo(x,y)
      }
      g.stroke()
      for(let i=0;i<16;i++) {
        g.fillStyle=i < 11+Math.sin(t)*3 ? '#fc8239' : '#393c41'; g.fillRect(23+i*29,224,23,15)
      }
      g.fillStyle='#ede6d9'; g.font='13px monospace'; g.fillText('RPM CHANNEL  /  DEMO SIGNAL',23,263)
      map.needsUpdate=true
      return
    }
    const sky = g.createLinearGradient(0,0,0,288)
    sky.addColorStop(0,'#06031d'); sky.addColorStop(.54,'#23216d'); sky.addColorStop(1,'#160720')
    g.fillStyle=sky; g.fillRect(0,0,512,288)
    const glow = g.createRadialGradient(255,131,10,255,131,175)
    glow.addColorStop(0,'#ffe8fc'); glow.addColorStop(.26,'#b952ff'); glow.addColorStop(.6,'#171d94aa'); glow.addColorStop(1,'#09133900')
    g.fillStyle=glow; g.fillRect(0,0,512,288)
    for(let i=0;i<15;i++) {
      const a=i*Math.PI/7.5+t*.32,r=44+i*8, x=256+Math.cos(a)*r,y=136+Math.sin(a)*r*.53
      g.strokeStyle=i%2?'#fa43e3':'#4edcff'; g.globalAlpha=.67
      g.lineWidth=i%3+1; g.beginPath(); g.moveTo(256+Math.cos(a)*23,136+Math.sin(a)*12); g.lineTo(x,y); g.stroke()
    }
    g.globalAlpha=1
    for(let i=0;i<12;i++) {
      const y=178+i*10
      const x=15+i*47, height=10+Math.abs(Math.sin(i*7.7+t*1.7))*68
      g.fillStyle='#0a0d31'; g.fillRect(x,169-height,29,height)
      g.fillStyle=i%2?'#fc5bb2':'#44cfff'
      for(let j=0;j<4;j++) g.fillRect(x+6+(j%2)*12,161-height+Math.floor(j/2)*11,4,5)
      g.globalAlpha=.27-i*.016; g.fillRect(0,y,512,1.6); g.globalAlpha=1
    }
    for(let i=0;i<7;i++) {
      g.strokeStyle=i%2?'#f962dc':'#4eeaff'; g.globalAlpha=.16; g.lineWidth=1.7
      g.beginPath(); g.moveTo(256+(i-3)*19,170); g.lineTo((i-3)*103+256,288); g.stroke()
    }
    g.globalAlpha=1
    g.textAlign='center'; g.font='bold 46px sans-serif'; g.fillStyle='#f5edff'
    g.fillText(finish.name === 'After Dark' ? 'NGANYA' : finish.name.toUpperCase(),256,152,452)
    g.font='bold 13px monospace'; g.fillStyle=finish.halo; g.fillText(`NAIROBI  /  ${finish.name === 'After Dark' ? 'AFTER DARK' : 'CABIN AUDIO'}`,256,218)
    map.needsUpdate=true
  }
  draw(0)
  cabinFeeds.set(bus,draw)
  return new T.MeshStandardMaterial({map,emissiveMap:map,emissive:'#ffffff',emissiveIntensity:1.35,roughness:.40})
}

function displayMaterial(type: 'media' | 'gauges' | 'systems') {
  const map = texture(512,288,g => {
    const grad = g.createLinearGradient(0,288,512,0)
    grad.addColorStop(0,'#080c22'); grad.addColorStop(.56,'#10164b'); grad.addColorStop(1,'#10395d')
    g.fillStyle = grad; g.fillRect(0,0,512,288)
    g.fillStyle = '#64f4ff'; g.font = 'bold 17px monospace'
    g.fillText(type === 'media' ? 'NGANYA / MEDIA' : type === 'gauges' ? 'ISUZU   /   NQR 81' : 'NQR / CONTROL',23,34)
    if (type === 'gauges') {
      for (const x of [136,376]) {
        g.strokeStyle = '#58cbff'; g.lineWidth = 8; g.beginPath(); g.arc(x,158,75,Math.PI*.75,Math.PI*2.25); g.stroke()
        for (let j=0;j<13;j++) {
          const a = Math.PI*(.75+j*.125)
          g.strokeStyle = '#ecf8ff'; g.lineWidth = 3; g.beginPath()
          g.moveTo(x+62*Math.cos(a),158+62*Math.sin(a)); g.lineTo(x+71*Math.cos(a),158+71*Math.sin(a)); g.stroke()
        }
        g.fillStyle = '#f2fbff'; g.font = 'bold 48px monospace'; g.fillText(x<200 ? '00' : 'N',x-27,177)
      }
    } else if (type === 'media') {
      g.fillStyle = '#10263b'; g.fillRect(23,53,159,186)
      for(let i=0;i<8;i++) {
        g.fillStyle = ['#278bff','#fb4570','#3838c1','#54dff7'][i%4]
        g.beginPath(); g.moveTo(23,70+i*17); g.lineTo(180,55+i*9); g.lineTo(180,86+i*16); g.lineTo(23,113+i*17); g.fill()
      }
      g.fillStyle='#eff8ff'; g.font='bold 28px sans-serif'; g.fillText('NAIROBI FM',202,109)
      g.font='17px monospace'; g.fillStyle='#7bdfff'; g.fillText('ON BOARD  /  033',205,143)
      for (let i=0;i<31;i++) {
        const h=10+Math.abs(Math.sin(i*1.7)*Math.cos(i*.27))*50
        g.fillStyle=i%5===0?'#fb6389':'#53cdff'; g.fillRect(205+i*8,219-h,4,h)
      }
    } else {
      for(let i=0;i<6;i++) {
        const x=23+i%3*157,y=55+Math.floor(i/3)*91
        g.fillStyle='#112c46'; g.fillRect(x,y,143,74)
        g.fillStyle=i===0?'#fcb65a':'#53dbeb'; g.fillRect(x+13,y+17,8,8)
        g.font='bold 16px monospace'; g.fillText(['AUDIO','CABIN','AUX','CAM','LIGHTS','LINK'][i],x+32,y+25)
        g.fillRect(x+13,y+47,32+i*10,4)
      }
    }
    g.fillStyle='#78a8cc'; g.fillRect(23,253,466,2)
    g.font='14px monospace'; g.fillText('FORM/STUDIO   /   NAIROBI',23,275)
  })
  return new T.MeshStandardMaterial({map,emissiveMap:map,emissive:'#ffffff',emissiveIntensity:1.12,roughness:.55})
}

export const corleoneDecals = ['left', 'right', 'rear', 'visor', 'windscreen'] as const
export type CorleoneMaps = Record<typeof corleoneDecals[number], T.Texture>
export const roofedDecals = [...corleoneDecals, 'roof'] as const
export type RoofedMaps = Record<typeof roofedDecals[number], T.Texture>
export const pharaohDecals = [...roofedDecals, 'grille'] as const

export function buildBus(corleone?: CorleoneMaps, roofed?: RoofedMaps & {grille?: T.Texture}, edition: 'sneaker-mania' | 'bushido-x' | 'ras-throne' | 'valkyrie-99' | 'magma-foundry' = 'sneaker-mania') {
  const sneaker = edition === 'sneaker-mania' ? roofed : undefined
  const bushido = edition === 'bushido-x' ? roofed : undefined
  const pharaoh = edition === 'ras-throne' ? roofed : undefined
  const race = edition === 'valkyrie-99' ? roofed : undefined
  const magma = edition === 'magma-foundry' ? roofed : undefined
  const levelTwo = pharaoh || race || magma
  const wrap = roofed ?? corleone
  const bus = new T.Group(); bus.name = `Isuzu NQR 81 • ${magma ? 'Magma Foundry 777' : race ? 'Valkyrie 99' : pharaoh ? 'Ra’s Throne' : bushido ? 'Bushido X' : sneaker ? 'Sneaker Mania' : corleone ? 'Corleone' : 'Nganya'} 33`
  if (levelTwo) bus.userData.levelTwo = true
  if (race) bus.userData.raceCabin = true
  if (magma) bus.userData.foundryCabin = true
  const finish = cabinFinishes[roofed ? edition : corleone ? 'corleone' : 'original']
  bus.userData.cabinLights = [finish.rail, finish.halo, finish.halo, '#f3dfc9', finish.rail]
  // SVG side elevation stations and CAD guide dimensions, in metres after shell scaling.
  const shell = new T.Group()
  shell.name = 'Blueprint body assembly'
  shell.scale.set(7.82 / 9.88, 2.95 / 3.55, 2.25 / 2.30)
  bus.add(shell)
  const station = (u: number) => -4.915 + (u - 52) * (9.88 / 814)
  const halfWidth = (y: number) => 1.15 - .144 * Math.pow(T.MathUtils.clamp((y - 1.82) / 1.58, 0, 1), 1.55)
  const mat = (color: string, metalness = .15, roughness = .35) => new T.MeshStandardMaterial({ color, metalness, roughness })
  const pearl = mat(magma ? '#514d49' : race ? '#232529' : pharaoh ? '#17222d' : bushido ? '#191d32' : corleone ? '#303238' : '#e6effc', .35, .25)
  const blue = mat(magma ? '#393735' : race ? '#343638' : pharaoh ? '#152c65' : bushido ? '#212b43' : corleone ? '#494b50' : sneaker ? '#0877bd' : '#0954ff', .4, .24), black = mat('#101520')
  const nose = sneaker ? mat('#f36113', .28, .25) : pearl
  const copper = mat('#c76a39', .47, .29), ivory = mat('#e0d5bf', .33, .30)
  const raceOrange = mat('#f57b24',.28,.30)
  const frontTrim = bushido ? copper : sneaker ? nose : blue
  const rubber = mat('#171a20', .04, .95), tread = mat('#101116', 0, .9), chrome = mat('#aab8ca', .83, .19)
  const wheelAlloy = magma ? mat('#6e5547',.71,.43) : race ? mat('#965d3d', .65, .32) : pharaoh ? mat('#a77b40', .66, .34) : bushido ? mat('#86604c', .65, .32) : chrome
  const glass = new T.MeshPhysicalMaterial({ color: '#142634', metalness: .52, roughness: .19, clearcoat: 1 })
  const windshield = new T.MeshPhysicalMaterial({ color: '#21323f', transparent: true, opacity: .69, roughness: .23, metalness: .24, side: T.DoubleSide })
  const led = new T.MeshStandardMaterial({ color: '#d8f2ff', emissive: '#7cbfff', emissiveIntensity: .55, roughness: .16 })
  const red = new T.MeshStandardMaterial({ color: '#f51135', emissive: '#ff0735', emissiveIntensity: .55, roughness: .23 })
  const redNeon = new T.MeshStandardMaterial({color:'#ff5147',emissive:'#ff201b',emissiveIntensity:2.3,roughness:.26})
  const amber = mat('#ff9620'), floor = mat('#27303a', .3)
  const piano = mat(magma ? '#211e1b' : '#0a1220',.46,.19), forest = mat(magma ? '#3b332f' : race ? '#27282e' : pharaoh ? '#2e3a4d' : '#145741',.37,.34)
  const brass = magma ? wheelAlloy : race ? raceOrange : mat(pharaoh ? '#e1b66a' : '#d99739',.61,.3)
  const amberLight = new T.MeshStandardMaterial({color:'#ffad43',emissive:'#ff741a',emissiveIntensity:1.85})
  const sapphireLight = new T.MeshStandardMaterial({color:'#7199ff',emissive:'#194eea',emissiveIntensity:1.4})
  const molten = new T.MeshStandardMaterial({color:'#ff8730',emissive:'#ff3709',emissiveIntensity:2.6,roughness:.30})
  const cabinGlow = (color: string, power: number) => new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:power,roughness:.32})
  const railLight = cabinGlow(finish.rail,1.75), haloLight = cabinGlow(finish.halo,1.6)
  const consoleMetal = mat(finish.trim,.64,.36)
  const darkFace = mat('#fff',.39,.49)
  darkFace.map = texture(512,160,g => {
    const steel = g.createLinearGradient(0,0,0,160)
    steel.addColorStop(0,'#3b373f'); steel.addColorStop(.23,'#23232c'); steel.addColorStop(.78,'#181820'); steel.addColorStop(1,'#3a3339')
    g.fillStyle=steel; g.fillRect(0,0,512,160)
    g.strokeStyle=finish.trim; g.lineWidth=1; g.strokeRect(5,5,502,150)
    for (let y=9;y<153;y+=3) {
      g.fillStyle=y%2 ? '#ffffff09' : '#00000019'; g.fillRect(8,y,496,1)
    }
    for (const y of [14,146]) for (let x=14;x<=498;x+=44) rivet(g,x,y,2.8,finish.trim)
  })
  const showMedia = cabinMedia(bus,finish,magma ? 'foundry' : race ? 'race' : undefined)
  const media = displayMaterial('media'), gauges = displayMaterial('gauges'), systems = displayMaterial('systems')
  const panelMaterial = new T.MeshPhysicalMaterial({ map: wrap?.left ?? artwork(), clearcoat: .75, roughness: .31, metalness: .09, side: T.DoubleSide })
  const otherSide = panelMaterial.clone(); otherSide.map = wrap?.right ?? panelMaterial.map
  const rearMaterial = panelMaterial.clone(); rearMaterial.map = wrap?.rear ?? artwork(true)
  type Vec = [number, number, number]
  function box(name: string, at: Vec, size: Vec, material: T.Material, radius = .035) {
    const m = new T.Mesh(radius ? new RoundedBoxGeometry(...size, 2, radius) : new T.BoxGeometry(...size), material)
    m.name = name; m.position.set(...at); shell.add(m); return m
  }
  type Pt = [number, number]
  function sheet(name: string, pts: Pt[], z: number, material: T.Material, uv?: (x: number, y: number) => [number, number], holes: Pt[][] = [], taper = false) {
    const shape = new T.Shape(pts.map(p => new T.Vector2(...p)))
    shape.holes.push(...holes.map(points => new T.Path(points.map(p => new T.Vector2(...p)))))
    const geo = new T.ShapeGeometry(shape)
    const p = geo.attributes.position
    if (taper) {
      for (let i = 0; i < p.count; i++) p.setZ(i, Math.sign(z) * (halfWidth(p.getY(i)) - 1.15))
      geo.computeVertexNormals()
    }
    if (uv) {
      const tex = geo.attributes.uv
      for (let i = 0; i < p.count; i++) tex.setXY(i, ...uv(p.getX(i), p.getY(i)))
    }
    const m = new T.Mesh(geo, material)
    m.name = name; m.position.z = z; shell.add(m); return m
  }
  function beam(name: string, a: Vec, b: Vec, r: number, material: T.Material) {
    const start = new T.Vector3(...a), end = new T.Vector3(...b), axis = end.clone().sub(start)
    const m = new T.Mesh(new T.CylinderGeometry(r, r, axis.length(), 10), material)
    m.name = name; m.position.copy(start.addScaledVector(axis, .5)); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize()); shell.add(m); return m
  }
  function tube(name: string, points: Vec[], r: number, material: T.Material, closed = false) {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), closed, 'catmullrom', .06)
    const m = new T.Mesh(new T.TubeGeometry(path, points.length * 6, r, 6, closed), material)
    m.name = name; shell.add(m); return m
  }
  function loft(name: string, rows: Vec[][], material: T.Material, texcoords = false) {
    const g = new T.BufferGeometry()
    const width = rows[0].length
    const indices: number[] = []
    rows.slice(1).forEach((_, i) => {
      for (let j = 0; j < width - 1; j++) {
        const a = i * width + j
        indices.push(a, a+1, a+width, a+1, a+width+1, a+width)
      }
    })
    g.setAttribute('position', new T.Float32BufferAttribute(rows.flat(2), 3))
    if (texcoords) g.setAttribute('uv',new T.Float32BufferAttribute(rows.flatMap((row,i)=>row.flatMap((_,j)=>[i/(rows.length-1),1-j/(width-1)])),2))
    g.setIndex(indices); g.computeVertexNormals()
    const m = new T.Mesh(g, material); m.name = name; shell.add(m); return m
  }
  const wrapBoth = (material: T.MeshStandardMaterial) => {
    const m = material.clone(); m.side = T.DoubleSide; return m
  }
  function face(name: string, outline: Pt[], x: number, depth: number, material: T.Material, backFace = false) {
    const shape = new T.Shape(outline.map(([z,y]) => new T.Vector2(backFace ? -z : z, y)))
    const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: .024, bevelSize: .021, bevelSegments: 2 })
    const m = new T.Mesh(geo, material)
    m.name = name; m.rotation.y = backFace ? Math.PI / 2 : -Math.PI / 2; m.position.x = x; shell.add(m); return m
  }
  function display(name: string, at: Vec, width: number, height: number, toward: Vec, material: T.Material, padded = false) {
    const group = new T.Group()
    group.name = name; group.position.set(...at)
    const direction = new T.Vector3(...toward).normalize()
    group.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(direction,new T.Vector3(),yAxis))
    if (padded) {
      const shroud = new T.Mesh(new RoundedBoxGeometry(width+.099,height+.105,.094,3,.043),rubber)
      shroud.name = 'Thick padded black vinyl shroud'; shroud.position.z = -.019; group.add(shroud)
    }
    const frame = new T.Mesh(new RoundedBoxGeometry(width+.043,height+.043,.035,2,.016),consoleMetal)
    frame.name = 'Screen housing'; group.add(frame)
    const panel = new T.Mesh(new T.PlaneGeometry(width,height),material)
    panel.name = 'Display surface'; panel.position.z = .019; group.add(panel)
    shell.add(group)
    return group
  }
  const front = -4.5, back = 4.61, rimY = .52, axles = [station(211), station(677)], s = 1.15
  const entry = [station(344), station(420)] as const
  const doorAperture: Pt[] = [[-4.44,1.30],[-4.44,1.98],[-4.29,2.55],[-4.10,2.91],[-2.53,2.91],[-2.53,1.30]]
  const doorSkin: Pt[] = [[-4.42,1.321],[-4.42,1.98],[-4.27,2.54],[-4.08,2.888],[-2.55,2.888],[-2.55,1.321]]
  const cabWindow: Pt[] = [[-4.34,1.72],[-4.29,2.08],[-4.16,2.64],[-4.05,2.80],[-2.68,2.80],[-2.62,2.73],[-2.62,2.00],[-2.69,1.94],[-4.27,1.67]]
  box('Chassis frame', [0, .68, 0], [8.9, .26, 1.47], black)
  box('Cab floor and threshold', [-3.44, 1.22, 0], [2.05, .14, 2.22], floor)
  box('Passenger floor', [(entry[1]+4.57)/2, 1.17, 0], [4.57-entry[1], .17, 2.21], floor)
  box('Front curbside seating platform', [(entry[0]-2.42)/2,1.17,.55],[entry[0]+2.42,.17,1.10],floor)
  box('Entry landing and aisle', [(entry[1]-2.43)/2,1.17,-.38],[entry[1]+2.43,.17,1.45],floor)
  const aisle = mat('#a6aeb7',.57,.45)
  aisle.map = texture(192,96,g => {
    g.fillStyle='#63717e'; g.fillRect(0,0,192,96)
    for(let j=0;j<6;j++) for(let i=0;i<12;i++) {
      g.save(); g.translate(i*16+8,j*16+8); g.rotate((i+j)%2 ? -.71 : .71)
      g.fillStyle='#303c47'; g.fillRect(-5,-2,10,4)
      g.fillStyle='#ced4db'; g.fillRect(-4,-2,7,1); g.restore()
    }
  })
  aisle.map.wrapS = T.RepeatWrapping; aisle.map.repeat.x = 8
  box('Continuous diamond-plate center aisle', [.70,1.267,0],[6.48,.024,.35],aisle)
  for (const z of [-.192,.192]) {
    box('Aisle LED channel',[.70,1.273,z],[6.48,.034,.029],piano,.008)
    box(levelTwo ? 'Amber aisle LED' : 'Violet aisle LED',[.70,1.292,z],[6.47,.008,.016],levelTwo ? amberLight : railLight,.003)
    if (race) for (let i=0;i<14;i++) {
      box('Checkered aisle marker',[-2.24+i*.445,1.282,z*.68],[.19,.005,.061],i%2 ? ivory : piano,0)
    }
  }
  const roofRings: Vec[] = [[-4.30,3.01,.98],[-4.19,3.16,1],[-4.04,3.26,1.01],[-3.82,3.33,1.012],[-3.53,3.39,1.009],[-3.13,3.40,1.006],[3.96,3.40,1.006],[4.28,3.38,1.012],[4.48,3.33,1.016],[4.61,3.22,1.028]]
  const roofMaterial = roofed ? new T.MeshPhysicalMaterial({map:roofed.roof,side:T.DoubleSide,roughness:.33,clearcoat:.7}) : wrapBoth(pearl)
  const roof = loft('Continuous crowned roof and aero brow', roofRings.map(([x,y,w],i) => Array.from({length: 21}, (_,j): Vec => {
    const u = (j - 10) / 10, crown = Math.sqrt(1 - u*u)
    return [x + (i < 5 ? -.077 : 0) * crown, y + .15 * crown, w*u]
  })), roofMaterial)
  if (roofed) {
    const p = roof.geometry.attributes.position
    const coords = Array.from({length:p.count},(_,i) => [(p.getX(i)+4.39)/9,(1.03+p.getZ(i))/2.06]).flat()
    roof.geometry.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  }
  roof.userData.cutawayRoof = true
  const contour = (from: number, to: number) => {
    const p: [number, number][] = [[from, .67]]
    for (const axle of axles.filter(a => a > from && a < to)) {
      for (let n = 0; n <= 18; n++) {
        const a = Math.PI - n * Math.PI / 18
        p.push([axle + .64 * Math.cos(a) + .045 * Math.sin(a), .67 + .56 * Math.sin(a)])
      }
    }
    p.push([to, .67]); return p
  }
  for (const sign of [1, -1]) {
    const z = sign * s
    const uv = (x: number, y: number): [number, number] => [sign === 1 ? (x + 4.54) / 9.1 : 1 - (x + 4.54) / 9.1, roofed ? (y - .67) / 2.755 : (y - .63) / 2.87]
    const left = sign === 1
    const livery = (name: string, p: Pt[], holes: Pt[][] = []) => {
      const panel = sheet(name, p, z, left ? panelMaterial : otherSide, uv, holes, true)
      sheet('Inner body skin', p, z - sign * .045, wrapBoth(floor), undefined, holes, true)
      return panel
    }
    const frontTop: Pt[] = roofRings.slice(0,6).map(([x,y]) => [x,y])
    const backTop: Pt[] = roofRings.slice(6).reverse().map(([x,y]) => [x,y])
    const [a,b] = entry
    const mid = (a+b)/2
    const windowStart = -.44, windowPitch = .967
    const paneRect = (x: number, width: number, low: number, high: number): Pt[] =>
      [[x,low],[x+width,low],[x+width,high],[x,high]]
    const levelTwoWindows = levelTwo ? Array.from({length:5},(_,i) => paneRect(windowStart+i*windowPitch,.935,2.30,2.92)) : []
    const mountDoor = (id: string, at: Vec, create: () => void) => {
      const index = shell.children.length
      create()
      const pivot = new T.Group()
      pivot.name = id
      pivot.position.set(...at)
      const parts = shell.children.slice(index)
      for (const part of parts) {
        pivot.add(part)
        part.position.sub(pivot.position)
      }
      shell.add(pivot)
      return pivot
    }
    const seal = (name: string, p: Pt[]) => p.forEach(([x,y], i) => {
      const [x2,y2] = p[(i+1)%p.length]
      beam(name,[x,y,sign*(halfWidth(y)+.012)],[x2,y2,sign*(halfWidth(y2)+.012)],.016,black)
    })
    if (left) {
      livery('Curbside cab and front panel', [...contour(front, a), [a, 3.4], ...frontTop.slice().reverse(), [front, 2.02]], [doorAperture])
      livery('Curbside passenger body', [...contour(b, back), ...backTop, [b, 3.4]], levelTwoWindows)
      livery('Door header', [[a, 2.88], [b, 2.88], [b, 3.4], [a, 3.4]])
      for (let n = 0; n < 3; n++) {
        box('Recessed entry tread', [mid,.49+n*.222,1.00-n*.244], [b-a-.06,.145,.267], floor)
        box('Illuminated step nosing', [mid,.563+n*.222,1.125-n*.244], [b-a-.077,.018,.027], amberLight)
      }
      box('Lower entry step fascia',[mid,.70,1.125],[b-a-.035,.19,.085],floor)
      for (const x of [a,b]) beam('Entry door jamb',[x,.64,z],[x,2.88,halfWidth(2.88)],.024,chrome)
      beam('Entry hand rail', [b-.08,1,.60],[b-.065,2.4,.92],.024,chrome)
      const makeLeaf = (start: number, end: number, isLatch: boolean) => {
        const profile: Pt[] = [[start,.802],[end,.802],[end,2.854],[start,2.854]]
        const pane: Pt[] = levelTwo ? paneRect(start+.047,end-start-.094,race || magma ? 1.72 : 2.28,2.76) : [[start+.050,1.86],[end-.050,1.86],[end-.050,2.763],[start+.050,2.763]]
        livery(isLatch ? 'Passenger folding latch leaf' : 'Passenger folding hinge leaf',profile,[pane])
        sheet('Passenger door glazing',pane,z+.005,bushido ? panelMaterial : windshield,bushido ? uv : undefined,[],true)
        seal('Passenger door seals',profile); seal('Passenger glazing surround',pane)
        box('Passenger door inner kick plate',[(start+end)/2,.943,z-.064],[end-start-.058,.18,.027],floor)
        if (isLatch) box('Passenger door latch',[end-.10,1.53,z+.034],[.109,.063,.044],chrome)
      }
      const main = mountDoor(doors[1].id,[a+.023,1.4,1.153],() => makeLeaf(a+.026,mid-.012,false))
      const fold = mountDoor(foldId,[mid,1.4,1.153],() => makeLeaf(mid+.012,b-.025,true))
      main.add(fold); fold.position.sub(main.position)
    } else {
      livery('Driver side continuous body', [...contour(front, back), ...backTop, ...frontTop.slice().reverse(), [front, 2.02]], [doorAperture,...levelTwoWindows])
    }
    mountDoor(left ? doors[0].id : doors[2].id, [-4.22,2.64,sign*1.06], () => {
      livery(left ? 'Left cab door leaf' : 'Driver door leaf', doorSkin, [cabWindow])
      seal('Cab door edge', doorSkin); seal('Drop-sill glazing seal', cabWindow)
      sheet('Cab side glazing', cabWindow, z + sign*.006, pharaoh ? left ? panelMaterial : otherSide : windshield, pharaoh ? uv : undefined, [], true)
      box('Outer cab door handle', [-2.73, 1.80, z + sign * .036], [.18, .05, .038], chrome)
      box('Molded inner cab door card', [-3.43, 1.47, z - sign*.064], [1.60,.22,.064], forest)
      box('Inner door pull', [-2.84, 1.57, z - sign*.093], [.20,.075,.075], black)
    })
    box('Cab entry step', [-3.96, .86, sign*.99], [.37,.105,.25], floor)
    function window(x: number, width: number) {
      const y = 2.56, outer = sign*halfWidth(y)
      box('Passenger window frame', [x,y,outer], [width,.77,.078], corleone || bushido ? black : chrome,.038).rotation.x = -sign*.106
      if (bushido) {
        const edge = width/2-.034
        sheet('Graffiti-wrapped passenger glazing',[[x-edge,y-.344],[x+edge,y-.344],[x+edge,y+.344],[x-edge,y+.344]],z+sign*.062,left ? panelMaterial : otherSide,uv,[],true)
      } else box('Tinted passenger window', [x,y,outer+sign*.045], [width-.054,.71,.028], glass).rotation.x = -sign*.106
      box('Glazing division rail', [x,y+.15,sign*(halfWidth(y+.15)+.061)], [width-.06,.019,.019], black)
      box('Interior smoked window reveal',[x,y,outer-sign*.083],[width,.695,.031],piano,.038).rotation.x = -sign*.106
      box('Inner window sill',[x,y-.359,outer-sign*.10],[width,.029,.057],chrome,.010)
    }
    if (levelTwo) {
      const tint = new T.MeshPhysicalMaterial({color:'#536675',roughness:.21,metalness:.16,transparent:true,opacity:.75,side:T.DoubleSide})
      levelTwoWindows.forEach((pane,i) => {
        const x = windowStart+i*windowPitch
        seal('Aligned rectangular window frame',pane)
        sheet(`${magma ? 'Magma Foundry' : race ? 'Valkyrie 99' : 'Ra’s Throne'} passenger window ${i+1}`,pane,z,tint,undefined,[],true)
        const mullion = x+.466
        beam('Slim vertical window mullion',[mullion,2.315,sign*(halfWidth(2.315)+.013)],[mullion,2.905,sign*(halfWidth(2.905)+.013)],.010,black)
        if (magma) {
          for (const y of [2.44,2.58,2.72,2.86]) beam('Foundry window guard horizontal',[x+.027,y,sign*(halfWidth(y)+.024)],[x+.908,y,sign*(halfWidth(y)+.024)],.006,brass)
          for (const dx of [.16,.31,.62,.78]) beam('Foundry window guard vertical',[x+dx,2.32,sign*(halfWidth(2.32)+.023)],[x+dx,2.9,sign*(halfWidth(2.9)+.023)],.006,brass)
        }
      })
    } else if (left) {
      window(station(299), .80)
      for (let i = 0; i < 5; i++) window(station(470+i*78), .874)
    } else {
      for (let i = 0; i < 6; i++) window(station(308+i*92), 1.02)
    }
    const startRail = left ? b+.1 : station(265)
    if (!levelTwo) box('Continuous lower window rub rail', [(startRail+4.46)/2,2.14,sign*(halfWidth(2.14)+.018)],[4.46-startRail,.032,.044],chrome)
    for (const axle of axles) {
      const rows = Array.from({length:33}, (_,i) => {
        const t = Math.PI - i*Math.PI/32, sweep = Math.pow(i/32,4)
        const p = (r: number, offset: number, k: number): Vec => [axle+r*Math.cos(t)+k*sweep, .63+(r-.08)*Math.sin(t), z+sign*offset]
        return [p(.64,-.025,0),p(.69,.085,.021),p(.75,.091,.079),p(.85,0,.15)]
      })
      loft('Swept fiberglass flare', rows, wrapBoth(pearl))
      loft('Wheel flare inset', rows.map(([,v,w]) => [v,w].map(([x,y,z]): Vec => [x,y,z+sign*.006])), wrapBoth(blue))
      if (corleone) tube('Red wheel arch light', rows.map(([, , [x,y,z]]) => [x,y,z+sign*.013]), .013, redNeon)
    }
    const skirtStart = axles[0]+.79, skirtEnd = axles[1]-.71
    for (const [a,b] of [[-4.66,axles[0]-.67], ...(left ? [[skirtStart,entry[0]],[entry[1],skirtEnd]] : [[skirtStart,skirtEnd]]),[axles[1]+.77,4.52]]) {
      box('White side skirt', [(a+b)/2, .58, z], [b-a, .28, .21], pearl)
      box('Blue skirt rail', [(a+b)/2, .48, z + sign * .063], [b-a, .075, .15], blue)
      if (corleone) box('Red sill light', [(a+b)/2,.677,z+sign*.111],[b-a,.021,.025],redNeon,.007)
      if (bushido) box('Copper sill pinstripe', [(a+b)/2,.485,z+sign*.143],[b-a,.024,.016],copper,.006)
      if (levelTwo) box(magma ? 'Glowing foundry sill' : race ? 'Orange sill moulding' : 'Gold sill moulding',[(a+b)/2,.48,z+sign*.144],[b-a,.040,.019],magma ? molten : brass,.007)
      const slots = Math.floor((b-a)/.4)
      for (let i=0; i<slots; i++) box('Side skirt intake', [a + (i+.5)*(b-a)/slots, .59, z+sign*.108], [(.7*(b-a))/slots, .082, .018], black)
    }
    const firstPod = shell.children.length
    if (corleone) {
      tube('Red perimeter brow', roofRings.map(([x,y,w]) => [x,y-.027,sign*(w+.019)]),.014,redNeon)
      tube('Red windscreen pillar light', [[-4.49,2.13,sign*1.091],[-4.36,2.73,sign*1.056],[-4.28,3.03,sign*1.001]],.014,redNeon)
    }
    if (bushido) tube('Copper roof brow trim',roofRings.slice(0,6).map(([x,y,w])=>[x,y-.005,sign*(w+.016)]),.014,copper)
    if (race || magma) tube(magma ? 'Copper roof seam' : 'Orange roofline pinstripe',roofRings.map(([x,y,w])=>[x,y-.014,sign*(w+.016)]),.014,magma ? brass : raceOrange)
    for (let i = 0; i < (corleone || bushido || levelTwo ? 0 : 9); i++) {
      const x = station(170+i*70), y = i === 0 ? 3.30 : 3.45
      box('Roof pod pedestal', [x, y, sign * .94], [.235, .050, .13], chrome)
      box('Aero roof marker pod', [x+.019, y+.041, sign * .94], [.168, .061, .105], led)
    }
    shell.children.slice(firstPod).forEach(pod => { pod.userData.cutawayRoof = true })
    for (const y of [1.9, 2.63]) beam('Truck mirror arm', [-4.20, y, z], [-4.54, y + .02, sign * 1.59], .047, black)
    box('Mirror housing', [-4.54, 2.38, sign*1.59], [.17,.55,.27], black, .068)
    box('Convex mirror housing', [-4.54, 1.98, sign*1.59], [.15,.20,.23], black)
    box('Mirror face', [-4.45, 2.38, sign*1.59], [.016,.45,.22], chrome)
    box('Convex mirror face', [-4.46, 1.98, sign*1.59], [.016,.15,.17], chrome)
  }
  const upholstery = new T.MeshPhysicalMaterial({color:finish.leather,roughness:.49,clearcoat:.30,clearcoatRoughness:.43})
  const insert = mat(finish.quilt,.03,.54)
  const stitched = quiltedLeather(finish)
  const crowned = quiltedLeather(finish,true)
  const seatTrim = mat(finish.trim,.13,.55)
  function seat(name: string, x: number, z: number, width: number, cab = false) {
    const rearBench = levelTwo && x > 4
    const y = rearBench ? race ? .29 : .38 : cab ? .035 : 0
    const index = shell.children.length
    if (!rearBench) box('Seat pedestal',[x,1.37+y,z],[.25,.21,.24],black,.025)
    box('Upholstered seat cushion',[x-.036,1.52+y,z],[.433,.147,width],upholstery,.059)
    box('Inset seat pad',[x-.055,1.595+y,z],[.324,.034,width-.106],stitched,.017)
    box('Reclined backrest',[x+.196,1.82+y,z],[.113,.58,width],upholstery,.050).rotation.z = -.10
    box('Padded back insert',[x+.132,1.811+y,z],[.028,.379,width-.101],stitched,.014).rotation.z = -.10
    box('Integrated high-back headrest',[x+.219,2.144+y,z],[.15,.237,width-.024],crowned,.051)
    box('Headrest crown piping',[x+.223,2.237+y,z],[.132,.02,width-.069],seatTrim,.009)
    for (const sign of [-1,1]) {
      box('Backrest piping',[x+.144,1.936+y,z+sign*(width/2-.016)],[.026,.525,.018],seatTrim,.008).rotation.z = -.1
      box('Seat welt',[x-.044,1.561+y,z+sign*(width/2-.012)],[.36,.020,.019],seatTrim,.008)
    }
    if (magma) {
      for (let i=0;i<6;i++) box('Channel-tufted rust leather rib',[x+.103+i*.007,1.665+y+i*.061,z],[.024,.042,width-.133],insert,.014).rotateZ(-.10)
      box('Riveted steel seatback plate',[x+.266,1.875+y,z],[.027,.32,width-.066],darkFace,.022)
      for (const dz of [-.125,.125]) for (const dy of [-.111,.111]) beam('Seatback corner rivet',[x+.28,1.875+y+dy,z+dz],[x+.292,1.875+y+dy,z+dz],.013,brass)
    } else if (race) {
      for (const s of [-1,1]) {
        box('Bucket seat shoulder bolster',[x+.134,2.024+y,z+s*(width*.348)],[.112,.208,.071],upholstery,.033).rotateZ(-.12)
        box('Recessed headrest harness slot',[x+.139,2.141+y,z+s*.061],[.027,.043,.079],piano,.014)
      }
      for (let i=0;i<5;i++) box('Stitched microsuede backrest rib',[x+.109+i*.006,1.674+y+i*.065,z],[.018,.020,width-.144],i===4 ? raceOrange : insert,.006).rotateZ(-.10)
    } else for(let i=0;i<3;i++) {
      const py=1.722+y+i*.09, px=x+.120+i*.01
      for(const sign of [-1,1]) beam('Backrest chevron seam',[px,py,z],[px,py+.027,z+sign*(width/2-.057)],.004,pharaoh ? seatTrim : upholstery)
    }
    if (!cab) {
      const armZ=z+(z>0?-1:1)*(width/2-.014)
      box('Aisle armrest',[x-.058,1.671+(rearBench ? y : 0),armZ],[.235,.052,.042],upholstery,.023)
    }
    box('Belt buckle',[x+.12,1.622+y,z+(z>0?-.14:.14)],[.06,.046,.042],black,.01)
    const parts = shell.children.slice(index)
    const group = new T.Group(); group.name = name
    if (levelTwo && x === vipRows.at(-1)) group.userData.rearAudioForeground = true
    shell.add(group); group.add(...parts)
  }
  seat('Right-hand driver seat',-3.31,-.66,.50,true)
  passengerSeats.forEach(({x,z},i) => seat(`Passenger seat ${String(i+1).padStart(2,'0')}`,x,z,.397))
  if (!levelTwo) vipRows.forEach((x,i) => {
    for (const side of [-1,1]) display(`Double seatback TV ${i+1} ${side === 1 ? 'left' : 'right'}`,[x+.302,1.986,side*.585],.711,.298,[1,.095,0],showMedia,true)
  })
  box('Rear passenger bulkhead',[4.512,2.04,0],[.065,1.75,2.15],upholstery,.025)
  beam('Stairwell partition grab bar',[entry[0]-.07,1.26,.48],[entry[0]-.07,2.38,.48],.028,chrome)
  beam('Curbside stairwell guard',[entry[0]-.07,2.38,.48],[entry[0]-.07,2.38,1.06],.026,chrome)
  const cutaway = (node: T.Object3D) => { node.userData.cutawayRoof = true }
  const ceiling = mat('#13121b',.37,.29)
  const laminate = darkFace
  const speakerCone = mat('#292d39',.28,.40)
  const paintedSteel = mat('#10121b',.46,.31)
  const grilleFace = new T.MeshStandardMaterial({map:turbineGrille(finish),metalness:.24,roughness:.48})
  const soffitFinish = wrapBoth(darkFace)
  soffitFinish.map = darkFace.map!.clone()
  soffitFinish.map.wrapS = T.RepeatWrapping
  soffitFinish.map.repeat.x = 7
  function speaker(name: string, at: Vec, diameter: number, normal: Vec, style: 'mid' | 'tweeter' | 'sub') {
    const pod = new T.Group()
    pod.name=name; pod.position.set(...at)
    pod.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(new T.Vector3(...normal),new T.Vector3(),yAxis))
    const r=diameter/2
    const body = new T.Mesh(new T.CylinderGeometry(r,r,.031,40),paintedSteel)
    body.rotation.x=Math.PI/2; pod.add(body)
    const rim=new T.Mesh(new T.TorusGeometry(r*.89,r*.054,8,40),style==='tweeter' ? consoleMetal : haloLight)
    rim.position.z=.022; pod.add(rim)
    const cone = new T.Mesh(new T.LatheGeometry([[0,.009],[r*.30,.011],[r*.65,.026],[r*.83,.031]].map(([x,y])=>new T.Vector2(x,y)),40),wrapBoth(speakerCone))
    cone.rotation.x=Math.PI/2; cone.position.z=.036; pod.add(cone)
    if (style==='tweeter') {
      const bullet = new T.Mesh(new T.ConeGeometry(r*.35,r*.62,20),chrome)
      bullet.rotation.x=Math.PI/2; bullet.position.z=.037; pod.add(bullet)
    } else {
      for(let i=-5;i<=5;i++) {
        const y=i*r*.145, w=Math.sqrt(Math.max(0,(r*.82)**2-y*y))
        const bar = new T.Mesh(new T.BoxGeometry(w*2,r*.027,.008),paintedSteel)
        bar.name='Black steel grille'; bar.position.set(0,y,.035); pod.add(bar)
      }
      const grille = new T.Mesh(new T.CircleGeometry(r*.84,40),grilleFace)
      grille.name='Turbine grille finish'; grille.position.z=.041; pod.add(grille)
    }
    shell.add(pod); return pod
  }
  cutaway(box('Flat central headliner',[.97,3.35,0],[6.97,.101,1.13],ceiling,.035))
  const roofSkin = new T.Mesh(new T.PlaneGeometry(6.88,1.04),headlinerFinish(finish))
  roofSkin.name = 'Riveted luminous headliner finish'; roofSkin.position.set(.97,3.298,0)
  roofSkin.rotation.x = Math.PI/2; shell.add(roofSkin); cutaway(roofSkin)
  if (magma) {
    for (const z of [-.42,.42]) cutaway(beam('Exposed copper conduit',[-2.46,3.23,z],[4.38,3.23,z],.029,copper))
    for (let i=0;i<7;i++) {
      const x=-1.9+i*.94
      cutaway(box('Dark steel ceiling crossmember',[x,3.242,0],[.087,.112,1.68],pearl,.012))
      cutaway(beam('Caged foundry ceiling lamp',[x,3.21,0],[x,3.146,0],.132,blue))
      cutaway(beam('Warm circular foundry lamp glass',[x,3.137,0],[x,3.124,0],.099,amberLight))
      for (const z of [-.038,0,.038]) cutaway(beam('Ceiling lamp safety grille',[x-.092,3.112,z],[x+.092,3.112,z],.007,brass))
    }
  }
  if (pharaoh) for (let i=0;i<6;i++) {
    const x=-1.9+i*1.05
    cutaway(tube('Pyramid ceiling light',[[x-.35,3.287,-.46],[x+.34,3.287,0],[x-.35,3.287,.46]],.014,i%2 ? amberLight : sapphireLight,true))
  }
  if (race) for (let i=0;i<7;i++) {
    const x=-1.91+i*.90
    cutaway(box('Track chevron headliner mount',[x,3.269,0],[.59,.035,1.09],piano,.015))
    cutaway(beam('Track chevron task light',[x+.19,3.239,0],[x-.16,3.239,-.47],.017,led))
    cutaway(beam('Track chevron orange accent',[x+.19,3.239,0],[x-.16,3.239,.47],.017,amberLight))
  }
  for(let i=0;i<(levelTwo ? 0 : 10);i++) {
    const x=-2.15+i*.675
    cutaway(beam('Mini club spotlight housing',[x,3.302,0],[x,3.231,0],.055,piano))
    cutaway(beam('Mini club spotlight lens',[x,3.233,0],[x,3.218,0],.036,i%2 ? haloLight : railLight))
  }
  for (const sign of [-1,1]) {
    const soffit = [[-2.48,3.305,sign*.54],[-2.48,2.84,sign*1.092]] as Vec[]
    cutaway(loft('Continuous padded 45-degree TV soffit',[soffit,soffit.map(([,y,z]): Vec => [4.43,y,z])],soffitFinish,true))
    if (!magma) cutaway(box(race ? 'White race cabin task strip' : pharaoh ? 'Sapphire ceiling strip' : 'Electric-blue ceiling strip',[.968,3.297,sign*.551],[6.91,.018,.023],race ? led : pharaoh ? sapphireLight : haloLight,.008))
    cutaway(box(levelTwo ? 'Amber lower cove strip' : 'Purple lower cove strip',[.968,2.841,sign*1.066],[6.91,.020,.022],levelTwo ? amberLight : railLight,.008))
    const normal: Vec = [0,-.85,-sign]
    for(let i=0;i<(race || magma ? 2 : pharaoh ? 3 : 5);i++) {
      const x=-1.76+i*(race || magma ? 3.78 : pharaoh ? 2.28 : 1.355), side=sign===1?'left':'right'
      cutaway(display(`${magma ? 'Overhead foundry display' : race ? 'Overhead telemetry screen' : '28-inch overhead TV'} ${side} ${i+1}`,[x,3.078,sign*.798],.783,.429,normal,showMedia))
      if(i<4) {
        cutaway(speaker(`8-inch soffit midrange ${side} ${i+1}`,[x+.585,3.072,sign*.798],.247,normal,'mid'))
        cutaway(speaker(`Chrome soffit bullet tweeter ${side} ${i+1}`,[x+.832,3.072,sign*.798],.085,normal,'tweeter'))
      }
    }
    for(const x of [-2.06,.03,1.41,2.78,3.93]) box('Lower cabin padded side panel',[x,1.65,sign*1.078],[.72,.48,.053],stitched,.029)
    if (race) for (const x of [-2.06,.03,1.41,2.78,3.93]) {
      box('Race cabin orange side insert',[x,1.738,sign*1.044],[.56,.08,.024],raceOrange,.012)
    }
  }
  // Full-height acoustic wall with a separate, curtained curbside passage.
  box('Solid cockpit partition',[-2.53,2.289,-.196],[.117,2.073,1.79],laminate,.044)
  box('Pass-through header',[-2.51,3.211,.884],[.143,.228,.43],upholstery,.038)
  box('Pass-through edge jamb',[-2.51,2.249,1.054],[.148,1.94,.070],upholstery,.032)
  beam('Pass-through curtain track',[-2.417,3.11,.697],[-2.417,3.11,1.051],.017,chrome)
  const curtain = Array.from({length:10},(_,i)=>{
    const t=i/9
    return Array.from({length:32},(_,j):Vec=>{
      const u=j/31
      return [-2.42+Math.cos(u*Math.PI*13)*.019,1.29+1.82*t,.69+u*.36+Math.sin(t*4)*.012]
    })
  })
  loft('Opaque pleated pass-through curtain',curtain,wrapBoth(mat('#0d0d15',.02,.79)))
  box('Padded center TV wall cassette',[-2.437,2.732,0],[.124,.969,1.427],upholstery,.045).rotation.z=-.132
  display(magma ? 'Furnace control display' : race ? 'Valkyrie central race telemetry display' : '60-inch flush centerpiece TV',[-2.367,2.742,0],1.358,.904,[1,-.127,0],showMedia)
  for(const z of [-.862,.862]) {
    speaker('Front flanking midrange',[-2.428,3.209,z],.177,[1,0,0],'mid')
    speaker('Front flanking bullet tweeter',[-2.443,2.187,z*.69],.083,[1,0,0],'tweeter')
  }
  for(const z of [-.415,.415]) {
    speaker('Lower partition midrange',[-2.449,2.052,z],.242,[1,0,0],'mid')
    speaker('Lower partition chrome tweeter',[-2.448,1.851,z],.083,[1,0,0],'tweeter')
  }
  if (!levelTwo) {
    box('Compact ported front subwoofer enclosure',[-2.36,1.569,0],[.309,.548,.724],laminate,.052)
    speaker('Front subwoofer',[-2.192,1.636,0],.302,[1,0,0],'mid')
    box('Recessed front slot port',[-2.198,1.374,0],[.025,.076,.505],black,.012)
  }
  if (magma) {
    box('Riveted under-bench speaker cabinet',[4.19,1.545,0],[.70,.557,2.10],darkFace,.043)
    box('Steel rear bench support deck',[4.17,1.817,0],[.746,.044,2.11],brass,.012)
    for (let i=0;i<3;i++) {
      const z=(i-1)*.623
      speaker(`Foundry under-bench subwoofer ${i+1}`,[3.823,1.563,z],.39,[-1,0,0],'sub')
      box('Foundry bass slot port',[3.832,1.321,z],[.023,.044,.37],black,.011)
    }
    for (const z of [-.56,.56]) {
      box('Steel upper midrange baffle',[4.428,2.86,z],[.154,.33,.67],darkFace,.031)
      for (const dz of [-.156,.156]) speaker(`Foundry upper midrange ${z<0 ? 'right' : 'left'} ${dz<0 ? 'inner' : 'outer'}`,[4.329,2.86,z+dz],.224,[-1,0,0],'mid')
    }
    display('Rear foundry status display',[4.388,2.855,0],.37,.194,[-1,0,0],showMedia)
  } else if (race) {
    box('Rear bucket bench support deck',[4.17,1.727,0],[.746,.043,2.11],laminate,.016)
    for (const z of [-.65,.65]) {
      box('Rear under-seat bass pod',[4.195,1.502,z],[.70,.456,.65],laminate,.035)
      speaker(`Valkyrie under-seat bass driver ${z<0 ? 'right' : 'left'}`,[3.828,1.512,z],.342,[-1,0,0],'sub')
      box('Bass pod recessed slot',[3.832,1.310,z],[.023,.034,.43],black,.008)
      box('Upper rear corner audio pod',[4.414,2.86,z],[.169,.35,.44],darkFace,.05)
      speaker(`Valkyrie upper rear midrange ${z<0 ? 'right' : 'left'}`,[4.314,2.86,z],.24,[-1,0,0],'mid')
    }
    box('Centre under-seat race equipment rack',[4.192,1.49,0],[.68,.427,.618],piano,.031)
    for (let i=0;i<4;i++) box('Race equipment rack panel',[3.836,1.355+i*.079,0],[.030,.048,.492],i%2 ? blue : black,.010)
    display('Rear Apex telemetry repeater',[4.389,2.827,0],.54,.252,[-1,0,0],showMedia)
  } else if (pharaoh) {
    box('Ported under-bench bass enclosure',[4.19,1.545,0],[.70,.557,2.10],laminate,.043)
    box('Raised rear bench support deck',[4.17,1.817,0],[.746,.044,2.11],brass,.012)
    box('Over-seat rear midrange housing',[4.405,2.877,0],[.183,.318,2.10],darkFace,.041)
    for (let i=0;i<4;i++) {
      const z=(i-1.5)*.49
      speaker(`Under-bench rear subwoofer ${i+1}`,[3.823,1.563,z],.38,[-1,0,0],'sub')
      box('Under-bench slot port',[3.832,1.321,z],[.026,.047,.30],black,.008)
      speaker(`Above-seat rear midrange ${i+1}`,[4.297,2.877,z],.235,[-1,0,0],'mid')
    }
  } else {
    box('Full-width ported rear MDF subwoofer wall',[4.366,2.789,0],[.302,.77,2.14],laminate,.055)
    for (let i=0;i<4;i++) {
      const z=(i-1.5)*.52
      speaker(`18-inch rear subwoofer ${i+1}`,[4.202,2.856,z],.468,[-1,0,0],'sub')
      box('Recessed rear subwoofer slot port',[4.206,2.493,z],[.023,.09,.361],black,.015)
    }
  }
  // Front face layers and raked cab glazing.
  box('Cab fascia', [-4.455, 1.47, 0], [.31, 1.40, 2.29], nose, .105)
  const glassRows = Array.from({length:12}, (_,i) => {
    const t = i/11
    return Array.from({length:21}, (_,j): Vec => {
      const u = (j-10)/10
      return [-4.585+.264*t+.077*u*u, 2.10+.991*t+.055*t*(1-u*u), (1.087-.114*t)*u]
    })
  })
  loft('Compound curved raked windshield', glassRows, windshield)
  for (const edge of [glassRows[0],glassRows[11],glassRows.map(row => row[0]),glassRows.map(row => row[20])]) {
    for (let i=1;i<edge.length;i++) beam('Windshield perimeter seal',edge[i-1],edge[i],.037,black)
  }
  box(race ? 'Graphite driver dashboard' : 'Sculpted metallic-green dashboard',[-4.14,1.973,0],[.65,.40,2.05],forest,.10)
  box('Windshield dash shelf',[-4.23,2.161,0],[.49,.063,2.03],piano,.026)
  box('Driver instrument binnacle',[-3.96,2.150,-.675],[.35,.214,.59],piano,.070)
  display('Right-hand digital instrument cluster',[-3.785,2.160,-.675],.49,.175,[1,.26,0],gauges)
  display('Angled dashboard media bank',[-3.807,2.098,.646],.57,.306,[1,.42,.12],media)
  display('Center dashboard touchscreen',[-3.805,2.082,.052],.54,.275,[1,.43,-.12],systems)
  box('Under-screen gold dash strip',[-3.765,1.903,.37],[.053,.031,1.16],brass,.009)
  box('Center console cabinet',[-3.653,1.597,-.077],[.48,.631,.386],piano,.069)
  box('Center console top',[-3.61,1.918,-.077],[.436,.048,.398],forest,.018)
  for (const x of [-3.71,-3.54]) {
    const cup = new T.Mesh(new T.TorusGeometry(.053,.007,8,24),brass)
    cup.name='Cup holder bezel'; cup.position.set(x,1.949,-.126); cup.rotation.x=Math.PI/2; shell.add(cup)
  }
  display('Console lower control screen',[-3.405,1.645,-.073],.304,.237,[1,.051,0],systems)
  for(const z of [-.966,.924]) {
    box('Outer dashboard vent',[-3.833,1.957,z],[.053,.181,.125],piano,.016)
    for(let i=0;i<4;i++) box('Vent louver',[-3.802,1.902+i*.032,z],[.014,.009,.100],chrome,.004)
  }
  for(const z of [-.79,-.65,-.51]) box('Driver pedal',[-3.96,1.388,z],[.129,.045,.096],rubber,.013).rotation.z=.32
  beam('Gear selector',[-3.52,1.68,-.32],[-3.44,1.98,-.316],.016,chrome)
  box('Gear selector grip',[-3.44,1.993,-.316],[.068,.06,.075],black,.026)
  const wheel = new T.Group(); wheel.name='Right-hand steering wheel'; wheel.position.set(-3.693,2.113,-.655)
  wheel.rotation.set(0,Math.PI/2,-.50)
  const steering = new T.Mesh(new T.TorusGeometry(.168,.022,10,40),rubber); wheel.add(steering)
  const hub = new T.Mesh(new RoundedBoxGeometry(.138,.102,.05,2,.021),piano); wheel.add(hub)
  for(const a of [0,Math.PI*.83,Math.PI*1.17]) {
    const spoke = new T.Mesh(new RoundedBoxGeometry(.036,.129,.021,1,.008),chrome)
    spoke.position.set(.103*Math.sin(a),.103*Math.cos(a),-.006); spoke.rotation.z=-a; wheel.add(spoke)
  }
  shell.add(wheel)
  beam('Steering column',[-3.93,1.905,-.655],[-3.71,2.105,-.655],.042,piano)
  cutaway(box('Cockpit overhead AV console',[-3.937,3.031,.021],[.45,.18,1.87],forest,.048).rotateZ(-.19))
  cutaway(box('Cockpit overhead bronze trim',[-3.702,2.992,.029],[.043,.037,1.89],brass,.011))
  cutaway(display('Cockpit overhead media display',[-3.734,3.005,.395],.688,.243,[1,-.60,0],media))
  cutaway(display('Cockpit overhead control display',[-3.734,3.005,-.359],.688,.243,[1,-.60,0],systems))
  for (const z of [-.53,.53]) beam('Windscreen wiper', [-4.57, 2.13, z-.16], [-4.52, 2.29, z+.29], .019, black)
  const grille: Pt[] = [[-.81,1.50],[-.67,1.82],[-.48,1.87],[0,1.82],[.48,1.87],[.67,1.82],[.81,1.50],[.68,1.22],[.47,.97],[0,.895],[-.47,.97],[-.68,1.22]]
  const inset = (p: Pt[],u: number,v: number, y0: number): Pt[] => p.map(([z,y]) => [z*u,y0+(y-y0)*v])
  if (!levelTwo) {
  face('Sculpted front shield with beveled cheek geometry',inset(grille,1.118,1.116,1.38),-4.548,.109,nose)
  face('Gloss-black shield grille surround',grille,-4.634,.069,piano)
  face('Grille lip',inset(grille,.927,.928,1.38),-4.667,.059,corleone ? redNeon : frontTrim)
  const mesh = mat('#aebdcd',.46,.74)
  mesh.map = texture(512,384,g => {
    g.fillStyle='#354458'; g.fillRect(0,0,512,384)
    for(let r=0;r<24;r++) for(let c=0;c<30;c++) {
      const x=c*18+(r%2)*9, y=r*16
      g.fillStyle='#7890a5'; g.beginPath(); g.arc(x,y,7.2,0,Math.PI*2); g.fill()
      g.fillStyle='#050913'; g.beginPath(); g.arc(x,y+.4,5.6,0,Math.PI*2); g.fill()
    }
  })
  const meshSkin = sheet('Perforated shield grille',inset(grille,.85,.85,1.38),0,mesh,(z,y)=>[(z+.71)/1.42,(y-.96)/.85])
  meshSkin.rotation.y = -Math.PI/2; meshSkin.position.x = -4.754
  if (corleone) {
    for (let i=0;i<4;i++) {
      const y=1.115+i*.174, w=.475+i*.073
      face('Satin alloy chevron grille bar',[[-w,y+.09],[0,y],[w,y+.09],[w-.018,y+.032],[0,y-.062],[-w+.018,y+.032]],-4.77,.056,chrome)
    }
  } else for (const sign of [-1,1]) {
    for (const i of [0,1,2]) {
      const offset=.141+i*.207
      const spline = Array.from({length:12},(_,j): [number,number] => {
        const t=j/11
        return [sign*(offset*(.57+.48*t)+Math.sin(t*Math.PI)*i*.044),1.018+t*(.74-.012*i)]
      })
      loft('Sculpted vertical grille blade',spline.map(([z,y],j) => {
        const x=-4.78-.046*Math.sin(Math.PI*j/11),w=.023+j*.0013
        return [[x+.045,y,z-w],[x,y,z-w*.73],[x-.009,y,z+w*.65],[x+.044,y,z+w]] as Vec[]
      }),wrapBoth(i===0?chrome:frontTrim))
    }
  }
  if (!corleone) face('Raised lower cross brace',[[ -.69,1.394],[0,1.292],[.69,1.394],[.66,1.343],[0,1.230],[-.66,1.343]],-4.784,.031,frontTrim)
  }
  const lettering = (text: string, color: string, bg: string) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 192
    const ctx = c.getContext('2d')!; ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 192)
    ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '900 100px Arial'; ctx.fillText(text, 256, 99, 470)
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace
    return new T.MeshStandardMaterial({ map })
  }
  const badge = (name: string, text: string, at: Vec, size: [number,number], angle: number, color: string, bg: string) => {
    const m = new T.Mesh(new T.PlaneGeometry(...size), lettering(text,color,bg)); m.name = name; m.position.set(...at); m.rotation.y = angle; shell.add(m)
  }
  const decal = (name: string, map: T.Texture, at: Vec, size: [number,number], rake = 0) => {
    const m = new T.Mesh(new T.PlaneGeometry(...size), new T.MeshStandardMaterial({map, roughness:.43}))
    m.name = name; m.position.set(...at); m.rotation.order = 'YXZ'; m.rotation.set(rake,-Math.PI/2,0); shell.add(m)
  }
  if (magma) {
    decal('Magma Foundry 777 visor',magma.visor,[-4.404,3.018,0],[1.85,.251],-.22)
    decal('Foundry 777 lower windscreen graphic',magma.windscreen,[-4.586,2.220,0],[1.84,.178],-.22)
    const rust = mat('#82533c',.62,.39)
    box('Rounded riveted furnace grille frame',[-4.67,1.455,0],[.292,1.13,1.34],rust,.142)
    box('Recessed furnace cavity',[-4.815,1.455,0],[.034,.938,1.117],piano,.109)
    for (let i=0;i<5;i++) {
      const y=1.085+i*.164
      box('Glowing furnace grille bar',[-4.845,y,0],[.027,.056,1.005],molten,.022)
      box('Overlapping iron grille slat',[-4.879,y+.049,0],[.081,.053,1.048],blue,.016)
    }
    for (const z of [-.619,.619]) for (let i=0;i<7;i++) {
      beam('Furnace frame rivet',[-4.806,.999+i*.143,z],[-4.833,.999+i*.143,z],.020,wheelAlloy)
    }
    for (const y of [.933,1.97]) for (let i=0;i<8;i++) {
      const z=(i-3.5)*.146
      beam('Furnace frame rivet',[-4.804,y,z],[-4.832,y,z],.018,wheelAlloy)
    }
    const cageLamp = (name: string, x: number, y: number, z: number, r: number, light: T.Material) => {
      beam(`${name} housing`,[x+.076,y,z],[x+.012,y,z],r*1.10,wheelAlloy)
      beam(`${name} glass`,[x+.011,y,z],[x-.020,y,z],r*.91,light)
      const bezel = new T.Mesh(new T.TorusGeometry(r,.012,7,28),rust)
      bezel.name=`${name} protective ring`; bezel.position.set(x-.021,y,z); bezel.rotation.y=Math.PI/2; shell.add(bezel)
      for (const offset of [-.42,0,.42]) {
        const d=offset*r, e=Math.sqrt(r*r-d*d)*.96
        beam(`${name} cage`,[x-.028,y-e,z+d],[x-.028,y+e,z+d],.007,wheelAlloy)
        beam(`${name} cage`,[x-.029,y+d,z-e],[x-.029,y+d,z+e],.007,wheelAlloy)
      }
    }
    face('Industrial skid plate and bumper',[[-1.19,.41],[-1.18,.78],[-.96,.92],[-.65,.85],[.65,.85],[.96,.92],[1.18,.78],[1.19,.41],[.91,.33],[-.91,.33]],-4.52,.394,pearl)
    for (const s of [-1,1]) {
      const mir = (p: Pt[]): Pt[] => p.map(([z,y])=>[s*z,y])
      face('Copper boiler cheek plate',mir([[.69,1.87],[1.135,2.085],[1.16,1.78],[1.145,.905],[.76,.91],[.689,1.11]]),-4.595,.149,rust)
      cageLamp('Caged foundry headlight',-4.8,1.225,s*.929,.153,amberLight)
      cageLamp('Upper circular marker',-4.771,1.627,s*.976,.103,ivory)
      face('Industrial bumper cooling recess',mir([[.53,.72],[1.06,.787],[1.092,.635],[.983,.446],[.739,.442]]),-4.91,.027,piano)
    }
    badge('Front Kenyan plate','KDZ 777M',[-4.932,.752,0],[.52,.122],-Math.PI/2,'#171918','#eeece3')
    for (let i=0;i<6;i++) {
      const start=shell.children.length
      cageLamp('Roof-mounted foundry spot',-4.261,3.505,(i-2.5)*.314,.129,amberLight)
      shell.children.slice(start).forEach(cutaway)
    }
    for (const z of [-.885,.885]) {
      cutaway(beam('Dark upright roof stack',[-3.78,3.42,z],[-3.68,3.993,z],.072,blue))
      const lip = new T.Mesh(new T.TorusGeometry(.065,.013,8,24),rust)
      lip.name='Copper roof stack rim'; lip.position.set(-3.68,3.995,z); lip.rotation.x=Math.PI/2; shell.add(lip); cutaway(lip)
    }
    cutaway(box('Foundry roof ventilation box',[.60,3.627,0],[1.90,.195,.94],blue,.063))
  } else if (race) {
    decal('Valkyrie 99 destination banner',race.visor,[-4.397,3.014,0],[1.86,.251],-.22)
    decal('Apex 099 windscreen strip',race.windscreen,[-4.583,2.191,0],[1.88,.113],-.22)
    const graphite = mat('#35373a',.48,.30)
    const intakeMesh = mat('#19191c', .28, .68)
    intakeMesh.map = texture(144,144,g => {
      g.fillStyle='#100e10'; g.fillRect(0,0,144,144)
      for(let y=0;y<144;y+=9) for(let x=0;x<144;x+=9) {
        g.fillStyle='#845336'; g.fillRect(x+(y%2)*4,y,3,2)
      }
    })
    face('Valkyrie 99 orange nose spine',[[-.37,2.08],[.37,2.08],[.24,1.83],[.105,1.30],[.055,1.13],[-.055,1.13],[-.105,1.30],[-.24,1.83]],-4.595,.135,raceOrange)
    face('Valkyrie deep front splitter',[[-1.22,.375],[-1.14,.870],[-.78,.967],[.78,.967],[1.14,.870],[1.22,.375],[.77,.319],[-.77,.319]],-4.545,.385,graphite)
    face('Orange front splitter edge',[[-1.20,.365],[-.73,.313],[.73,.313],[1.20,.365],[1.18,.317],[.71,.27],[-.71,.27],[-1.18,.317]],-4.919,.034,raceOrange)
    for (const s of [-1,1]) {
      const mirror = (p: Pt[]): Pt[] => p.map(([z,y])=>[s*z,y])
      const intake: Pt[] = [[.14,1.76],[.605,1.84],[.675,1.72],[.515,1.205],[.265,1.13],[.20,1.19]]
      face('Valkyrie split ram-air intake surround',mirror(intake),-4.614,.151,graphite)
      const aperture = sheet('Recessed ram-air mesh',mirror(inset(intake,.86,.87,1.485).map(([z,y])=>[z+.052,y])),0,intakeMesh,(z,y)=>[(Math.abs(z)-.16)/.47,(y-1.17)/.67])
      aperture.rotation.y=-Math.PI/2; aperture.position.x=-4.792
      const light: Pt[] = [[.57,1.20],[.73,1.57],[1.10,1.99],[1.16,1.81],[1.11,1.27],[1.00,1.20]]
      face('Orange swept headlight cowl',mirror(light),-4.60,.154,raceOrange)
      face('Graphite headlight pod',mirror(inset(light,.87,.80,1.52).map(([z,y])=>[z+.115,y])),-4.737,.062,piano)
      tube('Angular white running light',[[ -4.829,1.38,s*.73],[-4.83,1.60,s*.83],[-4.813,1.782,s*1.067]],.017,led)
      for (let i=0;i<2;i++) box('Stacked projector module',[-4.808,1.329+i*.127,s*(.935+i*.061)],[.028,.061,.152],led,.017).rotateX(-s*.31)
      const vent: Pt[] = [[.52,.76],[1.065,.88],[1.10,.70],[.98,.485],[.74,.472]]
      face('Front corner brake duct',mirror(vent),-4.914,.018,piano)
      tube('Thin orange brake duct outline',mirror(vent).map(([z,y])=>[-4.962,y,z]),.012,raceOrange,true)
      beam('Carbon brake duct divider',[-4.957,.591,s*.70],[-4.958,.691,s*1.054],.021,graphite)
    }
    badge('Front Kenyan plate','KDX 099F',[-4.978,.777,0],[.53,.127],-Math.PI/2,'#171a1c','#f1ede7')
    cutaway(box('Valkyrie roof scoop housing',[-3.97,3.55,0],[.73,.295,.71],graphite,.058))
    cutaway(box('Recessed front roof scoop inlet',[-4.348,3.55,0],[.032,.143,.52],piano,.026))
    for (const z of [-.69,.69]) cutaway(box('Amber roof marker rail',[-4.14,3.451,z],[.134,.065,.43],amberLight,.019))
    cutaway(box('Central roof cooling pod',[.36,3.637,0],[2.05,.214,.97],graphite,.086))
    for (const z of [-.30,-.10,.10,.30]) cutaway(box('Cooling pod recessed slot',[-.257,3.741,z],[.62,.022,.084],piano,.012))
  } else if (pharaoh) {
    decal('Pharaoh destination visor',pharaoh.visor,[-4.397,3.02,0],[1.87,.265],-.22)
    decal('Empire Eternal windscreen band',pharaoh.windscreen,[-4.587,2.206,0],[1.72,.131],-.22)
    const surround: Pt[] = [[-.72,1.65],[-.63,1.76],[.63,1.76],[.72,1.65],[.45,1.12],[-.45,1.12]]
    face('Pharaoh gold trapezoid grille frame',surround,-4.588,.139,brass)
    const insertShape = inset(surround,.91,.84,1.44)
    const insert = sheet('Winged sun cobalt grille insert',insertShape,0,
      new T.MeshStandardMaterial({map:pharaoh.grille,color:'#ffffff',roughness:.38,side:T.DoubleSide}),
      (z,y)=>[(z+.67)/1.34,(y-1.16)/.56])
    insert.rotation.y=-Math.PI/2; insert.position.x=-4.757
    badge('Isuzu fascia lettering','ISUZU',[-4.635,1.89,0],[.40,.090],-Math.PI/2,'#ecd3a0','#17222d')
    face('Pharaoh stepped coach bumper',[[-1.17,.48],[-1.17,1.01],[-.91,1.07],[.91,1.07],[1.17,1.01],[1.17,.48],[.60,.46],[.48,.52],[-.48,.52],[-.60,.46]],-4.535,.255,pearl)
    face('Gold skid plate edge',[[-1.12,.512],[-.58,.47],[-.48,.51],[.48,.51],[.58,.47],[1.12,.512],[1.11,.456],[.58,.419],[-.58,.419],[-1.11,.456]],-4.797,.042,brass)
    for (const s of [-1,1]) {
      const mir = (p: Pt[]): Pt[] => p.map(([z,y])=>[s*z,y])
      face('Swept gold falcon cheek',mir([[.68,1.72],[.86,1.99],[1.14,2.12],[1.15,1.91],[.98,1.76],[.78,1.38],[.60,1.13],[.50,1.095],[.55,1.25]]),-4.592,.115,brass)
      const lamp = mir([[.68,1.18],[.79,1.43],[1.085,1.64],[1.145,1.58],[1.12,1.25],[.99,1.16]])
      face('Swept smoked twin-lens headlamp',lamp,-4.704,.063,piano)
      tube('Amber swept lamp signature',[[ -4.788,1.36,s*.77],[-4.79,1.53,s*.94],[-4.785,1.605,s*1.08]],.014,amberLight)
      for (const [z,y] of [[.86,1.29],[1.02,1.35]]) beam('Recessed circular projector',[-4.771,y,s*z],[-4.803,y,s*z],.059,led)
      box('Lower dual-lamp bezel',[-4.793,.766,s*.887],[.038,.192,.447],brass,.027)
      box('Lower dual-lamp recess',[-4.82,.766,s*.887],[.028,.135,.385],piano,.020)
      for (const z of [.803,.967]) box('Lower inset lamp',[-4.839,.766,s*z],[.018,.066,.100],led,.013)
    }
    badge('Front Kenyan plate','KDU 330P',[-4.817,.883,0],[.53,.122],-Math.PI/2,'#121721','#e2e3e3')
    cutaway(box('Roof-mounted amber light bar',[-4.15,3.36,0],[.15,.07,.67],amberLight,.021))
    cutaway(box('Low-profile central rooftop unit',[.65,3.626,0],[2.52,.205,1.00],pearl,.085))
  } else if (bushido) {
    decal('Bushido X fox-mask visor',bushido.visor,[-4.451,2.89,0],[1.91,.53],-.22)
    decal('Honor lower windscreen band',bushido.windscreen,[-4.581,2.236,0],[1.90,.192],-.22)
    badge('Front Kenyan plate','KDT-808J',[-4.934,.642,0],[.49,.105],-Math.PI/2,'#17191b','#e8e0cc')
    for (const [x, length] of [[-1.89,.60],[2.45,.60]]) {
      cutaway(box('Smoke-black roof hatch bezel',[x,3.552,0],[length,.087,.44],wheelAlloy,.045))
      cutaway(box('Smoke-black roof hatch',[x,3.602,0],[length-.085,.025,.33],piano,.012))
    }
    for (const z of [-.59,.59]) cutaway(beam('Copper roof rail',[-.85,3.536,z],[2.34,3.536,z],.019,copper))
  } else if (sneaker) {
    decal('Orange illustrated windscreen visor',sneaker.visor,[-4.43,2.964,0],[1.80,.376],-.22)
    decal('Top Gun lower windscreen graphic',sneaker.windscreen,[-4.571,2.244,0],[1.82,.232],-.22)
    badge('Front Kenyan plate','KDX 067W',[-4.63,2.044,0],[.49,.105],-Math.PI/2,'#20180b','#f5be2c')
    for (const x of [-1.88,2.78]) {
      cutaway(box('Silver roof vent bezel',[x,3.555,0],[.61,.085,.43],chrome,.045))
      cutaway(box('Smoked roof vent',[x,3.604,0],[.51,.027,.34],piano,.012))
    }
  } else if (corleone) {
    const shield: Pt[] = [[-.19,1.80],[0,1.874],[.19,1.80],[.145,1.61],[0,1.55],[-.145,1.61]]
    face('Chrome crest mounting shield',shield,-4.827,.040,chrome)
    face('Crimson crest enamel',inset(shield,.78,.8,1.71),-4.862,.018,mat('#531018'))
    badge('Corsa crest','CN×N',[-4.908,1.723,0],[.21,.084],-Math.PI/2,'#f3ebe2','#531018')
    badge('Front Kenyan plate','KDP 254X',[-4.912,.426,0],[.50,.115],-Math.PI/2,'#121316','#e9e6dd')
    decal('Totò Riina visor',corleone.visor,[-4.43,3.103,0],[1.87,.245])
    decal('Lower windscreen Corleone script',corleone.windscreen,[-4.61,2.287,0],[1.75,.174])
    const brow: Pt[] = [[-.54,3.35],[-.40,3.56],[.40,3.56],[.54,3.35]]
    cutaway(face('Raised illuminated marque',brow,-4.24,.11,led))
    cutaway(face('Dark marque insert',inset(brow,.87,.68,3.44),-4.354,.013,black))
    for (const z of [-.86,-.65,.65,.86]) {
      const horn = new T.Mesh(new T.LatheGeometry([[.029,0],[.034,.16],[.052,.26],[.093,.334],[.087,.345],[.049,.285],[.027,.16]].map(([r,y])=>new T.Vector2(r,y)),24),wrapBoth(brass))
      horn.name='Brass roof trumpet'; horn.position.set(-3.82,3.55,z); horn.rotation.z=Math.PI/2; shell.add(horn); cutaway(horn)
    }
  } else {
    badge('Isuzu badge', 'ISUZU', [-4.637,1.983,0],[.43,.096],-Math.PI/2,'#eef5ff','#0b1423')
    badge('Front Kenyan plate', 'KDW 033N', [-4.644,2.086,0],[.49,.101],-Math.PI/2,'#122232','#e1e9ef')
    badge('Windshield visor graphic', 'NGANYA', [-4.40,3.00,0],[1.75,.19],-Math.PI/2,'#f1f7ff','#0d1b39')
  }
  for (let i=0;i<13;i++) {
    const u = (i-6)/6
    if (!race && !magma && (pharaoh ? i===0 || i===3 || i===9 || i===12 : !bushido || i%2 === 0)) cutaway(box('Crowned front roof marker', [-4.13+.025*u*u,3.39-.085*u*u,u*.95],[.149,.069,.119],bushido || pharaoh ? amberLight : Math.abs(u)>.51 ? amber : led))
  }
  if (!levelTwo) {
  const chin: Pt[] = [[-1.225,.393],[-1.17,.305],[-.87,.272],[-.68,.333],[-.49,.259],[.49,.259],[.68,.333],[.87,.272],[1.17,.305],[1.225,.393],[1.181,.78],[1.055,.976],[.875,.982],[.655,.825],[.49,.88],[-.49,.88],[-.655,.825],[-.875,.982],[-1.055,.976],[-1.181,.78]]
  face('Layered fiberglass bumper and flared splitter',chin,-4.46,.35,nose)
  face('Gloss-black wraparound lower lip',inset(chin,1,.90,.40),-4.695,.155,piano)
  const intake: Pt[] = [[-.69,.38],[-.62,.71],[-.48,.80],[0,.755],[.48,.80],[.62,.71],[.69,.38],[.49,.306],[-.49,.306]]
  face('Lower intake frame',intake,-4.786,.105,corleone ? redNeon : frontTrim)
  face('Recessed lower intake',inset(intake,.906,.82,.54),-4.879,.010,black)
  for (const z of corleone ? [-.46,.46] : [-.405,-.135,.135,.405]) {
    box('Quad auxiliary light housing',[-4.896,.508,z],[.056,.17,.229],piano,.033)
    box('Auxiliary LED lens',[-4.931,.509,z],[.021,corleone ? .029 : .123,.184],corleone ? redNeon : led,.022)
    for(const q of [-.058,0,.058]) box('Auxiliary lens diffuser rib',[-4.946,.509,z+q],[.009,.095,.009],chrome,.003)
  }
  for (const sign of [-1,1]) {
    const mirror = (pts: Pt[]): Pt[] => pts.map(([z,y]) => [sign*z,y])
    face('Swept dark cheek insert',mirror([[.877,1.978],[1.119,1.851],[1.157,1.684],[1.073,1.47],[.751,1.166],[.671,1.126],[.740,1.516]]),-4.607,.089,piano)
    if (bushido) face('Ivory front cheek accent',mirror([[.89,2.075],[1.14,2.11],[1.13,1.92],[.96,1.73],[.78,1.63],[.74,1.69],[.89,1.83]]),-4.693,.041,ivory)
    face('Headlamp eyebrow',mirror([[.899,1.865],[1.114,1.723],[1.104,1.662],[.824,1.790]]),-4.688,.052,frontTrim)
    face('Wedge-shaped projector headlamp housing',mirror([[.75,1.111],[1.085,1.21],[1.143,1.33],[1.121,1.596],[.923,1.501],[.819,1.366]]),-4.691,.061,piano)
    face('Headlamp outline DRL',mirror([[.782,1.16],[1.087,1.251],[1.105,1.309],[1.077,1.279],[.805,1.191]]),-4.758,.022,led)
    if (corleone) box('Vertical white daytime running light',[-4.800,1.299,sign*1.085],[.025,.35,.032],led,.008)
    for(let i=0;i<(corleone ? 4 : 3);i++) {
      const z=sign*(corleone ? 1.013 : .90+i*.071), y=corleone ? 1.17+i*.082 : 1.329+i*.023
      box('LED projector reflector',[-4.770,y,z],[.043,.122,.056],chrome,.021)
      box('LED projector lens',[-4.798,y,z],[.022,.068,.037],led,.014)
    }
    const pocket: Pt[] = [[.697,.526],[.78,.764],[1.06,.799],[1.146,.729],[1.18,.495],[1.089,.391],[.753,.401]]
    face('Fog pocket',mirror(pocket),-4.803,.074,black)
    if (corleone) {
      tube('Red corner intake outline',mirror(pocket).map(([z,y]) => [-4.893,y,z]),.013,redNeon,true)
      beam('Corner intake strake',[-4.89,.555,sign*.75],[-4.89,.62,sign*1.14],.020,blue)
    } else {
      const faucet = new T.Mesh(new T.TorusGeometry(.118,.020,8,36),frontTrim)
      faucet.name='Fog lamp trim ring'; faucet.position.set(-4.885,.576,sign*.925); faucet.rotation.y=-Math.PI/2; shell.add(faucet)
      beam('Round fog projector lens',[-4.893,.576,sign*.925],[-4.920,.576,sign*.925],.096,led)
    }
    face('Layered corner splitter strake',mirror([[.729,.393],[.88,.36],[1.166,.397],[1.21,.447],[1.05,.445],[.874,.415]]),-4.863,.055,frontTrim)
  }
  }
  // Solid rear wrap panel; no rear glazing.
  const rearRoof: Pt[] = [[-1.13,.67],[1.13,.67],[1.13,1.85],[1.08,2.63],[1.025,3.18],[.92,3.30],[.70,3.38],[-.70,3.38],[-.92,3.30],[-1.025,3.18],[-1.08,2.63],[-1.13,1.85]]
  face('Tapered rear structural shell', rearRoof,4.46,.136,blue,true)
  const rearSkin = sheet('Solid graphic-wrapped rear',corleone ? [[-1.037,.92],[1.037,.92],[1.037,3.11],[.94,3.24],[-.94,3.24],[-1.037,3.11]] : rearRoof.map(([z,y]) => [-z*.972,y]),0,rearMaterial,(u,y) => corleone ? [(u+1.037)/2.074,(y-.92)/2.32] : [(u+1.13)/2.26,(y-.67)/2.71])
  rearSkin.rotation.y = Math.PI/2; rearSkin.position.x = 4.626
  face('Flared rear bumper',[[-1.195,.4],[-1.09,.80],[-.90,.80],[-.80,.73],[.80,.73],[.90,.80],[1.09,.80],[1.195,.4],[1.11,.285],[-1.11,.285]],4.46,.395,pearl,true)
  face('Rear diffuser',[[-1.14,.35],[-1.04,.60],[1.04,.60],[1.14,.35],[1.04,.295],[-1.04,.295]],4.74,.15,blue,true)
  face('Diffuser opening',[[-.99,.38],[-.93,.544],[.93,.544],[.99,.38]],4.884,.014,black,true)
  for(let i=0;i<9;i++) box('Diffuser fin', [4.91,.44,(i-4)*.235],[.104,.184,.038],pearl).rotation.z = -.23
  for (const sign of [-1,1]) {
    if (!roofed) box('Upper rear LED strip', [4.648,2.64,sign*1.012],[.042,.98,.064],red,.032).rotation.x = sign*.049
    const tail: Pt[] = [[1.038,1.085],[1.043,1.765],[.746,1.765],[.565,1.051],[.628,.965],[.937,.965]]
    if (magma) {
      const z=sign*.795, y=1.392
      beam('Turbine tail housing',[4.626,y,z],[4.742,y,z],.285,brass)
      beam('Turbine dark rotor disc',[4.739,y,z],[4.77,y,z],.228,piano)
      const ring = new T.Mesh(new T.TorusGeometry(.229,.025,8,40),molten)
      ring.name='Molten turbine tail ring'; ring.position.set(4.79,y,z); ring.rotation.y=Math.PI/2; shell.add(ring)
      for (let i=0;i<8;i++) {
        const a=i*Math.PI/4
        beam('Turbine blade',[4.784,y+.059*Math.cos(a),z+.059*Math.sin(a)],[4.784,y+.195*Math.cos(a+.31),z+.195*Math.sin(a+.31)],.020,brass)
      }
      beam('Turbine centre hub',[4.781,y,z],[4.815,y,z],.073,blue)
    } else if (corleone) {
      const z = sign*.846, y = 1.303
      const hex: Pt[] = Array.from({length:6},(_,i)=>[z+Math.sin(i*Math.PI/3)*.298,y+Math.cos(i*Math.PI/3)*.321])
      face('Beveled hexagonal tail pod',hex,4.629,.084,blue,true)
      tube('Red hexagonal tail outline',hex.map(([z,y])=>[4.741,y,z]),.013,redNeon,true)
      beam('Smoked tail lens',[4.710,y,z],[4.752,y,z],.198,black)
      const ring = new T.Mesh(new T.TorusGeometry(.174,.010,8,40),redNeon)
      ring.name='Red circular tail signature'; ring.position.set(4.765,y,z); ring.rotation.y=Math.PI/2; shell.add(ring)
      for (const [a,b] of [[ [4.769,y-.162,z],[4.769,y+.162,z] ],[[4.769,y,z-.162],[4.769,y,z+.162]]] as [Vec,Vec][]) beam('Tail lens radial line',a,b,.006,redNeon)
    } else if (roofed) {
      tube('Swept vertical tail lamp',[[4.708,1.09,sign*.79],[4.708,1.22,sign*1.032],[4.681,1.83,sign*1.043]],.042,red)
    } else {
      face('Inward angled taillamp housing',tail.map(([z,y])=>[z*sign,y]),4.628,.075,black,true)
      face('Inward angled taillamp lens',tail.map(([z,y])=>[(.81+(z-.81)*.80)*sign,1.37+(y-1.37)*.86]),4.704,.048,red,true)
    }
    const winglet = new T.ExtrudeGeometry(new T.Shape([[3.69,3.34],[4.27,3.56],[4.54,3.99],[4.78,4.04],[4.64,3.55],[4.50,3.30]].map(([x,y])=>new T.Vector2(x,y))),{depth:.077,bevelThickness:.015,bevelSize:.014,bevelSegments:2})
    const wing = new T.Mesh(winglet,magma ? copper : race ? raceOrange : pearl); wing.name = 'Swept spoiler winglet'; wing.position.z = sign*1.06-.038; shell.add(wing)
    if (race) badge('Valkyrie wing number','99',[4.524,3.704,sign*1.103],[.242,.157],sign===1 ? 0 : Math.PI,'#271a14','#f57b24')
  }
  for (const [index, y] of [3.79,3.57].entries()) {
    loft(index ? 'Lower curved spoiler blade' : 'Upper curved spoiler blade', Array.from({length:23},(_,i) => {
      const u = (i-11)/11, cy = y+.108*(1-u*u), cx=4.50-.09*(1-u*u)
      return [[cx-.18,cy-.032,u*1.09],[cx-.13,cy+.045,u*1.09],[cx+.17,cy+.018,u*1.09],[cx+.17,cy-.038,u*1.09],[cx-.18,cy-.032,u*1.09]] as Vec[]
    }),wrapBoth(index ? pearl : blue))
  }
  box('High rear brake bar', [4.64,3.28,0],[.05,.047,1.96],red)
  if (corleone) {
    badge('Rear wing lettering','IL CAPO DEI CAPI',[4.62,3.88,0],[1.34,.128],Math.PI/2,'#e2d5be','#222328')
    tube('Red diffuser lip',[[4.93,.39,-1.14],[4.93,.32,-.69],[4.94,.46,-.51],[4.94,.46,.51],[4.93,.32,.69],[4.93,.39,1.14]],.013,redNeon)
    for (const z of [-.24,-.08,.08,.24]) {
      const tip = new T.Mesh(new T.TorusGeometry(.061,.009,8,24),chrome)
      tip.name='Quad diffuser exhaust tip'; tip.position.set(4.98,.36,z); tip.rotation.y=Math.PI/2; shell.add(tip)
    }
  } else if (bushido) {
    tube('Copper rear diffuser outline',[[4.94,.37,-.75],[4.94,.59,-.60],[4.94,.59,.60],[4.94,.37,.75]],.018,copper)
  } else if (!roofed) box('Mid rear brake bar', [4.666,1.92,0],[.048,.045,1.91],red)
  box('License plate surround', [4.787,.79,0],[.046,.31,.38],black)
  badge('Rear Kenyan plate', magma ? 'KDZ 777M' : race ? 'KDX 099F' : pharaoh ? 'KDU 330P' : bushido ? 'KDT-808J' : corleone ? 'KDP 254X' : sneaker ? 'KDX 067W' : 'KDW 033N', [4.815,.79,0],wrap ? [.48,.112] : [.347,.285],Math.PI/2,'#20180b',corleone ? '#e9e6dd' : '#f5be2c')
  for (const [n,x] of axles.entries()) {
    beam('Axle', [x,rimY,-1.03],[x,rimY,1.03],.083,chrome)
    for (const sign of [-1,1]) {
      const wheelZ = sign * (n ? 1.015 : 1.04)
      for (const z of n ? [wheelZ, sign * .715] : [wheelZ]) {
        beam(n ? 'Rear dual tyre' : 'Front single tyre', [x,rimY,z-.135],[x,rimY,z+.135],.507,rubber).geometry = new T.CylinderGeometry(.507,.507,.27,48)
        for(let k=0;k<4;k++) {
          const t = new T.Mesh(new T.TorusGeometry(.502,.012,7,48),tread)
          t.name = 'Circumferential tread'; t.position.set(x,rimY,z-.105+k*.07); shell.add(t)
        }
      }
      const face = wheelZ + sign*.139
      if (corleone) {
        const whitewall = new T.Mesh(new T.RingGeometry(.391,.472,56),wrapBoth(mat('#dedbd3',.02,.63)))
        whitewall.name='Ivory whitewall'; whitewall.position.set(x,rimY,face); shell.add(whitewall)
      }
      const ring = new T.Mesh(new T.TorusGeometry(.308,.027,9,48),wheelAlloy)
      ring.name = n ? 'Rear deep dish wheel lip' : 'Front alloy wheel lip'; ring.position.set(x,rimY,face); shell.add(ring)
      beam('Wheel barrel',[x,rimY,face-sign*.095],[x,rimY,face-sign*.005],.299,black)
      beam('Wheel hub',[x,rimY,face-sign*.04],[x,rimY,face+sign*.024],.102,wheelAlloy)
      for(let j=0;j<10;j++) {
        const a=j*Math.PI/5
        beam('Alloy spoke',[x+Math.cos(a)*.09,rimY+Math.sin(a)*.09,face-sign*.034],[x+Math.cos(a+.13)*.281,rimY+Math.sin(a+.13)*.281,face-sign*.006],n?.012:.023,wheelAlloy)
      }
    }
  }
  return bus
}
