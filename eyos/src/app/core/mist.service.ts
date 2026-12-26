import { Injectable, inject } from '@angular/core';
import { LiquidService } from './liquid.service';

type Point = { x: number; y: number };
/** One drop: it flies from the nozzle towards the viewer, lands on the glass, may run down, then dries. */
interface Bead { at: () => Point; ox: number; oy: number; x: number; y: number; r: number; fly: number; t: number; life: number; shape: number; turn: number; run: number; v: number; trail: number; }
interface Puff { x: number; y: number; vx: number; vy: number; grow: number; t: number; life: number; a: number; }
interface Jet { at: () => Point; left: number; dur: number; k: number; }
const gauss = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 2;
const SHAPES = 6, MAX = 900;

/**
 * Perfume sprayed at the screen: a short cloud, then fine drops that sit on the glass.
 * The heavy ones run down a little and everything dries slowly. It draws only while something is there.
 */
@Injectable({ providedIn: 'root' })
export class MistService {
  private liquid = inject(LiquidService);
  private c?: CanvasRenderingContext2D; private el?: HTMLCanvasElement; private dpr = 1;
  private beads: Bead[] = []; private puffs: Puff[] = []; private jets: Jet[] = [];
  private fog?: HTMLCanvasElement; private drops: HTMLCanvasElement[] = []; private tint = ''; private dirty = false;

