import { Injectable, inject } from '@angular/core';
import gsap from 'gsap';
import Lenis from 'lenis';
import { LiquidService } from './liquid.service';
import { MistService } from './mist.service';

/** One clock: scroll, photos and liquid all advance in the same tick. */
@Injectable({ providedIn: 'root' })
export class MotionService {
  private liquid = inject(LiquidService);
  private mist = inject(MistService);
  lenis!: Lenis;
  velocity = 0;
  private subs = new Set<(t: number, dt: number) => void>();

  start(liquid: HTMLCanvasElement, mist: HTMLCanvasElement) {
    history.scrollRestoration = 'manual';
    this.liquid.init(liquid); this.mist.init(mist);
    this.lenis = new Lenis({ autoRaf: false, lerp: 0.11, wheelMultiplier: 1.4, smoothWheel: !this.liquid.reduced, anchors: false });
    gsap.ticker.lagSmoothing(0);
    gsap.ticker.add((time, ms) => {
      const dt = ms / 1000;
      this.lenis.raf(time * 1000);
      this.velocity += ((this.lenis.velocity || 0) - this.velocity) * 0.18;
      this.liquid.scroll(this.velocity);
      this.subs.forEach((f) => f(time, dt));
      this.mist.tick(dt);
      this.liquid.tick(dt);
    });
  }
  onTick(f: (t: number, dt: number) => void) { this.subs.add(f); return () => { this.subs.delete(f); }; }
  top() { this.lenis?.scrollTo(0, { immediate: true, force: true }); }
}
