import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Clipboard } from '@angular/cdk/clipboard';
import { MatSnackBar } from '@angular/material/snack-bar';
import { LucideArrowLeft, LucideArrowRight, LucideCopy, LucidePause, LucidePhone, LucidePlay } from '@lucide/angular';
import gsap from 'gsap';
import { CartService } from '../../core/cart.service';
import { FLAT, STACK } from '../../core/layout';
import { LiquidService } from '../../core/liquid.service';
import { MotionService } from '../../core/motion.service';
import { ThemeService } from '../../core/theme.service';
import { INSTAGRAM, PERFUMES, SHOPS, bottleImg, imgOf, nameOf, notesOf } from '../../data/perfumes';
import { Arc } from '../../shared/components/arc';
import { Bowl } from '../../shared/components/bowl';
import { Bottle } from '../../shared/components/bottle';
import { Footer } from '../../layout/footer';
import { LiquidEdge } from '../../shared/liquid/liquid-edge';
import { Melt, meltIn } from '../../shared/liquid/liquid-reveal';
import { MixLab } from './make-your-own/mix-lab';
import { ScentCard } from '../../shared/components/scent-card';
import { EYOS_PATHS } from '../../layout/wordmark';

const N = PERFUMES.length;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => k * k * (3 - 2 * k);
/** Where each ingredient floats around the bottle: x, y and size as a share of the bottle height, then a resting angle. */
const SPOTS = [[-0.5, 0.33, 0.27, -14], [0.5, 0.36, 0.25, 12], [-0.47, -0.2, 0.17, 20], [0.45, -0.22, 0.18, -18], [-0.36, 0.52, 0.19, 8], [0.36, 0.53, 0.19, -10], [0.6, 0.06, 0.15, 24], [-0.62, 0.07, 0.15, -26], [0.02, 0.56, 0.15, 6]];
const SLIDE_SECONDS = 7;

@Component({
  selector: 'app-home',
  imports: [RouterLink, Arc, Bottle, Bowl, Footer, LiquidEdge, Melt, MixLab, ScentCard, LucideArrowLeft, LucideArrowRight, LucideCopy, LucidePause, LucidePhone, LucidePlay],
  templateUrl: './home.html',
  styleUrl: './home.css',
  host: { '(document:keydown)': 'key($event)' },
})
export class Home {
  protected cart = inject(CartService);
  private liquid = inject(LiquidService); private motion = inject(MotionService); private theme = inject(ThemeService);
  private clip = inject(Clipboard); private snack = inject(MatSnackBar);
  protected perfumes = PERFUMES; protected shops = SHOPS; protected ig = INSTAGRAM; protected name = nameOf; protected img = imgOf; protected bottle = bottleImg; protected paths = EYOS_PATHS;
  protected i = signal(Math.max(0, PERFUMES.indexOf(this.theme.current)));
  protected want = signal(this.i());
  protected p = computed(() => PERFUMES[this.i()]); protected shown = this.p;
  protected groups = computed(() => { const p = this.p(); return [{ t: 'Top', when: 'The first fifteen minutes', n: p.top }, { t: 'Heart', when: 'From the first hour', n: p.heart }, { t: 'Base', when: 'What stays on the skin', n: p.base }]; });
  protected floats = computed(() => notesOf(this.p()).filter((n) => imgOf(n.name)).map((n) => ({ key: this.p().slug + n.name, name: n.name, src: imgOf(n.name) })));
  protected ringNames = computed(() => notesOf(this.p()).map((n) => n.name));
  protected acro = ['Experience', 'Your', 'Own', 'Scent'];
  protected lit = signal(0); protected stage = signal(0); protected playing = signal(!this.liquid.reduced);
  private copy = viewChild.required<ElementRef<HTMLElement>>('copy'); private trav = viewChild.required<ElementRef<HTMLElement>>('trav');
  private hold = viewChild.required<ElementRef<HTMLElement>>('hold'); private swap = viewChild.required<ElementRef<HTMLElement>>('swap');
  private slot = viewChild.required<ElementRef<HTMLElement>>('slot'); private dock = viewChild.required<ElementRef<HTMLElement>>('dock');
  private comp = viewChild.required<ElementRef<HTMLElement>>('comp'); private seal = viewChild.required<ElementRef<SVGElement>>('seal');
  private fillBox = viewChild.required<ElementRef<HTMLElement>>('fillBox');
  private wave = viewChild.required<ElementRef<SVGPathElement>>('wave'); private wave2 = viewChild.required<ElementRef<SVGPathElement>>('wave2');
  private bottleRef = viewChild.required(Bottle);
  private busy = false; private alive = true; private clock = 0; private turn = { v: 0 };
  /** The bottle's nudge when a movement opens, and how far each ingredient has stepped forward. */
  private kick = 0; private act: number[] = [];
  /** 1 = ingredients in place, 0 = scattered away during a slide change. */
  private pop = { v: 0 }; private ptr = { x: 0, y: 0, sx: 0, sy: 0 }; private drag = { on: false, x: 0, d: 0, s: 0 };

