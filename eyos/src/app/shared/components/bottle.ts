import { Component, DestroyRef, ElementRef, computed, inject, input, signal } from '@angular/core';
import gsap from 'gsap';
import { LiquidService } from '../../core/liquid.service';
import { MistService } from '../../core/mist.service';
import { Perfume, bottleImg } from '../../data/perfumes';

/** The bottle, in layers: glass, atomiser and cap move on their own so it can open and spray. */
@Component({
  selector: 'app-bottle',
  host: { class: 'relative block shrink-0', '[style.aspect-ratio]': 'p().art.ratio', '[class.wait]': 'p().art.neck && !ready()' },
  template: `
    @if (p().art.neck; as n) {
      <img class="lay" [src]="'img/bottle/' + p().slug + '-body.webp'" [alt]="p().alt" draggable="false" [attr.fetchpriority]="eager() ? 'high' : null">
      <div class="pump" [style.bottom.%]="(1 - p().art.base!) * 100" [style.width.%]="n * 100"><img class="head" src="img/bottle/pump-head.webp" alt=""><img class="lay" src="img/bottle/pump-collar.webp" alt=""></div>
      <img class="lay cap" [src]="'img/bottle/' + p().slug + '-cap.webp'" alt="" draggable="false" (load)="ready.set(true)" (error)="ready.set(true)">
    } @else { <img class="lay" [src]="src()" [alt]="p().alt" draggable="false" [attr.fetchpriority]="eager() ? 'high' : null"> }`,
  styles: `
    .lay, .head { position: absolute; inset: 0; width: 100%; height: 100%; max-width: none; user-select: none; }
    .pump { position: absolute; left: 50%; aspect-ratio: 187 / 230; translate: -50% 0; opacity: 0; }
    /* the glass waits for its cap, so a slow connection never shows half a bottle */
    :host(.wait) .lay { opacity: 0; }
    .cap { will-change: transform; }`,
})
export class Bottle {
  p = input.required<Perfume>(); eager = input(false); protected ready = signal(false);
  protected src = computed(() => bottleImg(this.p()));
  private el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private mist = inject(MistService); private liquid = inject(LiquidService);
  private tl?: gsap.core.Timeline;
  constructor() { inject(DestroyRef).onDestroy(() => this.tl?.kill()); }

  private nozzle = () => {
    const h = this.el.querySelector('.head')?.getBoundingClientRect(); if (h) return { x: h.left + h.width * 0.48, y: h.top + h.height * 0.155 };
    const r = this.el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.03 };
  };
  /** Cap off, press, mist. Resolves while the mist is still opening; `close` puts the cap back afterwards. */
  spray(close = true): Promise<void> {
    if (this.liquid.reduced) return Promise.resolve();
    this.tl?.kill(); const q = (s: string) => this.el.querySelector(s), cap = q('.cap'), head = q('.head'), pump = q('.pump'), H = this.el.clientHeight;
    const go = () => this.mist.spray(this.nozzle, this.p().liquid, 0.42, Math.min(1, Math.max(0.42, H / 620)));
    return new Promise((done) => {
      const tl = (this.tl = gsap.timeline({ onInterrupt: done }));
      if (!cap) { tl.to(this.el, { y: H * 0.012, rotation: -1.2, duration: 0.14, ease: 'power2.in' }).call(go).call(() => done(), [], '+=.42').to(this.el, { y: 0, rotation: 0, duration: 0.4, ease: 'power2.out' }, '+=.05'); return; }
      tl.set(pump, { opacity: 1 }).to(cap, { y: -H * 0.3, duration: 0.34, ease: 'power2.out' }).to(cap, { x: H * 0.26, y: -H * 0.24, rotation: 34, opacity: 0, duration: 0.34, ease: 'power1.in' }, '-=.06')
        .to(head, { yPercent: 8, duration: 0.1, ease: 'power2.in' }, '-=.08').call(go).call(() => done(), [], '+=.42').to(head, { yPercent: 0, duration: 0.24 }, '+=.08');
      if (close) tl.to(cap, { x: 0, y: -H * 0.3, rotation: 0, opacity: 1, duration: 0.5, ease: 'power2.out' }, '+=.7').to(cap, { y: 0, duration: 0.3, ease: 'power2.in' }).set(pump, { opacity: 0 });
    });
  }
  /** Close the bottle and dry the screen. */
  calm() { this.reset(); this.mist.clear(); }
  /** Straight back to the closed bottle. */
  reset() { this.tl?.kill(); this.tl = undefined; gsap.set([this.el, ...this.el.querySelectorAll('.cap,.head')], { x: 0, y: 0, yPercent: 0, rotation: 0, opacity: 1 }); const p = this.el.querySelector('.pump'); if (p) gsap.set(p, { opacity: 0 }); }
}
