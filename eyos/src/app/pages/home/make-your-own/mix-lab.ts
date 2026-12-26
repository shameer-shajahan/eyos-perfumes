import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, signal, viewChild, viewChildren } from '@angular/core';
import { Clipboard } from '@angular/cdk/clipboard';
import { MatSnackBar } from '@angular/material/snack-bar';
import { LucideCopy, LucidePhone } from '@lucide/angular';
import { LiquidService } from '../../../core/liquid.service';
import { MistService } from '../../../core/mist.service';
import { MotionService } from '../../../core/motion.service';
import { SHOPS } from '../../../data/perfumes';
import { NoteSlider, Scent } from './note-slider';

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => k * k * (3 - 2 * k);
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const blend = (a: number[], b: number[], k: number) => a.map((v, i) => mix(v, b[i], k));
/** Averaging colours turns them to mud, so the mix keeps its hue but gets a clear, glowing strength. */
const vivid = (c: number[]) => {
  const hi = Math.max(...c), lo = Math.min(...c), l = clamp((hi + lo) / 510, 0.42, 0.68), s = Math.max(0.6, hi === lo ? 0 : (hi - lo) / (255 - Math.abs(hi + lo - 255))), k = s * (1 - Math.abs(2 * l - 1)) * 255, m = l * 255 - k / 2;
  return c.map((v) => m + (hi === lo ? 0.5 : (v - lo) / (hi - lo)) * k);
};
const css2hex = (c: number[]) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const css = (c: number[]) => `rgb(${c.map(Math.round).join(',')})`;

/** The film in public/img/make as frames: 5 scenes of a pencil drawing (dropper, blending, pouring, pressing, spraying). mask-0..4 mark the perfume in every frame. */
const FRAMES = 111, SCENES = [0, 24, 48, 72, 96, FRAMES], COLS = 6, MW = 270, MH = 480;
/** Scroll position where each step starts. */
const AT = [0, 0.08, 0.3, 0.48, 0.74, 0.87, 1];
/** Height of the perfume in the bottle while it is poured, as frame and share of the picture height. */
const LEVEL = [[60, 0.79], [61, 0.757], [64, 0.735], [67, 0.715], [71, 0.7]];

