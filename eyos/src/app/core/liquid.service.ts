import { Injectable } from '@angular/core';
import gsap from 'gsap';

/**
 * The site's liquid: a calm wave between pages, a thin surge while scrolling, a few drops on click.
 * Pass 1 draws drops + the wave + the scroll surge into a height field.
 * Pass 2 thresholds that field and lights it like a real, wet surface.
 */
const VERT_FULL = `#version 300 es
in vec2 a; out vec2 uv; void main(){ uv=a*.5+.5; gl_Position=vec4(a,0.,1.); }`;

const NOISE = `
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }`;

const FIELD_FRAG = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform vec2 uRes; uniform float uT,uCover,uDrain,uSurge,uSeed;
${NOISE}
void main(){
  float asp=uRes.x/uRes.y; vec2 p=vec2(uv.x*asp,uv.y); float H=0.;
  if(uCover>.001){
    // one calm wave: it rises past the top, then its tail follows and uncovers the page
    float w=(vn(vec2(p.x*1.6+uSeed,uT*.35))-.5)*.16+sin(p.x*4.+uT*2.1+uSeed)*.018;
    float w2=(vn(vec2(p.x*1.4+uSeed+7.,uT*.3))-.5)*.16+sin(p.x*3.4-uT*1.8)*.018;
    float sd=mix(-.14,1.16,uCover)+w-uv.y;
    if(uDrain>.001) sd=min(sd,uv.y-(mix(-.14,1.16,uDrain)+w2));
    float body=smoothstep(-.02,.06,sd);
    vec2 q=p*1.5+vec2(0.,-uCover*.9-uDrain*.9);
    H+=body*(.85+.7*fbm(q+1.4*vec2(fbm(q+uT*.1),fbm(q+4.2))));
  }
  float s=abs(uSurge);
  if(s>.002){
    float y=uSurge>0.?uv.y:1.-uv.y;
    float w=s*(.55+.7*vn(vec2(p.x*2.2+uT*.7,uT*.5))+.35*sin(p.x*5.+uT*3.2)*.5+.5*pow(vn(vec2(p.x*8.-uT*.5,3.)),3.));
    H+=smoothstep(-.012,.05,w-y)*1.15+exp(-pow((w-y-.016)/.014,2.))*.3*step(0.,w-y+.02);
  }
  o=vec4(H,0.,0.,1.);
}`;

const DROP_VERT = `#version 300 es
in vec2 a; in vec4 i0; in vec2 i1; uniform vec2 uRes; out vec2 q; out float s;
void main(){ q=a; s=i1.y; float c=cos(i1.x),n=sin(i1.x);
 vec2 l=a*vec2(i0.z*i0.w,i0.z/sqrt(i0.w)); vec2 p=i0.xy+vec2(l.x*c-l.y*n,l.x*n+l.y*c);
 gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0.,1.); }`;
const DROP_FRAG = `#version 300 es
precision highp float; in vec2 q; in float s; out vec4 o;
void main(){ float d=1.-dot(q,q); if(d<=0.)discard; o=vec4(d*d*s,0.,0.,1.); }`;

const SHADE_FRAG = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D uH; uniform vec2 uPx; uniform vec3 uCol; uniform float uT;
const float T=.42;
float ht(vec2 p){ float h=texture(uH,p).r-T; return sqrt(clamp(h/1.35,0.,1.)); }
float box(vec2 p,vec2 c,vec2 b,float s){ vec2 d=abs(p-c)-b; return 1.-smoothstep(0.,s,max(d.x,d.y)); }
void main(){
  float raw=texture(uH,uv).r; if(raw<T-.1){ o=vec4(0.); return; }
  vec2 e=uPx*1.6; float h=ht(uv);
  vec2 g=vec2(ht(uv+vec2(e.x,0.))-ht(uv-vec2(e.x,0.)),ht(uv+vec2(0.,e.y))-ht(uv-vec2(0.,e.y)));
  vec2 e2=uPx*5.; vec2 g2=vec2(ht(uv+vec2(e2.x,0.))-ht(uv-vec2(e2.x,0.)),ht(uv+vec2(0.,e2.y))-ht(uv-vec2(0.,e2.y)));
  vec2 e3=uPx*16.; vec2 g3=vec2(ht(uv+vec2(e3.x,0.))-ht(uv-vec2(e3.x,0.)),ht(uv+vec2(0.,e3.y))-ht(uv-vec2(0.,e3.y)));
  vec3 n=normalize(vec3(-(g*2.2+g2*2.6+g3*1.5*smoothstep(.45,.75,h)),.62));
  vec3 L=normalize(vec3(-.45,.75,.55)); vec3 V=vec3(0.,0.,1.); vec3 hv=normalize(L+V);
  float nz=n.z, fr=pow(1.-nz,2.4);
  vec3 lite=mix(uCol*1.35,vec3(1.,.93,.84),.22), deep=uCol*uCol*.55+uCol*.18;
  // thin perfume glows, thick perfume saturates
  float dens=smoothstep(.15,.95,h);
  vec3 c=mix(lite,uCol,dens);
  c=mix(c,deep,smoothstep(.35,1.,1.-nz)*.75);
  // light carried through and focused on the far side
  c+=lite*pow(clamp(dot(n,normalize(vec3(.5,-.7,.35))),0.,1.),3.)*.55;
  vec3 r=reflect(-V,n);
  float win=box(r.xy,vec2(-.42,.62),vec2(.16,.2),.1)*(1.-.9*box(r.xy,vec2(-.42,.62),vec2(.012,.3),.02));
  float strip=box(r.xy,vec2(.72,.1),vec2(.05,.4),.1);
  float sp=pow(max(dot(n,hv),0.),140.);
  c+=vec3(1.,.98,.94)*(win*.62+strip*.28+sp*.9);
  c+=lite*fr*.22;
  float a=smoothstep(T-.05,T+.05,raw)*mix(.86,1.,smoothstep(.3,.62,h));
  o=vec4(min(c,1.)*a,a);
}`;

