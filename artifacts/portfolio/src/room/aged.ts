import { HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshStandardMaterial, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderTarget, type Camera, type WebGLRenderer } from "three";

/** What a surface is made of. Wood has its grain along the longest side of the plank. */
export const FINISH = { plastic: 0, wood: 1, upright: 2, metal: 3, cloth: 4, glazed: 5 };

const NOISE = `
  float h31(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float vn(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) { return vn(p) * .55 + vn(p * 2.1 + 7.) * .28 + vn(p * 4.3 + 19.) * .17; }
`;

/** One material for everything in the room that has been in use for years: grain, yellowed plastic, corners rubbed bright. */
export function agedMaterial() {
  const material = new MeshStandardMaterial({ vertexColors: true });
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float finish; varying float vFinish; varying vec3 vSpot;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvFinish = finish; vSpot = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying float vFinish; varying vec3 vSpot;${NOISE}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        float dirt = fbm(vSpot * 4.2);
        if (vFinish < .5) {
          diffuseColor.rgb *= .84 + .26 * dirt;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.04, .93, .7), smoothstep(.42, .72, dirt) * .7);
          diffuseColor.rgb *= .95 + .1 * vn(vSpot * 95.);
        } else if (vFinish < 2.5) {
          vec3 q = vFinish < 1.5 ? vSpot.xyz : vSpot.yxz;
          float grain = fbm(q * vec3(1.3, 17., 17.)), ring = .5 + .5 * sin(q.y * 62. + q.z * 40. + grain * 13.);
          diffuseColor.rgb *= (.5 + .72 * grain + .2 * ring * grain) * (.9 + .16 * vn(q * vec3(6., 240., 240.)));
        } else if (vFinish > 3.5 && vFinish < 4.5) {
          diffuseColor.rgb *= (.8 + .3 * dirt) * (.88 + .2 * step(.5, fract(vSpot.x * 70.)) * step(.5, fract(vSpot.y * 70.)));
        }
        if (vFinish < 2.5) diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.5 + .035, smoothstep(.12, .7, length(fwidth(vNormal))) * .55);`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        roughnessFactor = vFinish < .5 ? .5 + .25 * dirt : vFinish < 2.5 ? .34 + .4 * dirt : vFinish < 3.5 ? .3 : vFinish < 4.5 ? .95 : .16;`)
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = vFinish > 2.5 && vFinish < 3.5 ? .85 : 0.;");
  };
  return material;
}

/** Takes the picture in the coarse pixels of the page, prints it like an old film and lays it down in few colours. */
export class Lens {
  private target = new WebGLRenderTarget(4, 4, { type: HalfFloatType, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, samples: 4 });
  private stage = new Scene();
  private eye = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private uniforms = { frame: { value: this.target.texture }, size: { value: new Vector2(4, 4) }, plain: { value: 0 } };
  private sheet = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms: this.uniforms, depthTest: false, depthWrite: false,
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `
      varying vec2 vUv; uniform sampler2D frame; uniform vec2 size; uniform float plain;
      const int BAYER[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
      vec3 film(vec3 c) { c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }
      void main() {
        ivec2 p = ivec2(vUv * size);
        vec3 c = texelFetch(frame, p, 0).rgb;
        // Lamps and the tube bleed a little into the dark around them, by the same share at any size.
        float far = log2(size.y / 384.);
        c = film(c + max(textureLod(frame, vUv, 4. + far).rgb * .5 + textureLod(frame, vUv, 5.5 + far).rgb * .5 - .32, 0.) * .5);
        c = mix(vec3(dot(c, vec3(.299, .587, .114))), c, .96) * vec3(.97, .95, .9) + vec3(.03, .025, .035);
        vec2 q = vUv * 2. - 1.; c *= 1. - .204 * dot(q * q, q * q);
        int y = int(size.y) - 1 - p.y;
        if (plain < .5) c = floor(c * vec3(8., 8., 7.) + (float(BAYER[(y & 3) * 4 + (p.x & 3)]) + .5) / 16.) / vec3(8., 8., 7.);
        gl_FragColor = vec4(c, 1.);
      }`,
  }));
  /** `smooth` leaves the colours whole, for pictures that are laid down later at whatever size they are shown. */
  constructor(private renderer: WebGLRenderer, smooth = false) { this.uniforms.plain.value = smooth ? 1 : 0; this.stage.add(this.sheet); }
  resize(width: number, height: number) { this.target.setSize(width, height); this.uniforms.size.value.set(width, height); }
  /** Gives up soft edges on a graphics card that cannot keep up. Returns whether there was anything to give up. */
  relax() {
    if (!this.target.samples) return false;
    this.target.dispose(); this.target.samples = 0;
    return true;
  }
  render(scene: Scene, camera: Camera) {
    this.renderer.setRenderTarget(this.target); this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(null); this.renderer.render(this.stage, this.eye);
  }
  dispose() { this.target.dispose(); this.sheet.geometry.dispose(); this.sheet.material.dispose(); }
}
