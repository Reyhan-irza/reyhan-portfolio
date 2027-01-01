// A small studio for the objects on the page: built in three.js, lit like a product photo of 1998, kept as a picture.
import {
  ACESFilmicToneMapping, CanvasTexture, DirectionalLight, Group, HemisphereLight, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, OrthographicCamera, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator,
  Scene, ShadowMaterial, Shape, ShapeGeometry, SRGBColorSpace, WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { sheet } from "./kit.js";

/** A rectangle around (x, y) with round corners. */
export function rounded(w, h, r, x = 0, y = 0, shape = new Shape()) {
  const l = x - w / 2, b = y - h / 2;
  shape.moveTo(l + r, b); shape.lineTo(l + w - r, b); shape.absarc(l + w - r, b + r, r, -Math.PI / 2, 0, false); shape.lineTo(l + w, b + h - r); shape.absarc(l + w - r, b + h - r, r, 0, Math.PI / 2, false);
  shape.lineTo(l + r, b + h); shape.absarc(l + r, b + h - r, r, Math.PI / 2, Math.PI, false); shape.lineTo(l, b + r); shape.absarc(l + r, b + r, r, Math.PI, Math.PI * 1.5, false);
  return shape;
}
/** A printed sheet as a texture. */
export const print = (w, h, paint) => { const [canvas, c] = sheet(w, h); paint(c); const map = new CanvasTexture(canvas); map.colorSpace = SRGBColorSpace; map.anisotropy = 8; return map; };
/** Gives a flat shape the whole of a printed sheet. */
export const printed = (shape, w, h, x = 0, y = 0) => { const flat = new ShapeGeometry(shape, 12), at = flat.attributes.position, uv = flat.attributes.uv; for (let i = 0; i < at.count; i++) uv.setXY(i, (at.getX(i) - x) / w + .5, (at.getY(i) - y) / h + .5); return flat; };
/** Moulded plastic with a lacquered skin, and matte things. */
export const plastic = (color, roughness = .34, clearcoat = .5) => new MeshPhysicalMaterial({ color, roughness, clearcoat, clearcoatRoughness: .22 });
export const matte = (color, roughness = 1, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness });

/**
 * One picture of `build(add, scene)`. The sheet is `w` by `h` units with the origin at [ox, oy] from its left and its foot;
 * what stands at z = 0 comes out at exactly that size. `lift` raises the camera without tilting it, like the shift lens
 * of a product photographer: fronts stay square and the tops come into view.
 */
export function shoot({ w, h, ox = w / 2, oy = h / 2, scale, lift, away = 900, sun = [-30, 42, 90], reach = 70, wall, floor, strength = .6, light = 2.4, fill = .5, environment = .36, exposure = .95, quality = .88 }, build) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(w * scale * 2, h * scale * 2, false); renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = exposure; renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene(), group = new Group(), pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .03).texture; scene.environmentIntensity = environment; scene.add(group);
  let eye;
  if (lift === undefined) { eye = new OrthographicCamera(-ox, w - ox, h - oy, -oy, 1, 4000); eye.position.z = away; }
  else {
    eye = new PerspectiveCamera(); eye.position.set(0, lift, away); const near = away * .2, k = near / away;
    eye.projectionMatrix.makePerspective(-ox * k, (w - ox) * k, (h - oy - lift) * k, (-oy - lift) * k, near, away * 4); eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert(); eye.updateMatrixWorld();
  }
  const add = (shape, material, x = 0, y = 0, z = 0) => { const mesh = new Mesh(shape, material); mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); return mesh; };
  build(add, scene, group);
  const catcher = (place) => { const plane = new Mesh(new PlaneGeometry(w * 8, h * 8), new ShadowMaterial({ opacity: strength })); place(plane); plane.receiveShadow = true; scene.add(plane); };
  if (wall !== undefined) catcher(plane => { plane.position.z = wall; });
  if (floor !== undefined) catcher(plane => { plane.rotation.x = -Math.PI / 2; plane.position.y = floor; });
  const key = new DirectionalLight("#fff0d2", light); key.position.set(...sun); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.normalBias = reach / 460;
  Object.assign(key.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: reach * 6 }); scene.add(key, new HemisphereLight("#dfe8ff", "#6b4a2a", fill));
  renderer.render(scene, eye);
  const [canvas, c] = sheet(w * scale, h * scale); c.imageSmoothingQuality = "high"; c.drawImage(renderer.domElement, 0, 0, canvas.width, canvas.height); renderer.dispose();
  return { canvas, quality };
}
