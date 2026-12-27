/* The last step of every frame: exposure, film grain, a slightly bent lens, and your eyelids. */
(root => {
/* a: time, exposure, eyelids, grain. b: lens bend, blur, fade to black, warmth through the lids. c: lift, flash, night vision. band: the tear */
BABYLON.Effect.ShadersStore.filmFragmentShader = `precision highp float;
varying vec2 vUV; uniform sampler2D textureSampler; uniform vec2 size; uniform vec4 a, b, c, band; uniform float flip; ${NIGHTVISION}
float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 film(vec3 x) { float l = dot(x, vec3(.24, .67, .09)); x = mix(vec3(l), x, 1.06); x = max(x, 0.); vec3 y = 1. - exp(-x * 1.25); float k = smoothstep(.55, 1.6, l); y = mix(y, vec3(dot(y, vec3(.333))), k * .55); y = pow(y, vec3(.4545)); return mix(y, y * y * (3. - 2. * y), .32); }
void main() {
  vec2 q = vUV - .5; q.x *= 1. - 2. * flip; float r2 = dot(q, q); vec2 u = .5 + q * (1. + b.x * (r2 - .25)); vec3 s;
  if (c.z > .5) { s = night(textureSampler, u, a.x, band, 1., 3.6, c.w); s = s * s; s = pow(max(s, 0.), vec3(.5)); } else {
  float ca = .0016 * r2 * 4.; vec2 d = q * ca; s = vec3(texture2D(textureSampler, u + d).r, texture2D(textureSampler, u).g, texture2D(textureSampler, u - d).b);
  if (b.y > .001) { vec3 m = s; float w = 1.; for (int i = 0; i < 12; i++) { float an = float(i) * 2.4, ra = sqrt(float(i) + .5) * b.y * .004; m += texture2D(textureSampler, u + vec2(cos(an), sin(an) * size.x / size.y) * ra).rgb; w += 1.; } s = m / w; }
  s = film(s * a.y * (1. - r2 * 1.15)); } s = s * (1. - c.x) + c.x * vec3(.055, .06, .07);
  float g = h(gl_FragCoord.xy + fract(a.x * 7.13) * 511.) + h(gl_FragCoord.xy * .5 + fract(a.x * 3.7) * 311.) - 1., l = dot(s, vec3(.333)); s += g * a.w * (.035 + .05 * sqrt(l)) * (1. - l * .6);
  float open = 1. - a.z, e = 1.25 * open - (abs(q.y) * 2. + (q.x * q.x) * 1.3 * (1. - open * .6)); float lid = smoothstep(-.02, .28 * open + .02, e); if (open <= 0.) lid = 0.;
  vec3 dark = vec3(.006, .002, .002) * (1. + .8 * sin(a.x * .7 + q.x * 5.) * sin(a.x * .43 + q.y * 7.)) + b.w * mix(vec3(.55, .07, .02), vec3(.62, .27, .10), smoothstep(.6, 1.9, b.w)) * exp(-3.2 * ((q.x - c.w) * (q.x - c.w) + q.y * q.y * .5)) * (.85 + .15 * sin(q.x * 3. + a.x)); s = mix(dark + g * .006, s, lid); s = mix(s, vec3(1.), c.y); gl_FragColor = vec4(s * (1. - b.z), 1.);
}`;
class Film {
  constructor(camera, engine) {
    this.time = 0; this.exposure = 5; this.lids = 0; this.grain = 1; this.bend = .10; this.blur = 0; this.fade = 0; this.warm = 0; this.lift = 0; this.flash = 0; this.nv = 0; this.band = [.5, 0, 0, 1]; const half = engine.getCaps().textureHalfFloatRender;
    const p = this.pp = new BABYLON.PostProcess('film', 'film', ['size', 'a', 'b', 'c', 'band', 'flip'], null, 1, camera, BABYLON.Texture.BILINEAR_SAMPLINGMODE, engine, false, null, half ? BABYLON.Constants.TEXTURETYPE_HALF_FLOAT : BABYLON.Constants.TEXTURETYPE_UNSIGNED_BYTE); p.samples = 4;
    p.onApply = e => { e.setFloat2('size', p.width, p.height); e.setFloat4('a', this.time % 100, this.exposure, this.lids, this.grain); e.setFloat4('b', this.bend, this.blur, this.fade, this.warm); e.setFloat4('c', this.lift, this.flash, this.nv, this.nv > .5 ? this.dark || 0 : this.warmAt || 0); e.setFloat4('band', ...this.band); e.setFloat('flip', this.flip || 0) };
  }
}
root.Film = Film;
})(globalThis);