interface Drop { x: number; y: number; vx: number; vy: number; r: number; gr: number; g: number; drag: number; life: number; max: number; s: number; }
const MAX = 200;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

@Injectable({ providedIn: 'root' })
export class LiquidService {
  private gl!: WebGL2RenderingContext;
  private canvas!: HTMLCanvasElement;
  private progField!: WebGLProgram; private progDrop!: WebGLProgram; private progShade!: WebGLProgram;
  private u = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();
  private quad!: WebGLVertexArrayObject; private dropVao!: WebGLVertexArrayObject; private inst!: WebGLBuffer;
  private tex!: WebGLTexture; private fbo!: WebGLFramebuffer;
  private data = new Float32Array(MAX * 6);
  private drops: Drop[] = [];
  private w = 1; private h = 1; private fw = 1; private fh = 1;
  private t = 0; private live = false; private ready = false;
  private s = { cover: 0, drain: 0, surge: 0, seed: 1 };
  private col = { r: 0.6, g: 0.2, b: 0.1 };
  private surgeTarget = 0;
  private inflight: Promise<void> | null = null; private draining = false;
  readonly reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  init(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    this.gl = gl;
    const float = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    if (!float) return; // site still works, without the splashes
    this.progField = this.program(VERT_FULL, FIELD_FRAG);
    this.progDrop = this.program(DROP_VERT, DROP_FRAG);
    this.progShade = this.program(VERT_FULL, SHADE_FRAG);
    const corners = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, corners);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const vao = (attrs: () => void) => {
      const v = gl.createVertexArray()!; gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, corners);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); attrs(); return v;
    };
    this.quad = vao(() => {});
    this.inst = gl.createBuffer()!;
    this.dropVao = vao(() => {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.inst);
      gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 0); gl.vertexAttribDivisor(1, 1);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 24, 16); gl.vertexAttribDivisor(2, 1);
    });
    this.tex = gl.createTexture()!; this.fbo = gl.createFramebuffer()!;
    this.ready = true;
    this.resize();
    addEventListener('resize', () => this.resize());

    addEventListener('pointerdown', (e) => this.drip(e.clientX, e.clientY), { passive: true });
  }

  private resize() {
    if (!this.ready) return;
    const gl = this.gl, dpr = Math.min(devicePixelRatio || 1, 1.5);
    this.w = innerWidth; this.h = innerHeight;
    this.canvas.width = Math.round(this.w * dpr); this.canvas.height = Math.round(this.h * dpr);
    this.fw = Math.round(this.w * 0.62); this.fh = Math.round(this.h * 0.62);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, this.fw, this.fh, 0, gl.RGBA, gl.HALF_FLOAT, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex, 0);
  }

  setColor(hex: string, dur = 0.6) {
    const n = parseInt(hex.slice(1), 16);
    gsap.to(this.col, { r: (n >> 16) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255, duration: dur, overwrite: true });
  }

  /** A few drops where you click. */
  private drip(x: number, y: number) {
    if (!this.ready || this.reduced) return;
    for (let i = 0; i < 7; i++) { const a = rnd(0, 6.28), v = rnd(30, 130); this.add(x, y, Math.cos(a) * v, Math.sin(a) * v - 40, rnd(4, 8), -7, 420, 2.4, rnd(0.35, 0.6), 1.2); }
  }

  private add(x: number, y: number, vx: number, vy: number, r: number, gr: number, g: number, drag: number, life: number, s: number) {
    if (this.drops.length >= MAX) this.drops.shift();
    this.drops.push({ x, y, vx, vy, r, gr, g, drag, life, max: life, s });
  }

  /** Scroll makes perfume surge from the edge you are moving towards. */
  scroll(velocity: number) {
    if (this.reduced) return;
    const v = Math.max(-1, Math.min(1, velocity / 70));
    this.surgeTarget = Math.abs(v) < 0.04 ? 0 : v * 0.028;
  }

  /** A wave rises over the page. Resolves when nothing behind it is visible. */
  cover(color?: string, dur = 0.7): Promise<void> {
    if (color) this.setColor(color, dur * 0.3);
    if (!this.ready || this.reduced) return Promise.resolve();
    if (this.inflight) return this.inflight; // already rising: everyone shares the same wave
    gsap.killTweensOf(this.s); this.draining = false;
    Object.assign(this.s, { cover: 0, drain: 0, seed: Math.random() * 40 });
    return (this.inflight = new Promise<void>((res) => gsap.to(this.s, { cover: 1, duration: dur, ease: 'power2.inOut', onComplete: () => res(), onInterrupt: () => res() })));
  }

  /** The wave carries on upwards and uncovers the new page. */
  async drain(dur = 0.8): Promise<void> {
    await this.inflight; this.inflight = null;
    if (!this.ready || this.reduced || this.draining || this.s.cover === 0) return;
    this.draining = true;
    return new Promise((res) => gsap.to(this.s, { drain: 1, duration: dur, ease: 'power2.inOut', onInterrupt: () => res(), onComplete: () => { this.s.cover = 0; this.s.drain = 0; this.draining = false; res(); } }));
  }

  get covering() { return this.s.cover > 0; }

  tick(dt: number) {
    if (!this.ready) return;
    dt = Math.min(dt, 0.04);
    this.t += dt;
    this.s.surge += (this.surgeTarget - this.s.surge) * Math.min(1, dt * (this.surgeTarget ? 7 : 3.2));
    const active = this.drops.length > 0 || this.s.cover > 0 || Math.abs(this.s.surge) > 0.002;
    const gl = this.gl;
    if (!active) {
      if (this.live) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); this.live = false; }
      return;
    }
    this.live = true;
    let n = 0;
    const alive: Drop[] = [];
    for (const p of this.drops) {
      p.life -= dt; p.r += p.gr * dt;
      if (p.life <= 0 || p.r < 1 || p.y > this.h + 80) continue;
      const k = Math.exp(-p.drag * dt);
      p.vx *= k; p.vy = p.vy * k + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      alive.push(p);
      const sp = Math.hypot(p.vx, p.vy), o = n * 6, fade = Math.min(1, p.life / (p.max * 0.45));
      this.data[o] = p.x; this.data[o + 1] = p.y; this.data[o + 2] = p.r * 1.7 * (0.35 + 0.65 * fade);
      this.data[o + 3] = 1 + Math.min(1.5, sp / 700); this.data[o + 4] = Math.atan2(p.vy, p.vx); this.data[o + 5] = p.s;
      n++;
    }
    this.drops = alive;

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, this.fw, this.fh);
    gl.disable(gl.BLEND); gl.useProgram(this.progField); gl.bindVertexArray(this.quad);
    const F = this.progField;
    gl.uniform2f(this.loc(F, 'uRes'), this.w, this.h);
    gl.uniform1f(this.loc(F, 'uT'), this.t); gl.uniform1f(this.loc(F, 'uCover'), this.s.cover); gl.uniform1f(this.loc(F, 'uDrain'), this.s.drain);
    gl.uniform1f(this.loc(F, 'uSurge'), this.s.surge); gl.uniform1f(this.loc(F, 'uSeed'), this.s.seed);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (n) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(this.progDrop); gl.bindVertexArray(this.dropVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.inst); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data.subarray(0, n * 6));
      gl.uniform2f(this.loc(this.progDrop, 'uRes'), this.w, this.h);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.disable(gl.BLEND); gl.useProgram(this.progShade); gl.bindVertexArray(this.quad);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex);
    const S = this.progShade;
    gl.uniform1i(this.loc(S, 'uH'), 0); gl.uniform2f(this.loc(S, 'uPx'), 1 / this.fw, 1 / this.fh);
    gl.uniform3f(this.loc(S, 'uCol'), this.col.r, this.col.g, this.col.b); gl.uniform1f(this.loc(S, 'uT'), this.t);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  private loc(p: WebGLProgram, n: string) {
    let m = this.u.get(p); if (!m) this.u.set(p, (m = new Map()));
    if (!m.has(n)) m.set(n, this.gl.getUniformLocation(p, n));
    return m.get(n)!;
  }
  private program(v: string, f: string) {
    const gl = this.gl, p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) {
      const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'a'); gl.bindAttribLocation(p, 1, 'i0'); gl.bindAttribLocation(p, 2, 'i1');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
    return p;
  }
}
