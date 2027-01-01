import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, CircleGeometry, Color, ConeGeometry, CylinderGeometry, Group,
  HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, PointLight, Raycaster,
  RepeatWrapping, Scene, ShaderMaterial, SphereGeometry, SpotLight, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3, WebGLRenderer,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import gsap from "gsap";
import labels from "../assets/art/label-kaset.webp";
import { agedMaterial, FINISH, Lens } from "./aged";
import { writeDate } from "./calendar";
import { Television, type Channel } from "./television";

/* ---- Framing: shared with the still pictures and intro.css -------------- */
export const SCREEN = { width: .96, height: .72, y: 1.04, z: .335 };
export const SHOTS = {
  wide: { fov: 36, aspect: 2, from: new Vector3(0, 1.42, 4.05), at: new Vector3(0, 1.1, 0) },
  tall: { fov: 36, aspect: 9 / 16, from: new Vector3(0, 1.3, 4.6), at: new Vector3(0, 1.06, 0) },
};

export type RoomItem = "tv" | "game" | "lamp" | "fan" | "radio" | "tapes" | "phone" | "photo";

interface RoomOptions {
  /** For the pictures in public/room: no date yet, the set switched off, and colours left whole. */
  still?: boolean;
  /** The wallpaper of the computer behind the glass. */
  desktop?: string | null;
  shot?: keyof typeof SHOTS;
  onHover?: (item: RoomItem | null) => void;
  onItem?: (item: RoomItem) => void;
  onPlaying?: (playing: boolean) => void;
  /** Called when even the lowest quality cannot keep up. */
  onTooSlow?: () => void;
}

const INK = "#16133d", WOOD = "#6b3a1e", WOOD_DARK = "#3a1f13", WOOD_LIGHT = "#8a5229", WOOD_BACK = "#24130b", RATTAN = "#9a7440";
const BRASS = "#b08d4a", GILT = "#a8842f", CHROME = "#c9c6bd", CURTAIN = "#97402c", CURTAIN_FOLD = "#7d2f22", LACE = "#e9dfc4", JADE = "#1f5a50", LACQUER = "#8f1d18", CHINA = "#f0e4c4", BLACK = "#191613", SOOT = "#171412";
/** What a colour is made of. Everything else in the room is plastic. */
const MADE_OF: Record<string, number> = {
  [WOOD]: FINISH.wood, [WOOD_DARK]: FINISH.wood, [WOOD_LIGHT]: FINISH.wood, [WOOD_BACK]: FINISH.wood, [RATTAN]: FINISH.wood, [BRASS]: FINISH.metal, [GILT]: FINISH.metal, [CHROME]: FINISH.metal,
  [CURTAIN]: FINISH.cloth, [CURTAIN_FOLD]: FINISH.cloth, [LACE]: FINISH.cloth, [JADE]: FINISH.glazed, [LACQUER]: FINISH.glazed, [CHINA]: FINISH.glazed,
};

/** Collects coloured shapes and bakes them into one mesh, so a whole object is one draw call. */
class Parts {
  private list: BufferGeometry[] = [];
  add(geometry: BufferGeometry, color: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const part = geometry.index ? geometry.toNonIndexed() : geometry;
    part.deleteAttribute("uv");
    part.computeBoundingBox();
    const size = part.boundingBox!.getSize(new Vector3()), finish = MADE_OF[color] ?? FINISH.plastic;
    part.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
    const { r, g, b } = new Color(color), count = part.attributes.position.count, colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) colors.set([r, g, b], i * 3);
    part.setAttribute("color", new BufferAttribute(colors, 3));
    part.setAttribute("finish", new BufferAttribute(new Float32Array(count).fill(finish === FINISH.wood && size.y > size.x ? FINISH.upright : finish), 1));
    this.list.push(part);
    return this;
  }
  box(w: number, h: number, d: number, color: string, x = 0, y = 0, z = 0, round = 0, rx = 0, ry = 0, rz = 0) {
    return this.add(round ? new RoundedBoxGeometry(w, h, d, 3, round) : new BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz);
  }
  rod(top: number, bottom: number, h: number, color: string, x = 0, y = 0, z = 0, sides = 24, rx = 0, ry = 0, rz = 0) {
    return this.add(new CylinderGeometry(top, bottom, h, sides), color, x, y, z, rx, ry, rz);
  }
  wire(points: number[][], radius: number, color: string) {
    return this.add(new TubeGeometry(new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z))), 40, radius, 6), color);
  }
  bake(material: MeshStandardMaterial, shadow = true) {
    const mesh = new Mesh(mergeGeometries(this.list), material);
    this.list.forEach(part => part.dispose());
    mesh.castShadow = shadow; mesh.receiveShadow = true;
    return mesh;
  }
}

function painted(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  paint(canvas.getContext("2d")!);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace; texture.anisotropy = 4;
  return texture;
}
const rect = (ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
const blot = (ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number, turn = 0) => { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, w, h, turn, 0, 7); ctx.fill(); };
const fade = (ctx: CanvasRenderingContext2D, from: number, to: number, ...stops: Array<[at: number, color: string]>) => { const ramp = ctx.createLinearGradient(0, from, 0, to); stops.forEach(([at, color]) => ramp.addColorStop(at, color)); return ramp; };
/** The same stains and cracks on every visit. */
const dice = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const picture = (src: string) => new Promise<HTMLImageElement | null>(resolve => { const image = new Image(); image.onload = () => resolve(image); image.onerror = () => resolve(null); image.src = src; });

/** The room by lamplight, and when only the set is on. */
const LAMP_ON = { bulb: 3.4, key: 26, sky: .55, air: .16, tube: 1.5, shade: 1.25 }, LAMP_OFF = { bulb: 0, key: 2.4, sky: .34, air: .05, tube: 5, shade: 0 };