  init(el: HTMLCanvasElement) {
    this.el = el; this.c = el.getContext('2d') ?? undefined;
    const size = () => { this.dpr = Math.min(devicePixelRatio || 1, 1.75); el.width = innerWidth * this.dpr; el.height = innerHeight * this.dpr; this.dirty = true; };
    size(); addEventListener('resize', size);
  }
  /** `at` is read every frame, so the drops leave from the nozzle while the bottle moves. `k` scales the reach. */
  spray(at: () => Point, color: string, dur = 0.42, k = 1) {
    if (this.liquid.reduced || !this.c) return;
    if (color !== this.tint) { this.tint = color; const rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)); this.fog = this.cloud(rgb.map((v) => Math.round(v * 0.25 + 190)).join(',')); this.drops = Array.from({ length: SHAPES }, (_, i) => this.drop(rgb.join(','), i)); }
    this.jets.push({ at, left: dur, dur, k });
  }
  /** Stop spraying and dry whatever is on the glass within a moment. */
  clear() { this.jets = []; for (const b of this.beads) b.life = Math.min(b.life, Math.max(0, b.t - b.fly) + 0.35); for (const p of this.puffs) p.life = Math.min(p.life, p.t + 0.2); }
  private cloud(rgb: string) {
    const s = document.createElement('canvas'); s.width = s.height = 128; const g = s.getContext('2d')!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(0.4, `rgba(${rgb},.45)`); r.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return s;
  }
  /** A bead of liquid on glass, lit from above: dark upper rim, bright lower edge, one small highlight. */
  private drop(rgb: string, seed: number) {
    const s = document.createElement('canvas'); s.width = s.height = 80; const g = s.getContext('2d')!, p = new Path2D();
    for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, r = 28 * (1 + Math.sin(a * 2 + seed) * 0.05 + Math.sin(a * 3 + seed * 2.1) * 0.035); p.lineTo(40 + Math.cos(a) * r, 40 + Math.sin(a) * r * 1.06); }
    g.save(); g.shadowColor = 'rgba(0,0,0,.38)'; g.shadowBlur = 6; g.shadowOffsetY = 4; g.fillStyle = '#000'; g.fill(p); g.restore();
    g.globalCompositeOperation = 'destination-out'; g.fill(p); g.globalCompositeOperation = 'source-over'; g.save(); g.clip(p);
    const l = g.createLinearGradient(0, 10, 0, 72); l.addColorStop(0, `rgba(${rgb},.5)`); l.addColorStop(0.5, `rgba(${rgb},.2)`); l.addColorStop(1, 'rgba(255,255,255,.62)'); g.fillStyle = l; g.fillRect(0, 0, 80, 80);
    const e = g.createRadialGradient(40, 44, 17, 40, 40, 31); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(0,0,0,.36)'); g.fillStyle = e; g.fillRect(0, 0, 80, 54);
    g.restore(); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(31, 27, 6.5, 4, -0.6, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(48, 58, 9, 2.6, -0.25, 0, 7); g.fill(); return s;
  }
  private bead(j: Jet) {
    const a = Math.random() * 6.283, reach = Math.min(620, Math.max(innerWidth * 0.36, 260)) * j.k * Math.sqrt(-Math.log(1 - Math.random() * 0.97)) * 0.72, z = Math.random();
    const r = (z < 0.74 ? 0.7 + Math.random() * 1.3 : z < 0.955 ? 2 + Math.random() * 2.4 : 4.6 + Math.random() * 4.2) * (0.6 + 0.4 * j.k);
    this.beads.push({ at: j.at, ox: Math.cos(a) * reach * 1.15, oy: Math.sin(a) * reach * 0.8 + 100 * j.k, x: 0, y: 0, r, fly: 0.16 + Math.random() * 0.24, t: 0, life: 2.6 + Math.random() * 2.6 + Math.min(1.6, r * 0.2), shape: Math.floor(Math.random() * SHAPES), turn: gauss() * 0.7, run: r > 4.4 && Math.random() < 0.6 ? 0.5 + Math.random() * 1.3 : Infinity, v: 0, trail: 0 });
  }

  tick(dt: number) {
    const c = this.c; if (!c || !this.el) return; dt = Math.min(dt, 0.034);
    for (const j of this.jets) {
      let n = (420 / j.dur) * dt * (0.35 + 0.65 * j.k); n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); while (n-- > 0 && this.beads.length < MAX) this.bead(j);
      const { x, y } = j.at(); if (Math.random() < dt * 34) { const a = Math.random() * 6.283, v = 190 * j.k * Math.random(); this.puffs.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, grow: (170 + Math.random() * 190) * j.k, t: 0, life: 0.8 + Math.random() * 0.7, a: 0.3 }); }
      j.left -= dt;
    }
    this.jets = this.jets.filter((j) => j.left > 0);
    if (!this.beads.length && !this.puffs.length) { if (this.dirty) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.el.width, this.el.height); this.dirty = false; } return; }
    this.dirty = true; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, innerWidth, innerHeight);

    this.puffs = this.puffs.filter((p) => (p.t += dt) < p.life);
    for (const p of this.puffs) { p.x += p.vx * dt; p.y += p.vy * dt; const k = p.t / p.life, r = 8 + p.grow * (1 - Math.exp(-3.4 * p.t)); c.globalAlpha = p.a * Math.min(1, p.t * 12) * (1 - k) * (1 - k); c.drawImage(this.fog!, p.x - r, p.y - r, r * 2, r * 2); }

    const born: Bead[] = [];
    this.beads = this.beads.filter((b) => (b.t += dt) < b.fly + b.life && b.y < innerHeight + 30);
    for (const b of this.beads) {
      let s = 1, alpha = 1, long = 1;
      if (b.t < b.fly) { const k = b.t / b.fly, o = b.at(); b.x = o.x + b.ox * k; b.y = o.y + b.oy * k; s = 0.25 + k * 0.75; alpha = k * 0.7; }
      else {
        const age = b.t - b.fly, k = age / b.life;
        s = (1 + 0.35 * Math.exp(-age * 16)) * (1 - 0.4 * k * k); alpha = k < 0.35 ? 1 : 1 - Math.pow((k - 0.35) / 0.65, 1.5);
        if (age > b.run) { // a heavy drop lets go, slides in small starts and stops, and leaves tiny drops behind
          const want = (18 + b.r * 11) * Math.max(0.06, Math.sin(age * 2.3 + b.shape * 2) * 0.6 + 0.5); b.v += (want - b.v) * Math.min(1, dt * 5); b.y += b.v * dt; b.x += Math.sin(age * 1.7 + b.shape) * 3 * dt; long = 1 + Math.min(0.5, b.v / 170); b.turn *= 1 - Math.min(1, dt * 6);
          if ((b.trail += b.v * dt) > 11 + b.r) { b.trail = 0; b.r *= 0.985; born.push({ ...b, x: b.x + gauss() * 1.5, y: b.y - b.r * 1.4, r: 0.8 + Math.random() * 1.2, t: b.fly, life: 1 + Math.random() * 1.1, run: Infinity, v: 0 }); }
        }
      }
      // sprites are 80 wide with a 28 radius
      const w = b.r * s * (80 / 28), h = w * long; c.globalAlpha = alpha;
      if (b.r > 3) { c.save(); c.translate(b.x, b.y); c.rotate(b.turn * 0.4); c.drawImage(this.drops[b.shape], -w / 2, -h / 2, w, h); c.restore(); } else c.drawImage(this.drops[b.shape], b.x - w / 2, b.y - h / 2, w, h);
    }
    if (this.beads.length < MAX) this.beads.push(...born);
    c.globalAlpha = 1;
  }
}
