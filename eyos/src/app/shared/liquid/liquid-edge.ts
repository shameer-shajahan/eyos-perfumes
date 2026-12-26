import { Component, DestroyRef, ElementRef, afterNextRender, inject, input, viewChild } from '@angular/core';
import { MotionService } from '../../core/motion.service';

/** A section boundary made of perfume. It rocks with scroll speed and drips as it passes. */
@Component({
  selector: 'app-liquid-edge',
  host: { class: 'pointer-events-none absolute inset-x-0 z-10 block', '[style.top]': "'-1px'", 'aria-hidden': 'true' },
  template: `<svg class="block h-[190px] w-full" viewBox="0 0 1000 190" preserveAspectRatio="none">
    <path #b [attr.fill]="color()" opacity=".45" /><path #a [attr.fill]="color()" /></svg>`,
})
export class LiquidEdge {
  color = input.required<string>();
  private a = viewChild.required<ElementRef<SVGPathElement>>('a');
  private b = viewChild.required<ElementRef<SVGPathElement>>('b');
  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, motion = inject(MotionService), dr = inject(DestroyRef);
    const drips = Array.from({ length: 6 }, (_, i) => ({ x: 60 + i * 165 + Math.random() * 40, w: 18 + Math.random() * 20, l: 0.3 + Math.random() * 0.75, o: Math.random() }));
    let amp = 0;
    const path = (t: number, base: number, a: number, p: number, k: number) => {
      let d = 'M0 0H1000';
      for (let x = 1000; x >= 0; x -= 8) {
        let y = base + Math.sin(x * 0.011 + t * 1.3 * k) * a + Math.sin(x * 0.027 - t * 1.9 * k) * a * 0.45;
        for (const r of drips) { const q = (x - r.x * (k > 1 ? 1 : 0.97)) / r.w; if (q > -3 && q < 3) y += Math.exp(-q * q) * r.l * 60 * Math.max(0, Math.min(1, p * 1.5 - r.o * 0.5)); }
        d += `L${x} ${Math.min(188, y).toFixed(1)}`;
      }
      return d + 'Z';
    };
    afterNextRender(() => dr.onDestroy(motion.onTick((t, dt) => {
      const r = host.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
      amp += (Math.min(1, Math.abs(motion.velocity) / 45) - amp) * Math.min(1, dt * 4);
      const p = 1 - r.top / innerHeight;
      this.a().nativeElement.setAttribute('d', path(t, 20, 5 + amp * 20, p, 1.2)); this.b().nativeElement.setAttribute('d', path(t + 2, 30, 8 + amp * 26, p * 0.9, 0.8));
    })));
  }
}