  constructor() {
    const dr = inject(DestroyRef);
    this.theme.apply(this.p());
    afterNextRender(() => {
      const move = (e: PointerEvent) => { this.ptr.x = e.clientX / innerWidth - 0.5; this.ptr.y = e.clientY / innerHeight - 0.5; if (this.drag.on) this.drag.d = e.clientX - this.drag.x; };
      const up = (e: Event) => { if (!this.drag.on) return; this.drag.on = false; const d = this.drag.d; this.drag.d = 0; if (e.type === 'pointerup' && Math.abs(d) > 60) this.go(d < 0 ? 1 : -1); };
      addEventListener('pointermove', move, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
      const off = this.motion.onTick((t, dt) => this.frame(t, Math.min(dt, 0.04)));
      gsap.to(this.pop, { v: 1, duration: this.liquid.reduced ? 0.01 : 1.1, delay: 0.2 });
      PERFUMES.forEach((q) => { for (const s of q.art.neck ? ['-body', '-cap'] : ['']) new Image().src = `img/bottle/${q.slug}${s}.webp`; });
      dr.onDestroy(() => { this.alive = false; off(); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); gsap.killTweensOf([this.pop, this.turn, this.swap().nativeElement]); });
    });
  }

  /* ---------- banner slider ---------- */
  protected go(d: number) { this.to((this.want() + d + N) % N, d); }
  protected to(k: number, dir = Math.sign(k - this.want()) || 1) { if (k === this.want()) return; this.want.set(k); this.clock = 0; if (!this.busy) void this.change(dir); }
  protected down(e: PointerEvent) { if ((e.target as HTMLElement).closest('a,.nav,.copy button')) return; this.drag = { ...this.drag, on: true, x: e.clientX, d: 0 }; }
  protected press() { if (Math.abs(this.drag.s) > 8 || this.busy) return; this.clock = 0; void this.bottleRef().spray(); }
  protected key(e: KeyboardEvent) {
    if ((e.target as HTMLElement).closest('app-arc,input,textarea,[role=dialog]') || this.motion.lenis.scroll > innerHeight * 0.5) return;
    if (e.key === 'ArrowRight') this.go(1); if (e.key === 'ArrowLeft') this.go(-1);
  }
  /** Cap off, one press of real mist, then the bottles trade places behind it. */
  private async change(dir: number) {
    this.busy = true; const sw = this.swap().nativeElement, still = this.liquid.reduced;
    await this.bottleRef().spray(false); if (!this.alive) return;
    const to = this.want(), W = innerWidth;
    if (!still) {
      gsap.to(this.pop, { v: 0, duration: 0.45, ease: 'power2.in' }); gsap.to(this.turn, { v: this.turn.v - dir * 45, duration: 1.3, ease: 'power3.inOut' });
      await gsap.to(sw, { x: -dir * W * 0.5, rotation: -dir * 16, opacity: 0, duration: 0.5, ease: 'power2.in' }); if (!this.alive) return;
    }
    this.i.set(to); this.theme.apply(PERFUMES[to]); this.pop.v = 0;
    await new Promise((r) => requestAnimationFrame(r)); await Promise.all([...sw.querySelectorAll('img')].map((m) => m.decode().catch(() => null))); if (!this.alive) return;
    this.bottleRef().reset(); this.busy = false;
    if (still) { this.pop.v = 1; return; }
    this.copy().nativeElement.querySelectorAll<HTMLElement>('.melt').forEach((e, k) => meltIn(e, k * 0.035));
    gsap.to(this.pop, { v: 1, duration: 1.1, delay: 0.15 });
    gsap.fromTo(sw, { x: dir * W * 0.5, rotation: dir * 16, opacity: 0 }, { x: 0, rotation: 0, opacity: 1, duration: 0.95, ease: 'power3.out' });
    if (this.want() !== to) void this.change(dir);
  }

  /* ---------- every frame ---------- */
  private frame(t: number, dt: number) {
    const y = this.motion.lenis.scroll, v = this.motion.velocity, H = innerHeight;
    const away = y > H * 0.3 || document.hidden || document.documentElement.classList.contains('lenis-stopped') || this.copy().nativeElement.parentElement!.querySelector(':focus-visible');
    if (this.playing() && !this.busy && !away && !this.drag.on && (this.clock += dt) > SLIDE_SECONDS) this.go(1);
    this.travel(t, dt);
    const r = this.fillBox().nativeElement.getBoundingClientRect();
    if (r.top < H && r.bottom > 0) {
      const pr = clamp(-r.top / (r.height - H)), lvl = 96 - pr * 112, amp = 2.2 + Math.min(6, Math.abs(v) * 0.14);
      const w = (k: number, o: number) => { let d = 'M-20 110'; for (let x = -20; x <= 430; x += 10) d += `L${x} ${(lvl + o + Math.sin(x * 0.03 + t * 2 * k) * amp + Math.sin(x * 0.067 - t * 2.6 * k) * amp * 0.5).toFixed(2)}`; return d + 'L430 110Z'; };
      this.wave().nativeElement.setAttribute('d', w(1, 0)); this.wave2().nativeElement.setAttribute('d', w(-0.8, -4));
      const l = Math.floor(pr * 4.6); if (l !== this.lit()) this.lit.set(l);
    }
  }