/** Making a custom scent: scrolling plays the drawn film of the perfumer, and the only colour in it is the perfume the visitor mixed. */
@Component({
  selector: 'app-mix-lab',
  imports: [LucideCopy, LucidePhone, NoteSlider],
  host: { class: 'relative block h-[340vh] bg-white', id: 'make' },
  template: `
  <section class="sticky top-0 h-[100svh] overflow-hidden" aria-label="Make your own scent">
    <div class="gut lab">
      <div class="lab-text">
        <h2><span class="big block text-[clamp(2.6rem,min(6vw,12vh),6.6rem)] flat:text-[clamp(1.7rem,5vw,2.8rem)] stack:inline">Make </span><span class="ital block text-[clamp(2.6rem,min(6vw,12vh),6.6rem)] flat:text-[clamp(1.7rem,5vw,2.8rem)] stack:inline">your own</span></h2>
        <div class="relative mt-6 h-28 stack:mt-1 stack:h-12 flat:mt-2 flat:h-14">@for (s of steps; track s.t; let i = $index) {
          <div class="absolute inset-0 transition-all duration-500" [class.opacity-0]="step() !== i" [class.translate-y-3]="step() < i" [class.-translate-y-3]="step() > i"><p class="note text-2xl leading-tight stack:text-xl">{{ s.t }}</p><p class="mt-1 max-w-[30ch] text-ink/80 stack:hidden flat:hidden">{{ s.d }}</p></div> }</div>
      </div>

      <div class="stage">
        <div #reel class="reel"><canvas #cv width="540" height="960" role="img" aria-label="A drawing of the perfumer dripping, blending, pouring, sealing and spraying the perfume in your colour"></canvas></div>
      </div>

      <div class="lab-pick">
        @for (r of rows; track r.t; let i = $index) { <app-note-slider class="mb-4 stack:mb-1 flat:mb-0" [items]="r.n" [label]="r.t" [index]="sel()[i]" (indexChange)="choose(i, $event)" (touched)="auto = false" /> }
        <p class="note text-xl leading-snug stack:hidden flat:hidden [@media(max-height:660px)]:hidden" aria-live="polite">{{ recipe() }}</p>
        <div class="mt-4 flex flex-wrap gap-2 stack:mt-2 flat:mt-1 flat:flex-nowrap"><a class="btn solid" [href]="'tel:' + shop.tel"><svg lucidePhone [size]="17"></svg> Ask the shop</a><button class="btn" (click)="copy()"><svg lucideCopy [size]="17"></svg> Copy</button></div>
      </div>
    </div>
  </section>`,
  styles: `
    .lab { height: 100%; display: grid; grid-template-columns: 1fr auto 1fr; gap: 4vw; align-items: center; }
    .stage { position: relative; display: flex; align-items: center; gap: 1.4rem; }
    /* a set width, because Safari measures an automatic one from the canvas and squeezes the columns beside it */
    .reel { --h: min(88vh, 48vw); height: var(--h); width: calc(var(--h) * 9 / 16); aspect-ratio: 9 / 16; }
    /* the drawing has no frame: its edges fade into the page */
    .reel canvas { width: 100%; height: 100%; display: block; -webkit-mask: linear-gradient(90deg, transparent, #000 9% 91%, transparent), linear-gradient(transparent, #000 6% 92%, transparent); -webkit-mask-composite: source-in; mask: linear-gradient(90deg, transparent, #000 9% 91%, transparent), linear-gradient(transparent, #000 6% 92%, transparent); mask-composite: intersect; }
    .lab-pick { padding-right: 1rem; }
    @media (max-aspect-ratio: 11/10) {
      .lab { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr) auto; gap: .5rem; padding-block: 5rem .9rem; }
      .stage { min-height: 0; height: 100%; justify-content: center; gap: .8rem; } .reel { height: 100%; width: auto; } .lab-pick { padding: 0; min-width: 0; }
    }
    /* short portrait phones: the film stands beside the heading, so it keeps its size (a set width: Safari measures an automatic one too wide) */
    @media (max-aspect-ratio: 11/10) and (max-height: 700px) {
      .lab { grid-template: "text film" minmax(0, 1fr) "pick pick" auto / minmax(0, 1fr) 36vw; padding-block: 4.6rem .7rem; }
      .lab-text { grid-area: text; align-self: center; } .lab-text h2 span { display: block; } .stage { grid-area: film; justify-content: end; } .lab-pick { grid-area: pick; }
    }
    @media (max-width: 374px) { .lab-pick .btn { padding-inline: 1.05rem; } }
    /* a phone held sideways, or a small landscape window */
    @media (min-aspect-ratio: 11/10) and (max-height: 500px), (min-aspect-ratio: 11/10) and (max-width: 899px) {
      .lab { grid-template-columns: 1fr auto minmax(230px, 1.25fr); gap: 2vw; padding-block: .5rem; } .reel { --h: min(90svh, 46vw); } .lab-pick { padding: 0; min-width: 0; }
      .lab-pick .btn { min-height: 44px; padding-inline: .85rem; font-size: .82rem; }
    }`,
})
export class MixLab {
  private clip = inject(Clipboard); private snack = inject(MatSnackBar);
  protected shop = SHOPS[0];
  /** Which ingredient belongs to which row, and the colours, are placeholders: replace with the oils the shop really offers. */
  protected rows: { t: string; n: Scent[] }[] = [
    { t: 'Top', n: [{ name: 'Bergamot', img: 'bergamot', c: '#b9c832' }, { name: 'Orange peel', img: 'orangepeel', c: '#f08a1e' }, { name: 'Mint', img: 'mint', c: '#3fae7a' }, { name: 'Pink pepper', img: 'pinkpepper', c: '#d9576b' }, { name: 'Lime', img: 'lime', c: '#8fc63a' }, { name: 'Saffron', img: 'saffron', c: '#d8401c' }, { name: 'Basil', img: 'basil', c: '#4c9a3a' }, { name: 'Blood orange', img: 'bloodorange', c: '#e2482d' }, { name: 'Cardamom', img: 'cardamom', c: '#a9b45a' }, { name: 'Black pepper', img: 'blackpepper', c: '#5a4a4a' }, { name: 'Green pepper', img: 'greenpepper', c: '#5c9a2e' }] },
    { t: 'Heart', n: [{ name: 'Rose', img: 'rose', c: '#c21f3a' }, { name: 'Jasmine', img: 'jasmine', c: '#f0dc9a' }, { name: 'Black plum', img: 'plum', c: '#6a2c6e' }, { name: 'Cinnamon', img: 'cinnamon', c: '#b5622a' }, { name: 'Fig leaf', img: 'figleaf', c: '#4f8f4a' }, { name: 'Clove', img: 'clove', c: '#7a3b22' }, { name: 'Sage', img: 'sage', c: '#8fae8a' }, { name: 'Star anise', img: 'anise', c: '#a5522a' }] },
    { t: 'Base', n: [{ name: 'Oud wood', img: 'oud', c: '#5e3220' }, { name: 'Amber', img: 'amber', c: '#e09020' }, { name: 'White musk', img: 'musk', c: '#d8cfe0' }, { name: 'Cedarwood', img: 'cedarwood', c: '#c47a4a' }, { name: 'Vanilla', img: 'vanilla', c: '#e0b878' }, { name: 'Vetiver', img: 'vetiver', c: '#a98a4e' }, { name: 'Tonka', img: 'tonka', c: '#6b4232' }, { name: 'Sandalwood', img: 'sandalwood', c: '#d3a066' }, { name: 'Oakmoss', img: 'oakmoss', c: '#7f8f5a' }] },
  ];
  protected steps = [
    { t: 'Choose three notes.', d: 'Slide the ingredients and watch the glass take their colour. Then keep scrolling to see it made.' },
    { t: 'Drop by drop.', d: 'The oils are measured by hand, one after the other.' },
    { t: 'Blended together.', d: 'Mixed in the beaker until the three become one.' },
    { t: 'Into the bottle.', d: 'Poured by hand at the counter while you watch.' },
    { t: 'Pressed shut.', d: 'The spray is crimped on so nothing escapes.' },
    { t: 'Yours. Try it.', d: 'One press, and nobody else is wearing it.' },
  ];
  protected sel = signal([1, 0, 1]); protected step = signal(0);
  protected picks = computed(() => this.rows.map((r, i) => r.n[this.sel()[i]]));
  protected recipe = computed(() => { const [a, b, c] = this.picks().map((p) => p.name.toLowerCase()); return `${a[0].toUpperCase() + a.slice(1)} first, then ${b}, resting on ${c}.`; });
  /** Until the visitor touches a row, the rows take turns to slide on by themselves. */
  protected auto = !inject(LiquidService).reduced; private sliders = viewChildren(NoteSlider);
  private cv = viewChild.required<ElementRef<HTMLCanvasElement>>('cv'); private reel = viewChild.required<ElementRef<HTMLElement>>('reel');

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, motion = inject(MotionService), mist = inject(MistService), dr = inject(DestroyRef);
    afterNextRender(() => {
      const c = this.cv().nativeElement, g = c.getContext('2d')!, reel = this.reel().nativeElement;
      const small = () => { const k = document.createElement('canvas'); k.width = MW; k.height = MH; return k.getContext('2d')!; }, ink = small(), cut = small();
      const frames: HTMLImageElement[] = [], masks: HTMLImageElement[] = []; let bottle!: HTMLImageElement, sprayed = false, shown = [0, 1, 2].map((i) => rgb(this.picks()[i].c)), fall = [1, 1, 1], tint = [1, 1, 1], was = this.sel(), wait = 0, turn = 0;
      const pic = (n: string) => { const m = new Image(); m.decoding = 'async'; m.src = `img/make/${n}.webp`; return m; }, ok = (m?: HTMLImageElement) => !!m?.complete && m.naturalWidth > 0;
      const load = () => { for (let i = 0; i < 5; i++) masks.push(pic('mask-' + i)); bottle = pic('bottle'); for (let i = 0; i < FRAMES; i++) frames.push(pic(String(i).padStart(3, '0'))); };
      /** Nearest frame of the scene that has arrived. */
      const near = (f: number, lo: number, hi: number) => { for (let d = 0; d <= hi - lo; d++) for (const k of [f - d, f + d]) if (k >= lo && k <= hi && ok(frames[k])) return k; return -1; };

      dr.onDestroy(motion.onTick((t, dt) => {
        const r = host.getBoundingClientRect(), H = innerHeight; if (r.top < H * 2.5 && !frames.length) load(); if (r.top > H || r.bottom < 0 || !frames.length) return;
        dt = Math.min(dt, 0.04);
        const p = clamp(-r.top / (r.height - H)), n = clamp(AT.filter((a) => p >= a).length - 1, 0, 5); if (n !== this.step()) this.step.set(n);
        // while choosing, the perfumer waits with the chosen colours in the glass; then the film plays on from there
        const sc = Math.max(0, n - 1), lo = SCENES[sc], hi = n ? SCENES[sc + 1] - 1 : lo + 6, u = n ? seg(p, AT[n], AT[n + 1]) : 0, pour = n === 3 ? seg(u, 0, 0.6) : u, idle = Math.sin(t * 1.5) * 1.5;
        
        // the visitor's colours, and the one they become while they are stirred
        shown = shown.map((s, i) => blend(s, rgb(this.picks()[i].c), Math.min(1, dt * 5))); const one = vivid(blend(blend(shown[0], shown[1], 0.36), shown[2], 0.24)), stir = n < 2 ? 0 : n > 2 ? 1 : seg(u, 0.2, 0.85), hue = shown.map((s) => blend(s, one, stir));

        // the drawing idles forward and back a little, so it is alive when you stop
        const f = near(Math.round(clamp(mix(lo, hi, pour) + idle, lo, hi)), lo, hi);
        if (f >= 0) {
          g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(frames[f], 0, 0, c.width, c.height);
          if (ok(masks[sc])) {
            cut.clearRect(0, 0, MW, MH); const at = f - lo; cut.drawImage(masks[sc], (at % COLS) * MW, Math.floor(at / COLS) * MH, MW, MH, 0, 0, MW, MH);
            if (sc === 2 && ok(bottle)) { // the film stops at a quarter full, so the last part of this step fills the bottle to the shoulder
              const k = LEVEL.findIndex((l) => l[0] >= f), a = LEVEL[Math.max(0, k - 1)], b = LEVEL[Math.max(0, k)], drawnAt = f < 60 ? 0.8 : a === b ? b[1] : mix(a[1], b[1], (f - a[0]) / (b[0] - a[0])), y = mix(drawnAt, 0.553, ease(seg(u, 0.6, 0.97))) * MH;
              cut.save(); cut.beginPath(); cut.moveTo(0, MH); for (let x = 0; x <= MW; x += 6) cut.lineTo(x, y + Math.sin(x * 0.11 + t * 5) * 1.6 + Math.sin(x * 0.05 - t * 3) * 1.2); cut.lineTo(MW, MH); cut.clip(); cut.drawImage(bottle, 0, 0, MW, MH); cut.restore();
            }
            ink.globalCompositeOperation = 'source-over'; ink.clearRect(0, 0, MW, MH); const [y0, y1] = sc === 0 ? [0.785, 0.865] : [0.56, 0.95], gr = ink.createLinearGradient(0, y0 * MH, 0, y1 * MH);
            hue.forEach((s, i) => { const on = n === 0 ? tint[i] : n === 1 ? Math.max(1 - seg(u, 0, 0.1), seg(u, 0.24 + i * 0.28, 0.4 + i * 0.28)) : 1, sway = n === 2 ? Math.sin(t * 3 + i * 2) * 0.05 * (1 - stir) : 0; gr.addColorStop(clamp(0.12 + i * 0.38 + sway), css(blend([255, 255, 255], s, on))); });
            ink.fillStyle = gr; ink.fillRect(0, 0, MW, MH); ink.globalCompositeOperation = 'destination-in'; ink.drawImage(cut.canvas, 0, 0);
            g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.9; g.drawImage(ink.canvas, 0, 0, c.width, c.height);
          }
          if (n < 2) hue.forEach((s, i) => { // one drop per note, and one for every new choice
            const d = n ? seg(u, 0.06 + i * 0.28, 0.26 + i * 0.28) : fall[i]; if (d <= 0 || d >= 1) return; const grow = Math.min(1, d * 3), y = mix(0.662, 0.797, Math.pow(seg(d, 0.33, 1), 2)) * c.height;
            g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = css(s); g.beginPath(); g.moveTo(c.width * 0.506, y - 15 * grow); g.quadraticCurveTo(c.width * 0.506 + 9 * grow, y + 2, c.width * 0.506, y + 6 * grow); g.quadraticCurveTo(c.width * 0.506 - 9 * grow, y + 2, c.width * 0.506, y - 15 * grow); g.fill();
          });
        }

        // a new choice falls into the glass as a drop, then colours its layer
        if (was !== this.sel()) { const now = this.sel(); now.forEach((v, i) => { if (v !== was[i]) { fall[i] = 0; tint[i] = Math.min(tint[i], 0.35); } }); was = now; }
        fall = fall.map((d) => Math.min(1, d + dt / 0.6)); tint = tint.map((v, i) => (fall[i] < 1 ? v : v + (1 - v) * Math.min(1, dt * 5)));
        if (this.auto && n === 0 && r.top < H * 0.3 && !host.querySelector('app-note-slider:hover, app-note-slider:focus-within') && (wait += dt) > 2.6) { wait = 0; this.sliders()[turn++ % 3].go(1, false); }
        if (n === 5 && u > 0.12 && !sprayed) { sprayed = true; mist.spray(() => { const q = reel.getBoundingClientRect(); return { x: q.left + q.width * 0.54, y: q.top + q.height * 0.415 }; }, css2hex(one), 0.5, 0.7); }
        if (n < 5) sprayed = false;
      }));
    });
  }
  protected choose(row: number, k: number) { if (this.sel()[row] !== k) this.sel.update((s) => s.map((v, i) => (i === row ? k : v))); }
  protected copy() { this.clip.copy(`My EYOS scent: ${this.picks().map((p, i) => `${this.rows[i].t.toLowerCase()} ${p.name}`).join(', ')}`); this.snack.open('Your recipe is copied', undefined, { duration: 1800 }); }
}