export function createRoom(canvas: HTMLCanvasElement, options: RoomOptions = {}) {
  const shot = SHOTS[options.shot ?? "wide"];
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: options.still });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  // Nothing that casts a shadow moves far: bake once, and again only when asked.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const scene = new Scene();
  scene.background = new Color("#120d0a");
  const lens = new Lens(renderer, options.still);
  const camera = new PerspectiveCamera(shot.fov, shot.aspect, .02, 14);
  const solid = agedMaterial();
  const items = {} as Record<RoomItem, Group>;
  const targets: Object3D[] = [];
  const item = (id: RoomItem, x: number, y: number, z: number, hit: [number, number, number, number?, number?, number?]) => {
    const group = new Group();
    group.position.set(x, y, z);
    const [w, h, d, cx = 0, cy = h / 2, cz = 0] = hit;
    const target = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial());
    target.position.set(cx, cy, cz); target.visible = false; target.userData.item = id;
    group.add(target); targets.push(target); scene.add(group);
    items[id] = group;
    return group;
  };

  /* ---- Shell: painted wall, skirting, cement tiles, rug ----------------- */
  const wallArt = painted(2048, 842, ctx => {
    const rand = dice(7), W = 2048, H = 842, line = Math.round(H * (1 - 1.18 / 3.7));
    ctx.fillStyle = fade(ctx, 0, line, [0, "#a99a72"], [.35, "#c9ba8e"], [1, "#c2b183"]); ctx.fillRect(0, 0, W, line);
    ctx.fillStyle = fade(ctx, line, H, [0, "#3f8178"], [1, "#28554f"]); ctx.fillRect(0, line, W, H - line);
    for (let i = 0; i < 5200; i++) { const x = rand() * W, y = rand() * H, s = 6 + rand() * 46; blot(ctx, rand() > .5 ? "rgba(255,244,205,.035)" : "rgba(66,44,18,.035)", x, y, s, s * (.4 + rand() * .7), rand() * 3); }
    // Damp creeping down from the ceiling.
    for (const [x, w, h] of [[640, 150, 250], [1330, 210, 200], [1010, 120, 120], [1560, 90, 280]]) for (let i = 0; i < 26; i++) {
      const stain = ctx.createRadialGradient(x, 60, 4, x, 60, w);
      stain.addColorStop(0, "rgba(92,66,24,.05)"); stain.addColorStop(.86, "rgba(92,66,24,.045)"); stain.addColorStop(1, "rgba(92,66,24,0)");
      ctx.save(); ctx.translate((rand() - .5) * w * .5, rand() * h * .4); ctx.scale(1, h / w); ctx.fillStyle = stain; ctx.fillRect(x - w, -60, w * 2, w * 2.4); ctx.restore();
    }
    for (let i = 0; i < 90; i++) { const x = rand() * W, y = rand() * 120, length = 40 + rand() * 260; ctx.fillStyle = fade(ctx, y, y + length, [0, "rgba(80,58,26,.12)"], [1, "rgba(80,58,26,0)"]); ctx.fillRect(x, y, 1 + rand() * 4, length); }
    // Hairline cracks, and paint chipped off the glossy part.
    ctx.strokeStyle = "rgba(70,50,26,.5)"; ctx.lineWidth = 1.2;
    for (let [x, y] of [[780, 0], [1240, 40], [560, 200], [1500, 160]]) { ctx.beginPath(); ctx.moveTo(x, y); for (let i = 0; i < 16; i++) ctx.lineTo(x += (rand() - .42) * 22, y += rand() * 18); ctx.stroke(); }
    for (let i = 0; i < 120; i++) { const x = rand() * W, y = line + rand() ** 2 * (H - line), s = 1 + rand() * 7; blot(ctx, rand() > .4 ? "rgba(196,184,146,.55)" : "rgba(24,44,40,.5)", x, y, s, s * .6, rand() * 3); }
    rect(ctx, "#23302c", 0, line - 5, W, 9); rect(ctx, "rgba(255,255,255,.12)", 0, line - 5, W, 2);
  });
  const wall = new Mesh(new PlaneGeometry(9, 3.7), new MeshStandardMaterial({ map: wallArt, roughness: .82 }));
  wall.position.set(0, 1.85, -.45); wall.receiveShadow = true; scene.add(wall);

  const tile = painted(256, 256, ctx => {
    rect(ctx, "#a8966c", 0, 0, 256, 256);
    ctx.fillStyle = "#6d2c20";
    for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256]]) { ctx.beginPath(); ctx.arc(x, y, 92, 0, 7); ctx.fill(); }
    ctx.fillStyle = "#23463f"; ctx.save(); ctx.translate(128, 128); ctx.rotate(Math.PI / 4); ctx.fillRect(-42, -42, 84, 84); ctx.restore();
    ctx.fillStyle = "#a8966c"; ctx.beginPath(); ctx.arc(128, 128, 17, 0, 7); ctx.fill();
    const rand = dice(3);
    for (let i = 0; i < 900; i++) { ctx.fillStyle = rand() > .5 ? "rgba(30,18,8,.09)" : "rgba(255,240,200,.05)"; ctx.fillRect(rand() * 256, rand() * 256, 1 + rand() * 14, 1 + rand() * 5); }
    ctx.strokeStyle = "#3f3423"; ctx.lineWidth = 6; ctx.strokeRect(0, 0, 256, 256);
  });
  tile.wrapS = tile.wrapT = RepeatWrapping; tile.repeat.set(24, 14);
  const floor = new Mesh(new PlaneGeometry(9, 5.2), new MeshStandardMaterial({ map: tile, roughness: .38 }));
  floor.rotation.x = -Math.PI / 2; floor.position.z = 2.1; floor.receiveShadow = true; scene.add(floor);
  const rugArt = painted(512, 256, ctx => {
    rect(ctx, "#5e1c1a", 0, 0, 512, 256);
    ctx.strokeStyle = "#a8842f"; ctx.lineWidth = 8; ctx.strokeRect(16, 16, 480, 224);
    ctx.strokeStyle = "#1c2b3c"; ctx.lineWidth = 14; ctx.strokeRect(36, 36, 440, 184);
    for (let x = 90; x < 450; x += 66) { ctx.save(); ctx.translate(x, 128); ctx.rotate(Math.PI / 4); rect(ctx, "#a8842f", -26, -26, 52, 52); rect(ctx, "#1c2b3c", -15, -15, 30, 30); ctx.restore(); }
    for (let y = 0; y < 256; y += 3) { ctx.fillStyle = "rgba(0,0,0,.16)"; ctx.fillRect(0, y, 512, 1); }
  });
  const rug = new Mesh(new BoxGeometry(2.7, .02, 1.15), new MeshStandardMaterial({ map: rugArt }));
  rug.position.set(0, .012, 1.12); rug.receiveShadow = true; scene.add(rug);

  /* ---- Cabinet ---------------------------------------------------------- */
  const still = new Parts();
  still.box(9, .16, .05, WOOD_DARK, 0, .08, -.42)
    .box(3.5, .07, .78, WOOD_LIGHT, 0, .5, 0, .02)           // top
    .box(3.4, .06, .72, WOOD_DARK, 0, .1, 0, .01)            // bottom shelf
    .box(3.36, .4, .04, WOOD_BACK, 0, .3, -.33);               // back
  for (const x of [-1.68, -.62, .62, 1.68]) still.box(.06, .4, .72, WOOD, x, .3, 0);
  for (const side of [-1, 1]) for (const drawer of [0, 1]) {
    const y = .205 + drawer * .18;
    still.box(.99, .165, .05, WOOD, side * 1.15, y, .345, .012).box(.87, .1, .02, WOOD_LIGHT, side * 1.15, y, .372, .008)
      .add(new SphereGeometry(.022, 16, 10), BRASS, side * 1.15, y, .4);
  }
  for (const x of [-1.6, 1.6]) for (const z of [-.28, .28]) still.rod(.035, .022, .1, WOOD_DARK, x, .05, z, 10);
  // Lace runner under the TV: a row of paper-white scallops.
  still.box(1.66, .008, .62, LACE, .12, .54, .06);
  for (let i = 0; i < 14; i++) still.add(new CylinderGeometry(.06, .06, .006, 18, 1, false, 0, Math.PI), LACE, -.65 + i * .1185, .515, .394, Math.PI / 2, 0, Math.PI / 2);

  /* ---- Window and curtains --------------------------------------------- */
  const night = painted(256, 224, ctx => {
    const rand = dice(21);
    ctx.fillStyle = fade(ctx, 0, 224, [0, "#070c1e"], [1, "#1d2c4d"]); ctx.fillRect(0, 0, 256, 224);
    blot(ctx, "#fff4c4", 176, 62, 27, 27); blot(ctx, "#0b1226", 164, 55, 24, 24);
    for (let i = 0; i < 16; i++) { ctx.globalAlpha = .4 + rand() * .6; rect(ctx, "#e9ecff", Math.floor(rand() * 256), Math.floor(rand() * 128), i % 4 ? 2 : 3, i % 4 ? 2 : 3); }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#0b1322"; ctx.beginPath(); ctx.moveTo(0, 224); ctx.lineTo(0, 150); ctx.quadraticCurveTo(60, 118, 118, 156); ctx.quadraticCurveTo(190, 112, 256, 148); ctx.lineTo(256, 224); ctx.fill();
    // The roof of a rumah gadang against the hills.
    ctx.fillStyle = "#04070f"; ctx.beginPath(); ctx.moveTo(34, 224); ctx.lineTo(34, 188); ctx.lineTo(14, 142);
    ctx.quadraticCurveTo(42, 182, 74, 150); ctx.quadraticCurveTo(100, 186, 126, 150); ctx.quadraticCurveTo(158, 182, 186, 142); ctx.lineTo(166, 188); ctx.lineTo(166, 224); ctx.fill();
    for (const x of [56, 92, 128]) rect(ctx, "#d98f34", x, 196, 14, 17);
  });
  const sky = new Mesh(new PlaneGeometry(.92, .8), new MeshBasicMaterial({ map: night }));
  sky.position.set(-1.42, 1.72, -.435); scene.add(sky);
  still.box(1.04, .07, .1, WOOD, -1.42, 1.29, -.4).box(1.04, .06, .07, WOOD, -1.42, 2.14, -.41)
    .box(.06, .86, .07, WOOD, -1.9, 1.72, -.41).box(.06, .86, .07, WOOD, -.94, 1.72, -.41)
    .box(.03, .8, .04, WOOD, -1.42, 1.72, -.41).box(.92, .03, .04, WOOD, -1.42, 1.8, -.41)
    .rod(.017, .017, 1.42, BRASS, -1.42, 2.22, -.33, 12, 0, 0, Math.PI / 2);
  for (const x of [-1.99, -.85]) for (let i = 0; i < 5; i++) still.rod(.036, .05, 1.0, i % 2 ? CURTAIN_FOLD : CURTAIN, x + (i - 2) * .052, 1.71, -.34 + (i % 2) * .025, 12);

  /* ---- Wall things ------------------------------------------------------ */
  const calendar = new Mesh(new PlaneGeometry(.36, .5), new MeshStandardMaterial({ map: painted(288, 400, ctx => {
    rect(ctx, "#d9cda8", 0, 0, 288, 400); rect(ctx, LACQUER, 0, 0, 288, 74); ctx.textAlign = "center";
    ctx.fillStyle = "#f3e3b4"; ctx.font = "bold 34px 'Times New Roman'"; ctx.fillText("TOKO MAS SEDERHANA", 144, 54, 256);
    if (!options.still) writeDate(ctx);
  }) }));
  calendar.position.set(1.72, 1.78, -.435); calendar.rotation.z = -.025; scene.add(calendar);

  const dial = new Mesh(new CircleGeometry(.155, 40), new MeshStandardMaterial({ map: painted(256, 256, ctx => {
    rect(ctx, "#d9cba0", 0, 0, 256, 256); ctx.translate(128, 128); ctx.fillStyle = INK;
    for (let i = 0; i < 12; i++) { ctx.fillRect(-(i % 3 ? 3 : 6), -114, i % 3 ? 6 : 12, i % 3 ? 14 : 24); ctx.rotate(Math.PI / 6); }
  }) }));
  dial.position.set(-.5, 1.96, -.4); scene.add(dial);
  still.add(new TorusGeometry(.165, .024, 12, 40), BRASS, -.5, 1.96, -.4);
  const hand = (length: number, width: number, color: string) => {
    const mesh = new Mesh(new PlaneGeometry(width, length).translate(0, length / 2 - .015, 0), new MeshBasicMaterial({ color }));
    mesh.position.set(-.5, 1.96, -.392); scene.add(mesh); return mesh;
  };
  const hour = hand(.085, .014, INK), minute = hand(.12, .01, INK), second = hand(.125, .004, "#c8321f");
  const setClock = () => {
    const now = options.still ? new Date(1998, 7, 17, 10, 9, 30) : new Date();
    const s = now.getSeconds(), m = now.getMinutes() + s / 60, h = now.getHours() + m / 60;
    second.rotation.z = -s * Math.PI / 30; minute.rotation.z = -m * Math.PI / 30; hour.rotation.z = -h * Math.PI / 6;
  };
  setClock();

  /* ---- Photo frame ------------------------------------------------------ */
  const photo = item("photo", 1.05, 1.9, -.42, [.5, .56, .12, 0, 0]);
  photo.add(new Parts().box(.46, .54, .04, BRASS, 0, 0, 0, .012).box(.38, .46, .02, "#cfc19a", 0, 0, .018).bake(solid));
  const portrait = painted(256, 320, ctx => rect(ctx, "#8d8aa8", 0, 0, 256, 320));
  const face = new Mesh(new PlaneGeometry(.32, .4), new MeshStandardMaterial({ map: portrait }));
  face.position.z = .03; photo.add(face);
  const loadPortrait = picture(`${import.meta.env.BASE_URL}profile.jpg`).then(image => {
    if (!image) return;
    const scale = Math.max(256 / image.naturalWidth, 320 / image.naturalHeight), w = image.naturalWidth * scale, h = image.naturalHeight * scale;
    (portrait.image as HTMLCanvasElement).getContext("2d")!.drawImage(image, (256 - w) / 2, (320 - h) / 3, w, h);
    portrait.needsUpdate = true;
  });

  /* ---- Television ------------------------------------------------------- */
  const tv = item("tv", 0, .545, 0, [1.46, 1.02, .7, .13, .5, 0]);
  const cy = SCREEN.y - .545, shell = new Parts();
  shell.box(1.44, .98, .5, WOOD_DARK, .13, .5, .02, .05).box(1.0, .74, .3, "#17140f", .1, .52, -.28, .08)
    .box(1.36, .9, .06, "#1a1714", .13, .5, .27, .03)
    .box(1.06, .82, .05, "#2b2722", 0, cy, .29, .025).box(.26, .82, .035, "#8b8371", .67, cy, .292, .015);
  for (let i = 0; i < 9; i++) shell.box(.19, .014, .02, BLACK, .67, cy - .31 + i * .033, .31);
  for (const x of [-.45, .71]) shell.box(.12, .04, .3, SOOT, x, .005, .02, .01);
  shell.box(.1, .03, .03, "#8f2a1c", .67, cy + .015, .315, .008);
  // Rabbit ears: the V in the logo.
  shell.rod(.07, .1, .07, BLACK, .13, 1.02, 0, 24)
    .rod(.007, .011, .66, CHROME, -.045, 1.33, 0, 8, 0, 0, .56).rod(.007, .011, .66, CHROME, .305, 1.33, 0, 8, 0, 0, -.56)
    .add(new SphereGeometry(.02, 12, 10), CHROME, -.222, 1.612, 0).add(new SphereGeometry(.02, 12, 10), CHROME, .482, 1.612, 0);
  tv.add(shell.bake(solid));
  const knob = (y: number) => {
    const mesh = new Parts().rod(.062, .07, .045, SOOT, 0, 0, 0, 28, Math.PI / 2).box(.014, .1, .02, CHROME, 0, .008, .026).bake(solid);
    mesh.position.set(.67, y, .325); tv.add(mesh); return mesh;
  };
  const channelKnob = knob(cy + .3); knob(cy + .13);

  const television = new Television(options.desktop);
  const uniforms = {
    map: { value: television.texture }, uPower: { value: 0 }, uNoise: { value: 0 }, uTime: { value: 0 }, uLines: { value: 1 }, uGlass: { value: 1 },
  };
  const glass = new PlaneGeometry(SCREEN.width, SCREEN.height, 24, 18);
  const points = glass.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i) / (SCREEN.width / 2), y = points.getY(i) / (SCREEN.height / 2);
    points.setZ(i, .035 * (1 - x * x) * (1 - y * y));
  }
  const tube = new Mesh(glass, new ShaderMaterial({
    uniforms,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `
      varying vec2 vUv; uniform sampler2D map; uniform float uPower, uNoise, uTime, uLines, uGlass;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 c = vUv * 2. - 1.;
        vec2 corner = max(abs(c) - vec2(.88, .84), 0.) / vec2(.12, .16);
        if (length(corner) > 1. && uGlass > .5) { gl_FragColor = vec4(.004, .003, .003, 1.); return; }
        // Switching on: a bright line opens into the picture.
        float open = smoothstep(.25, 1., uPower), wide = smoothstep(0., .3, uPower);
        vec2 p = vec2(c.x / max(wide, .001), c.y / max(open, .012));
        vec3 off = vec3(.055, .06, .085);
        vec3 color = off;
        if (abs(p.x) < 1. && abs(p.y) < 1. && uPower > .001) {
          vec2 bend = p * (1. + uGlass * .025 * dot(p.yx, p.yx));
          vec2 st = bend * .5 + .5;
          st.x += uNoise * .03 * (hash(vec2(floor(st.y * 90.), floor(uTime * 24.))) - .5);
          color = texture2D(map, clamp(st, 0., 1.)).rgb;
          float grain = hash(floor(st * vec2(220., 165.)) + floor(uTime * 24.));
          color = mix(color, vec3(grain), uNoise);
          color *= 1. - uLines * .16 * (.5 + .5 * sin(st.y * 360. * 3.14159));
          color *= 1. - uLines * .22 * dot(c * c, c * c) * .5;
          color += (1. - open) * .9;
        }
        // One hard-edged window reflection on the glass.
        float band = step(.62, c.x * .55 + c.y) * step(c.x * .55 + c.y, 1.02) + step(1.09, c.x * .55 + c.y) * step(c.x * .55 + c.y, 1.15);
        color += band * .045 * uGlass;
        gl_FragColor = vec4(pow(color, vec3(2.2)) * 1.25, 1.);
      }`,
  }));
  tube.position.set(0, cy, SCREEN.z - .015); tv.add(tube);

  /* ---- Console, tapes, lamp, radio, phone, fan -------------------------- */
  const game = item("game", -.92, .535, .1, [.42, .2, .5, 0, .09, .05]);
  game.add(new Parts().box(.36, .085, .27, "#c4b68e", 0, .045, -.04, .015).box(.34, .02, .1, "#6d1f27", 0, .092, -.08)
    .box(.2, .1, .03, "#6d1f27", 0, .13, -.08, .008).box(.16, .05, .005, "#c9b26a", 0, .135, -.063)
    .box(.045, .02, .02, "#8f2a1c", -.11, .05, .1).box(.045, .02, .02, "#6d1f27", -.04, .05, .1)
    .box(.21, .03, .1, "#cfc29b", .04, .02, .21, .012, 0, .16).box(.05, .01, .016, INK, -.025, .038, .222, 0, 0, .16).box(.016, .01, .05, INK, -.025, .038, .222, 0, 0, .16)
    .rod(.013, .013, .012, "#8f2a1c", .085, .038, .205, 14).rod(.013, .013, .012, "#8f2a1c", .118, .038, .19, 14)
    .wire([[-.1, .03, .1], [-.17, .012, .16], [-.12, .012, .23], [-.06, .02, .2]], .005, INK).bake(solid));

  const lamp = item("lamp", -1.43, .535, -.02, [.36, .68, .36]);
  lamp.add(new Parts().rod(.1, .115, .03, BRASS, 0, .015).add(new SphereGeometry(.1, 24, 16), JADE, 0, .13).rod(.018, .03, .16, BRASS, 0, .27)
    .rod(.004, .004, .1, BRASS, .06, .32, .02, 6).add(new SphereGeometry(.012, 8, 8), BRASS, .06, .265, .02).bake(solid));
  const shadeMaterial = new MeshStandardMaterial({ color: "#e2c48a", emissive: "#e07a22", emissiveIntensity: LAMP_ON.shade, side: 2 });
  const shade = new Mesh(new CylinderGeometry(.1, .18, .24, 28, 1, true), shadeMaterial);
  shade.position.y = .46; lamp.add(shade);

  const tapes = item("tapes", 0, .13, .1, [1.1, .3, .5, 0, .16, .06]);
  // The labels are one picture, written by hand and stacked in the order of the shelf.
  const spines = Array.from({ length: 6 }, () => painted(384, 96, ctx => rect(ctx, SOOT, 0, 0, 384, 96)));
  const tapeGroups = spines.map((map, i) => {
    const stacked = i > 2, x = stacked ? .28 : -.39 + i * .135, y = stacked ? .05 + (i - 3) * .078 : .15;
    const plastic = new MeshStandardMaterial({ color: SOOT }), label = new MeshStandardMaterial({ map });
    const tape = new Mesh(new BoxGeometry(.3, .073, .2), [plastic, plastic, plastic, plastic, label, plastic]);
    tape.position.set(x + (stacked ? (i % 2) * .02 : 0), y, .1);
    if (!stacked) tape.rotation.z = Math.PI / 2 - (i === 2 ? .12 : 0);
    if (i === 2) tape.position.x += .02;
    tape.castShadow = tape.receiveShadow = true; tapes.add(tape); return tape;
  });
  const loadLabels = picture(labels).then(sheet => spines.forEach((map, i) => {
    if (!sheet) return;
    (map.image as HTMLCanvasElement).getContext("2d")!.drawImage(sheet, 0, i * 96, 384, 96, 0, 0, 384, 96);
    map.needsUpdate = true;
  }));

  const radio = item("radio", 1.28, .535, .06, [.66, .42, .26]);
  const boombox = new Parts().box(.62, .29, .17, "#34322f", 0, .15, 0, .025).box(.56, .055, .02, BLACK, 0, .255, .083).box(.2, .13, .02, BLACK, 0, .125, .083, .006)
    .box(.14, .06, .01, "#8d877a", 0, .135, .096).rod(.014, .014, .012, "#fff", -.035, .135, .1, 12, Math.PI / 2).rod(.014, .014, .012, "#fff", .035, .135, .1, 12, Math.PI / 2)
    .wire([[-.26, .28, 0], [-.25, .38, 0], [0, .4, 0], [.25, .38, 0], [.26, .28, 0]], .012, BLACK).rod(.004, .004, .44, CHROME, .4, .46, -.06, 6, 0, 0, -.85);
  for (let i = 0; i < 9; i++) boombox.box(.004, .04, .005, "#c9b26a", -.24 + i * .06, .255, .096);
  for (let i = 0; i < 5; i++) boombox.box(.032, .02, .03, "#cfc29b", -.08 + i * .04, .04, .085);
  radio.add(boombox.bake(solid));
  const cones = [-.2, .2].map(x => {
    const cone = new Parts().rod(.092, .092, .02, "#8d877a", 0, 0, 0, 32, Math.PI / 2).rod(.08, .08, .02, SOOT, 0, 0, .006, 32, Math.PI / 2)
      .add(new ConeGeometry(.035, .02, 24), "#8d877a", 0, 0, .022, Math.PI / 2).bake(solid);
    cone.position.set(x, .13, .088); radio.add(cone); return cone;
  });

  // Phone on a rattan stool at the right.
  still.rod(.21, .21, .04, WOOD_LIGHT, 1.98, .6, .04, 32).rod(.19, .19, .03, WOOD, 1.98, .22, .04, 32);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; still.rod(.014, .014, .58, RATTAN, 1.98 + Math.cos(a) * .165, .3, .04 + Math.sin(a) * .165, 8); }
  const phone = item("phone", 1.97, .62, .04, [.4, .3, .32]);
  phone.rotation.y = -.35;
  phone.add(new Parts().box(.29, .07, .23, LACQUER, 0, .035, 0, .022).box(.2, .08, .13, LACQUER, 0, .09, -.03, .025)
    .rod(.076, .082, .02, LACE, 0, .094, .06, 28, .55).rod(.03, .03, .012, "#cfc29b", 0, .108, .068, 18, .55)
    .wire([[-.14, .05, 0], [-.2, .02, .06], [-.17, .012, .13], [-.21, .012, .18]], .007, INK).bake(solid));
  const receiver = new Parts().box(.3, .035, .045, LACQUER, 0, .035, 0, .014).box(.075, .05, .062, LACQUER, -.12, .008, 0, .018).box(.075, .05, .062, LACQUER, .12, .008, 0, .018).bake(solid);
  receiver.position.set(0, .15, -.03); phone.add(receiver);

  const fan = item("fan", -1.97, 0, -.06, [.62, 1.42, .4, 0, .72]);
  fan.add(new Parts().rod(.2, .22, .035, "#3b6a6c", 0, .018).rod(.02, .026, .98, "#bfb594", 0, .5).box(.1, .1, .12, "#3b6a6c", 0, 1, .02, .02).bake(solid));
  const head = new Group(); head.position.set(0, 1.12, .06); fan.add(head);
  const cage = new Parts().rod(.075, .06, .16, "#3b6a6c", 0, 0, -.08, 24, Math.PI / 2).rod(.045, .045, .014, "#c9b26a", 0, 0, .092, 24, Math.PI / 2);
  for (const [r, z] of [[.27, .02], [.27, .055], [.19, .082], [.11, .09]]) cage.add(new TorusGeometry(r, .005, 6, 44), "#bfb594", 0, 0, z);
  for (let i = 0; i < 20; i++) cage.add(new BoxGeometry(.004, .23, .004), "#bfb594", 0, .155, .075, 0, 0, i * Math.PI / 10);
  head.add(cage.bake(solid));
  const blades = new Parts();
  for (let i = 0; i < 3; i++) blades.add(new CylinderGeometry(.1, .1, .008, 20).rotateX(Math.PI / 2).scale(.8, 1.15, 1).rotateY(.35).translate(0, .125, .04).rotateZ(i * Math.PI * 2 / 3), "#7c9c93");
  const rotor = blades.bake(solid, false); head.add(rotor);

  scene.add(still.bake(solid));

  // A biscuit tin and plastic flowers live on top of every set.
  const tin = new Group();
  tin.position.set(-.33, 1.535, -.02); tin.rotation.y = .12;
  tin.add(new Parts().box(.34, .23, .2, LACQUER, 0, .115, 0, .03).box(.35, .035, .21, GILT, 0, .222, 0, .014).box(.345, .02, .205, GILT, 0, .012, 0, .008).bake(solid));
  const tinArt = new Mesh(new PlaneGeometry(.27, .15), new MeshStandardMaterial({ roughness: .35, map: painted(432, 240, ctx => {
    rect(ctx, LACQUER, 0, 0, 432, 240); blot(ctx, "#d8b45a", 216, 128, 196, 100); blot(ctx, "#e6d3a0", 216, 128, 184, 90);
    ctx.fillStyle = LACQUER; ctx.textAlign = "center";
    ctx.font = "italic bold 62px 'Times New Roman'"; ctx.fillText("Biskuit", 216, 122);
    ctx.font = "bold 30px 'Times New Roman'"; ctx.fillText("KALENG KELUARGA", 216, 162);
    ctx.font = "italic 22px 'Times New Roman'"; ctx.fillText("Netto 1600 gr", 216, 192);
  }) }));
  tinArt.position.set(0, .115, .103); tin.add(tinArt); scene.add(tin);
  const vase = new Parts().rod(.035, .05, .12, CHINA, .6, 1.6, -.02, 20).rod(.05, .035, .05, CHINA, .6, 1.68, -.02, 20), petal = dice(11);
  for (let i = 0; i < 11; i++) {
    const turn = petal() * 6.28, away = .03 + petal() * .1, x = .6 + Math.cos(turn) * away, z = -.02 + Math.sin(turn) * away * .6, y = 1.8 + petal() * .13;
    vase.wire([[.6, 1.7, -.02], [.6 + (x - .6) * .5, 1.76, z], [x, y, z]], .004, "#2f5a34").add(new SphereGeometry(.026, 8, 6).scale(1, .7, 1), ["#a83a52", "#c9843a", "#b7b08a"][i % 3], x, y, z)
      .add(new SphereGeometry(.01, 6, 5), "#c9b26a", x, y + .014, z + .014);
    if (i % 2) vase.add(new SphereGeometry(.03, 6, 4).scale(1, .16, .5), "#2f5a34", (x + .6) / 2 + .02, 1.76, z, 0, turn, .5);
  }
  scene.add(vase.bake(solid));

  /* ---- Light ------------------------------------------------------------ */
  const pmrem = new PMREMGenerator(renderer), surroundings = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  pmrem.dispose(); scene.environment = surroundings; scene.environmentIntensity = LAMP_ON.air;
  const ambient = new HemisphereLight("#7f8fb0", "#4a2a18", LAMP_ON.sky); scene.add(ambient);
  const key = new SpotLight("#ffc27a", LAMP_ON.key, 9, .8, .7, 1.8);
  key.position.set(-1.9, 2.95, 2.5); key.target.position.set(.05, .75, 0); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.camera.near = 1; key.shadow.camera.far = 7; key.shadow.normalBias = .02; key.shadow.radius = 4;
  scene.add(key, key.target);
  const bulb = new PointLight("#ff8f33", LAMP_ON.bulb, 3.2, 1.7); bulb.position.set(-1.43, 1.0, .12); scene.add(bulb);
  const glow = new PointLight("#7fb6d8", 0, 3.4, 1.4); glow.position.set(0, .95, 1.0); scene.add(glow);

  /* ---- State ------------------------------------------------------------ */
  const state = { progress: 0, fan: 1, spin: 1, lean: 0, playing: false, lampOn: true, music: false, on: false };
  const pointer = new Vector2(), drift = new Vector2(), ray = new Raycaster(), from = new Vector3(), at = new Vector3(), end = new Vector3(), lookEnd = new Vector3(0, SCREEN.y, 0);
  let hovered: RoomItem | null = null, width = 1, height = 1, awakeUntil = 0, tvClock = 0, frame = 0, running = false;
  let slowFrames = 0, counted = 0, badWindows = 0, settled = 0, tuneTimer: gsap.core.Tween | undefined;
  const wake = (ms = 700) => { awakeUntil = Math.max(awakeUntil, performance.now() + ms); };

  function place() {
    const p = state.progress;
    // Fill the view: whichever side of the 4:3 glass runs out first sets the distance.
    const reach = Math.min(SCREEN.height, SCREEN.width / camera.aspect) * .43 / Math.tan(camera.fov * Math.PI / 360);
    end.set(0, SCREEN.y, SCREEN.z + .02 + reach);
    const close = state.lean * .62;
    const t = Math.max(p, close);
    from.copy(shot.from).lerp(end, t);
    // Swing slightly to the left on the way in, straight again at the glass.
    from.x += Math.sin(Math.PI * t) * -.42 * (1 - state.lean) + drift.x * .3 * (1 - t);
    from.y += drift.y * .14 * (1 - t);
    at.copy(shot.at).lerp(lookEnd, Math.min(1, t * 1.5));
    at.x += drift.x * .1 * (1 - t);
    camera.position.copy(from); camera.lookAt(at);
    // Scanlines and curved glass would turn to moiré and black corners this close.
    uniforms.uLines.value = 1 - gsap.utils.clamp(0, 1, (p - .72) / .2);
    uniforms.uGlass.value = p > .9 ? 0 : 1;
  }

  /** The box on the page, and the size of one pixel of the page in it: that is all the detail there is to draw. */
  function resize(w: number, h: number, pixel = 1) {
    width = Math.max(1, Math.round(w / pixel)); height = Math.max(1, Math.round(h / pixel));
    renderer.setSize(width, height, false); lens.resize(width, height);
    canvas.style.width = `${width * pixel}px`; canvas.style.height = `${height * pixel}px`;
    camera.aspect = width / height;
    // Same crop as object-fit: cover on the still picture.
    const half = Math.tan(shot.fov * Math.PI / 360);
    camera.fov = Math.atan(camera.aspect > shot.aspect ? half * shot.aspect / camera.aspect : half) * 360 / Math.PI;
    camera.updateProjectionMatrix(); place(); wake();
  }

  function measure(delta: number) {
    // Page load, jumps and tab switches say nothing about the graphics card.
    if (delta > 250 || performance.now() < settled) { counted = slowFrames = 0; return; }
    counted++; if (delta > 24) slowFrames++;
    if (counted < 50) return;
    const slow = slowFrames / counted; counted = slowFrames = 0;
    if (slow < .4) { badWindows = 0; return; }
    if (!lens.relax() && slow > .85 && ++badWindows >= 4) options.onTooSlow?.();
  }

  const tick = (_time: number, delta: number) => {
    const now = performance.now(), seconds = Math.min(delta, 100) / 1000;
    frame++;
    const busy = now < awakeUntil || state.playing;
    if (busy) measure(delta);
    // Nobody is touching anything: half the frames are enough for a fan and a TV.
    else if (frame % 2) return;
    const step = busy ? seconds : seconds * 2;
    drift.x += (pointer.x - drift.x) * Math.min(1, step * 4); drift.y += (pointer.y - drift.y) * Math.min(1, step * 4);
    state.spin += (state.fan - state.spin) * Math.min(1, step * 1.6);
    rotor.rotation.z -= state.spin * step * 13;
    head.rotation.y = .35 + Math.sin(now / 1900) * .3 * Math.min(1, state.spin);
    if (state.music) cones.forEach((cone, i) => cone.scale.setScalar(1 + .06 * Math.abs(Math.sin(now / 130 + i))));
    uniforms.uTime.value = now / 1000 % 100;
    tvClock += step;
    if (state.on && tvClock > (state.playing ? .015 : .04)) { television.draw(tvClock); tvClock = 0; setClock(); }
    place();
    lens.render(scene, camera);
  };

  function tune(channel: Channel, burst = .28) {
    if (television.channel === channel && channel !== "game") return;
    tuneTimer?.kill();
    uniforms.uNoise.value = 1; wake(1200);
    gsap.to(channelKnob.rotation, { z: `-=${Math.PI / 4}`, duration: .22, ease: "steps(3)" });
    television.tune(channel);
    tuneTimer = gsap.to(uniforms.uNoise, { value: 0, duration: burst, delay: .12, ease: "power2.in" });
  }

  function setPlaying(playing: boolean) {
    if (state.playing === playing) return;
    state.playing = playing; wake(1500);
    gsap.to(state, { lean: playing ? 1 : 0, duration: 1.1, ease: "power3.inOut" });
    tune(playing ? "game" : "ident");
    options.onPlaying?.(playing);
  }

  const wiggle = (id: RoomItem, vars: gsap.TweenVars) => { wake(1200); gsap.killTweensOf(items[id].rotation, "z"); gsap.fromTo(items[id].rotation, { z: 0 }, { ...vars, overwrite: "auto", onComplete: () => { items[id].rotation.z = 0; } }); };
  function use(id: RoomItem) {
    if (!state.on) return;
    wake(1500);
    if (id === "tv") {
      if (state.playing) { if (television.channel === "game") television.tune("game"); return; }
      const order: Channel[] = ["ident", "works", "bars"];
      tune(order[(order.indexOf(television.channel) + 1) % order.length]);
    }
    if (id === "game") setPlaying(!state.playing);
    if (id === "lamp") {
      state.lampOn = !state.lampOn;
      const light = state.lampOn ? LAMP_ON : LAMP_OFF, duration = .18;
      gsap.to(bulb, { intensity: light.bulb, duration }); gsap.to(key, { intensity: light.key, duration }); gsap.to(ambient, { intensity: light.sky, duration });
      gsap.to(scene, { environmentIntensity: light.air, duration }); gsap.to(glow, { intensity: light.tube, duration }); gsap.to(shadeMaterial, { emissiveIntensity: light.shade, duration });
    }
    if (id === "fan") state.fan = state.fan === 0 ? 1 : state.fan === 1 ? 2.6 : 0;
    if (id === "phone") {
      gsap.timeline().to(receiver.position, { y: .23, duration: .16, ease: "power2.out" }).to(receiver.rotation, { z: .12, duration: .05, repeat: 7, yoyo: true }, 0).to(receiver.position, { y: .15, duration: .16, ease: "power2.in" }).set(receiver.rotation, { z: 0 });
    }
    if (id === "tapes") gsap.timeline().to(tapeGroups[1].position, { z: .24, duration: .22, ease: "back.out(2)" }).to(tapeGroups[1].position, { z: .1, duration: .25 }, .5);
    if (id === "photo") wiggle("photo", { z: .06, duration: .09, repeat: 5, yoyo: true });
    options.onItem?.(id);
  }

  function hover(id: RoomItem | null) {
    if (hovered === id) return;
    const lift = (which: RoomItem, up: boolean) => {
      if (which === "tv") return;
      gsap.to(items[which].scale, { x: up ? 1.06 : 1, y: up ? 1.06 : 1, z: up ? 1.06 : 1, duration: .28, ease: up ? "back.out(3)" : "power2.out", overwrite: true });
    };
    if (hovered) lift(hovered, false);
    if (id) lift(id, true);
    hovered = id; wake(); options.onHover?.(id);
  }

  /** x and y in 0..1 of the canvas. */
  function pick(x: number, y: number): RoomItem | null {
    ray.setFromCamera(new Vector2(x * 2 - 1, 1 - y * 2), camera);
    return (ray.intersectObjects(targets, false)[0]?.object.userData.item as RoomItem | undefined) ?? null;
  }

  if (options.still) { glow.intensity = 0; }
  place();

  return {
    /** The graphics card gets its programs ready on the side, so the intro in front does not stutter. */
    ready: Promise.all([loadPortrait, loadLabels, television.ready, document.fonts.ready]).then(() => renderer.compileAsync(scene, camera)),
    resize,
    render: () => { place(); lens.render(scene, camera); },
    start() { if (!running) { running = true; settled = performance.now() + 1200; wake(); gsap.ticker.add(tick); } },
    stop() { if (running) { running = false; gsap.ticker.remove(tick); } },
    /** 0 is the whole room, 1 is inside the picture. */
    setProgress(progress: number) {
      state.progress = progress; wake();
      if (progress > .04 && state.playing) setPlaying(false);
      if (progress > .5 && state.on) tune("site", .4); else if (progress < .4 && television.channel === "site") tune("ident");
      if (progress > .02) hover(null);
    },
    /** instant: the intro already showed the set warming up. */
    power(instant = false) {
      if (state.on) return;
      state.on = true; television.tune("ident"); wake(2600);
      const tube = state.lampOn ? LAMP_ON.tube : LAMP_OFF.tube;
      if (instant) { uniforms.uPower.value = 1; glow.intensity = tube; television.draw(1.4); return; }
      gsap.to(uniforms.uPower, { value: 1, duration: .75, ease: "power2.inOut" });
      gsap.to(glow, { intensity: tube, duration: .5, delay: .3 });
    },
    move(x: number, y: number) {
      if (!state.playing) pointer.set(x * 2 - 1, 1 - y * 2); else pointer.set(0, 0);
      television.pointer = gsap.utils.clamp(0, 1, (x - .28) / .44);
      wake(); hover(state.on && state.progress < .02 ? pick(x, y) : null);
    },
    click(x: number, y: number) { const id = state.progress < .02 ? pick(x, y) : null; if (id) use(id); return id; },
    leave() { pointer.set(0, 0); hover(null); },
    use, stopGame: () => setPlaying(false),
    setMusic(playing: boolean) { state.music = playing; },
    /** For the picture that stands in for the room: the screen, as fractions of its height, and the page of the calendar, as a matrix in fractions of its size. */
    project() {
      const corner = (x: number, y: number) => new Vector3(x, y, SCREEN.z).project(camera);
      const a = corner(-SCREEN.width / 2, SCREEN.y + SCREEN.height / 2), b = corner(SCREEN.width / 2, SCREEN.y - SCREEN.height / 2);
      const [p, q, r] = [[-.18, .25], [.18, .25], [-.18, -.25]].map(([x, y]) => { const at = calendar.localToWorld(new Vector3(x, y, 0)).project(camera); return { x: (at.x + 1) / 2, y: (1 - at.y) / 2 }; });
      return { width: (b.x - a.x) / 2 * camera.aspect, height: (a.y - b.y) / 2, offsetY: -(a.y + b.y) / 4, calendar: [(q.x - p.x) / 288, (q.y - p.y) / 288, (r.x - p.x) / 400, (r.y - p.y) / 400, p.x, p.y] };
    },
    stats: () => ({ width, height, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }),
    dispose() {
      this.stop(); tuneTimer?.kill(); television.dispose();
      scene.traverse(object => {
        if (!(object instanceof Mesh)) return;
        object.geometry.dispose();
        for (const material of [object.material].flat()) { (material as MeshStandardMaterial).map?.dispose(); material.dispose(); }
      });
      surroundings.dispose(); lens.dispose(); renderer.dispose();
    },
  };
}
export type Room = ReturnType<typeof createRoom>;