  /** The bottle and ingredients slide from their place in the banner to their place in the composition, then stay attached to it. */
  private travel(t: number, dt: number) {
    const tr = this.trav().nativeElement, c = this.comp().nativeElement.getBoundingClientRect(), H = innerHeight, small = STACK.matches || FLAT.matches, on = c.bottom > -60;
    tr.style.visibility = on ? '' : 'hidden'; if (!on) return;
    const k = this.ptr, s = this.drag; k.sx += (k.x - k.sx) * dt * 3; k.sy += (k.y - k.sy) * dt * 3; s.s += (s.d - s.s) * Math.min(1, dt * 14);
    const raw = clamp(1 - c.top / H), q = ease(clamp((raw - 0.04) / 0.92)), a = this.slot().nativeElement.getBoundingClientRect(), b = this.dock().nativeElement.getBoundingClientRect();
    const h = mix(a.height, b.height, q), cx = mix(a.left + 5, b.left + 5, q), cy = mix(a.top + a.height / 2, b.top + b.height / 2, q), tilt = Math.sin(q * Math.PI) * -13 + Math.sin(t * 0.8) * (1 - q) * 1.1 + Math.sin(t * 11) * this.kick * 4; this.kick *= Math.exp(-2.6 * dt);
    const hd = this.hold().nativeElement; hd.style.height = h + 'px'; hd.style.width = '0';
    hd.style.transform = `translate3d(${cx + s.s * 0.45 * (1 - q) + k.sx * 14}px,${cy - h / 2 + Math.sin(t * 1.1) * 5 + k.sy * 8}px,0) rotate(${tilt + s.s * 0.012}deg)`;
    this.seal().nativeElement.style.transform = `rotate(${t * 1.6 + this.turn.v + raw * 70}deg) scale(${1 - raw * 0.12})`;
    const docks = this.comp().nativeElement.querySelectorAll<HTMLElement>('.dock'), fl = this.floats(), order = notesOf(this.p()).map((n) => n.name);
    tr.querySelectorAll<HTMLElement>('.ing').forEach((e, i) => {
      const [sx, sy, sz, rot] = SPOTS[i % SPOTS.length], d = [...docks].find((o) => o.dataset['n'] === fl[i]?.name); if (!d) return;
      const r = d.getBoundingClientRect(), u = ease(clamp((raw - 0.1 - i * 0.045) / 0.5)), p = clamp(this.pop.v * 1.5 - i * 0.06), pp = 1 - Math.pow(1 - p, 3), wide = small ? 0.74 : 1, far = 1 + (1 - pp) * 0.7;
      const hx = a.left + 5 + sx * a.height * wide * far + s.s * (0.25 + (i % 3) * 0.12) + k.sx * (18 + (i % 4) * 14), hy = a.top + a.height / 2 + sy * a.height * far + Math.sin(t * (0.8 + (i % 3) * 0.17) + i * 1.9) * 8 + k.sy * (12 + (i % 4) * 9);
      const x = mix(hx, r.left + r.width / 2, u), yy = mix(hy, r.top + r.height / 2, u) - Math.sin(u * Math.PI) * 40, on = Math.floor(order.indexOf(fl[i].name) / 3) === this.stage() - 1 ? u : 0, g = (this.act[i] = (this.act[i] ?? 0) + (on - (this.act[i] ?? 0)) * Math.min(1, dt * 5)), size = (mix(sz * a.height, r.width * 1.12, u) / 150) * (1 + g * (small ? 0.06 : 0.3));
      e.style.transform = `translate3d(${x - 75}px,${yy - 75 + Math.sin(t * 2.6 + i * 1.4) * (small ? 2 : 5) * g}px,0) rotate(${Math.sin(t * 1.9 + i) * 9 * g + mix(rot + Math.sin(t * 0.6 + i) * 6, 0, u) + Math.sin(u * Math.PI) * (i % 2 ? 90 : -90)}deg) scale(${size * pp})`;
      e.style.opacity = String(pp * (small && i > 5 ? clamp(u * 3) : 1));
    });
    const st = clamp(-c.top / (c.height - H)), n = (raw > 0.72 ? 1 : 0) + (st > 0.14 ? 1 : 0) + (st > 0.5 ? 1 : 0);
    if (n !== this.stage()) { if (!this.stage() && !this.busy) this.bottleRef().calm(); if (n > this.stage()) this.kick = 1; this.stage.set(n); }
  }
  protected copyTel(s: string) { this.clip.copy(s); this.snack.open('Number copied', undefined, { duration: 1800 }); }
}
