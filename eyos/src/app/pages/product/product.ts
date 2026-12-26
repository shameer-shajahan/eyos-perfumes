import { Component, DestroyRef, ElementRef, afterNextRender, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { LucideMinus, LucidePlus } from '@lucide/angular';
import { CartService } from '../../core/cart.service';
import { FLAT, STACK } from '../../core/layout';
import { MotionService } from '../../core/motion.service';
import { ThemeService } from '../../core/theme.service';
import { PERFUMES, bySlug, imgOf, nameOf, notesOf, viewsOf } from '../../data/perfumes';
import { Arc } from '../../shared/components/arc';
import { Bowl } from '../../shared/components/bowl';
import { Bottle } from '../../shared/components/bottle';
import { Footer } from '../../layout/footer';
import { LiquidEdge } from '../../shared/liquid/liquid-edge';
import { Melt } from '../../shared/liquid/liquid-reveal';
import { ScentCard } from '../../shared/components/scent-card';

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => k * k * (3 - 2 * k);

@Component({
  selector: 'app-product',
  imports: [RouterLink, Arc, Bottle, Bowl, Footer, LiquidEdge, Melt, ScentCard, LucideMinus, LucidePlus],
  templateUrl: './product.html',
  styleUrl: './product.css',
})
export class Product {
  slug = input.required<string>();
  protected cart = inject(CartService);
  private motion = inject(MotionService);
  protected p = computed(() => bySlug(this.slug())!);
  protected qty = signal(1); protected img = imgOf;
  protected pics = computed(() => notesOf(this.p()).map((n) => imgOf(n.name)).filter(Boolean).slice(0, 5));
  protected views = computed(() => viewsOf(this.p())); protected name = nameOf;
  private bottleRef = viewChild.required(Bottle);
  protected press() { void this.bottleRef().spray(); }
  protected lines = computed(() => this.p().story.match(/[^.]+\./g)!.map((s) => s.trim().split(' ')));
  protected others = computed(() => PERFUMES.filter((q) => q.slug !== this.slug()));
  protected ringNames = computed(() => notesOf(this.p()).map((n) => n.name)); private kick = 0;
  protected words = computed(() => notesOf(this.p()).map((n, i) => ({ t: n.name, x: Math.cos(i * 2.4 + 0.5) * (24 + (i % 3) * 7), y: Math.sin(i * 2.4 + 0.5) * (20 + (i % 3) * 6), r: ((i * 37) % 17) - 8, it: i % 3 === 1 })));
  protected groups = computed(() => { const p = this.p(); return [{ t: 'Top notes', when: 'The first fifteen minutes', n: p.top }, { t: 'Heart notes', when: 'From the first hour', n: p.heart }, { t: 'Base notes', when: 'What stays on the skin', n: p.base }]; });
  protected stageNo = signal(0); protected pct = signal('000');
  private frameEl = viewChild.required<ElementRef<HTMLElement>>('frame');
  private hero = viewChild.required<ElementRef<HTMLElement>>('hero'); private story = viewChild.required<ElementRef<HTMLElement>>('story');
  private tunnel = viewChild.required<ElementRef<HTMLElement>>('tunnel'); private comp = viewChild.required<ElementRef<HTMLElement>>('comp');
  private root = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    const theme = inject(ThemeService), title = inject(Title), dr = inject(DestroyRef);
    effect(() => { const p = this.p(); untracked(() => { theme.apply(p); this.qty.set(1); title.setTitle(`${nameOf(p)} | EYOS Perfumes`); }); });
    afterNextRender(() => { const off = this.motion.onTick((t, dt) => this.frame(t, dt)), hi = setTimeout(() => { if (this.motion.lenis.scroll < innerHeight * 0.5) this.press(); }, 1500); dr.onDestroy(() => { off(); clearTimeout(hi); }); });
  }

  private frame(t: number, dt: number) {
    const H = innerHeight, W = innerWidth;
    const prog = (e: ElementRef<HTMLElement>) => { const r = e.nativeElement.getBoundingClientRect(); return { in: clamp(1 - r.top / H), p: clamp(-r.top / Math.max(1, r.height - H)), r }; };
    const h = this.hero().nativeElement.getBoundingClientRect(); if (h.top < -H * 16) return;
    const out = ease(clamp(-h.top / (H * 0.75))), st = prog(this.story()), tu = prog(this.tunnel()), co = prog(this.comp());
    const tIn = ease(tu.in), cIn = ease(co.in), small = STACK.matches, f = this.frameEl().nativeElement;
    // measured, so the bottle always fits: the room above the name (portrait), and the round glass in the composition
    const box = f.parentElement!, S = box.clientHeight, g = this.root.querySelector<HTMLElement>('.glass')!, room = small ? Math.max(110, this.hero().nativeElement.querySelector('h1')!.getBoundingClientRect().top - h.top - 98) : 0;
    // tall print -> drifts beside the story -> small card in the tunnel -> round, inside the ring of notes
    const step = (hero: number, story: number, tun: number, comp: number) => mix(mix(mix(hero, story, out), tun, tIn), comp, cIn);
    const hh = step(small ? Math.min(S * 0.42, room) : Math.min(S * (FLAT.matches ? 0.74 : 0.66), W * 0.48), small ? S * 0.4 : Math.min(S * 0.6, W * 0.42), small ? S * 0.3 : Math.min(S * 0.48, W * 0.36), g.offsetHeight * 0.667);
    const x = mix(small ? 0 : Math.sin(st.p * Math.PI * 2) * W * 0.03 * (1 - tIn), g.offsetLeft - W / 2, cIn), y = step(small ? 88 + room / 2 - S / 2 : S * (FLAT.matches ? 0.06 : 0.03), small ? -S * 0.12 : 0, 0, g.offsetTop - S / 2);
    const rot = Math.sin(st.p * Math.PI * 2) * 3 * (1 - tIn) + Math.sin(tu.p * Math.PI * 3) * 7 * tIn * (1 - cIn) + Math.sin(t * 11) * this.kick * 4, v = this.motion.velocity;
    this.kick *= Math.exp(-2.6 * dt); f.style.height = hh + 'px';
    f.style.transform = `translate3d(${x}px,${y - hh / 2 + Math.sin(t * 1.1) * 5}px,0) rotate(${rot + clamp(v * 0.06, -5, 5)}deg)`;
    this.root.querySelectorAll<HTMLElement>('.still').forEach((e, i) => { e.style.transform = `translate3d(0,${-h.top * (0.12 + (i % 3) * 0.12) + Math.sin(t * 0.9 + i * 2) * 5}px,0) rotate(${Math.sin(t * 0.5 + i) * 5 - h.top * 0.02 * (i % 2 ? 1 : -1)}deg)`; });

    if (st.r.top < H && st.r.bottom > 0) this.root.querySelectorAll<HTMLElement>('.line').forEach((l, i) => {
      const n = this.lines().length, a = clamp(st.p * n - i, 0, 1), ws = l.querySelectorAll<HTMLElement>('.w');
      ws.forEach((w, k) => { const e = ease(clamp(a * 3.2 - (k / ws.length) * 1.0)), o = i < n - 1 ? ease(clamp((a - 0.82) * 6)) : 0; w.style.transform = `perspective(700px) translateY(${(1 - e) * 60 - o * 50}px) rotateX(${(1 - e) * -95 + o * 85}deg)`; w.style.opacity = String(e * (1 - o)); });
    });
    if (tu.r.top < H && tu.r.bottom > 0) {
      const z = tu.p * 5200;
      this.root.querySelectorAll<HTMLElement>('.fly').forEach((w, i) => { const d = i * 480 - 100 - z + 1100, vis = d > -600 && d < 3600, k = 900 / (900 + d); /* flat scaling, at most 3x: real 3D made layers too big to draw in time */ w.style.visibility = vis ? 'visible' : 'hidden'; if (vis) { w.style.transform = `translate(-50%,-50%) translate(${+w.dataset['x']! * k * (small ? 0.5 : 1)}vw,${+w.dataset['y']! * k}vh) scale(${k}) rotate(${w.dataset['r']}deg) skewX(${-this.motion.velocity * 0.12}deg)`; w.style.opacity = String(clamp((3600 - d) / 1500) * clamp((d + 600) / 300)); } });
      this.root.querySelectorAll<SVGElement>('.hoop').forEach((c, i) => { const k = (i / 9 + tu.p * 2.4 + t * 0.012) % 1; c.setAttribute('r', String(20 + k * k * 900)); c.setAttribute('stroke-width', String(0.6 + k * 26)); c.setAttribute('opacity', String((1 - k) * 0.3 * clamp(k * 5))); });
      const s = String(Math.round(tu.p * 100)).padStart(3, '0'); if (s !== this.pct()) this.pct.set(s);
    }
    if (co.r.top < H && co.r.bottom > 0) {
      const n = (co.in > 0.72 ? 1 : 0) + (co.p > 0.2 ? 1 : 0) + (co.p > 0.55 ? 1 : 0); if (n !== this.stageNo()) { if (!this.stageNo()) this.bottleRef().calm(); if (n > this.stageNo()) this.kick = 1; this.stageNo.set(n); }
      this.root.querySelector<HTMLElement>('.pipe')!.style.transform = `translateX(${(co.p - 1) * 100}%)`;
    }
  }
}
