import { Component, DestroyRef, ElementRef, afterNextRender, inject, input, model, output } from '@angular/core';
import { LucideChevronLeft, LucideChevronRight } from '@lucide/angular';
import { MotionService } from '../../../core/motion.service';

export interface Scent { name: string; img: string; /** colour it gives the perfume */ c: string; }

/** An endless row of ingredient pictures. Slide, tap or use the arrows; the one in the middle is chosen. */
@Component({
  selector: 'app-note-slider',
  imports: [LucideChevronLeft, LucideChevronRight],
  host: { class: 'block', role: 'group', '[attr.aria-label]': "label() + ' note'" },
  template: `
    <p class="flex items-baseline justify-between gap-3"><span class="label">{{ label() }} note</span><span class="note text-2xl leading-none stack:text-lg flat:text-lg">{{ items()[index()].name }}</span></p>
    <div class="row">
      <button type="button" class="arrow" [attr.aria-label]="'Previous ' + label().toLowerCase() + ' note'" (click)="go(-1)"><svg lucideChevronLeft [size]="20"></svg></button>
      <div class="view">@for (s of items(); track s.name; let i = $index) { <button type="button" class="it" tabindex="-1" [attr.aria-pressed]="i === index()" [attr.aria-label]="s.name" (click)="tap(i)"><img [src]="'img/note/' + s.img + '.webp'" alt="" draggable="false"></button> }</div>
      <button type="button" class="arrow" [attr.aria-label]="'Next ' + label().toLowerCase() + ' note'" (click)="go(1)"><svg lucideChevronRight [size]="20"></svg></button>
    </div>`,
  styles: `
    .row { display: flex; align-items: center; } .arrow { flex: none; width: 44px; height: 44px; display: grid; place-items: center; color: var(--deep); border-radius: 50%; } .arrow:hover { background: var(--paper); }
    .view { position: relative; flex: 1; min-width: 0; height: clamp(96px, 16vh, 136px); overflow: hidden; touch-action: pan-y; cursor: grab; -webkit-mask-image: linear-gradient(90deg, transparent, #000 18% 82%, transparent); mask-image: linear-gradient(90deg, transparent, #000 18% 82%, transparent); } .view:active { cursor: grabbing; }
    .it { position: absolute; left: 50%; top: 50%; width: clamp(88px, 14.5vh, 124px); aspect-ratio: 1; margin: calc(clamp(88px, 14.5vh, 124px) / -2); will-change: transform; } .it img { width: 100%; height: 100%; object-fit: contain; pointer-events: none; }
    @media (max-aspect-ratio: 11/10) { .view { height: clamp(52px, 8.4svh, 110px); } .it { width: clamp(50px, 8svh, 104px); margin: calc(clamp(50px, 8svh, 104px) / -2); } }
    @media (min-aspect-ratio: 11/10) and (max-height: 500px), (min-aspect-ratio: 11/10) and (max-width: 899px) { .view { height: clamp(44px, 15svh, 66px); } .it { width: clamp(42px, 14svh, 62px); margin: calc(clamp(42px, 14svh, 62px) / -2); } }`,
})
export class NoteSlider {
  items = input.required<Scent[]>(); label = input.required<string>(); index = model.required<number>();
  /** The visitor took over. */
  touched = output<void>();
  private at = 0; private want = 0; private moved = false;
  go(d: number, byHand = true) { if (byHand) this.touched.emit(); this.want = Math.round(this.want) + d; this.pick(); }
  protected tap(i: number) { if (this.moved) return; this.touched.emit(); this.want = Math.round(this.want) + this.off(i, Math.round(this.want)); this.pick(); }
  /** Shortest way round from a position to item i. */
  private off(i: number, from: number) { const n = this.items().length; let d = (((i - from) % n) + n) % n; if (d > n / 2) d -= n; return d; }
  private pick() { const n = this.items().length; this.index.set(((Math.round(this.want) % n) + n) % n); }

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, motion = inject(MotionService), dr = inject(DestroyRef);
    afterNextRender(() => {
      const view = host.querySelector<HTMLElement>('.view')!, its = [...host.querySelectorAll<HTMLElement>('.it')]; this.at = this.want = this.index();
      let down = false, x0 = 0, w0 = 0, gap = 90;
      view.addEventListener('pointerdown', (e) => { down = true; this.moved = false; x0 = e.clientX; w0 = this.at; });
      const move = (e: PointerEvent) => { if (!down) return; const d = e.clientX - x0; if (!this.moved && Math.abs(d) > 7) { this.moved = true; this.touched.emit(); } if (this.moved) { this.at = this.want = w0 - d / gap; this.pick(); } };
      const up = () => { if (!down) return; down = false; if (this.moved) this.want = Math.round(this.want); };
      addEventListener('pointermove', move, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
      const off = motion.onTick((t, dt) => {
        const r = view.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
        gap = Math.min(r.width / 3.4, its[0].offsetWidth * 0.94); if (!down || !this.moved) this.at += (this.want - this.at) * Math.min(1, Math.min(dt, 0.04) * 8);
        its.forEach((e, i) => {
          const d = this.off(i, this.at), a = Math.abs(d), on = a < 2.4; e.style.visibility = on ? '' : 'hidden'; if (!on) return;
          e.style.transform = `translate3d(${d * gap}px,${Math.sin(t * 1.5 + i) * 2.5 * Math.max(0, 1 - a)}px,0) scale(${1 - Math.min(1, a) * 0.42}) rotate(${d * 9}deg)`; e.style.opacity = String(1 - Math.min(1, a) * 0.35);
        });
      });
      dr.onDestroy(() => { off(); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); });
    });
  }
}
