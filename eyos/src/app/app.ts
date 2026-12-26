import { AsyncPipe } from '@angular/common';
import { Component, ElementRef, afterNextRender, effect, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationCancel, NavigationCancellationCode, NavigationEnd, NavigationError, NavigationSkipped, Router, RouterLink, RouterOutlet } from '@angular/router';
import { A11yModule } from '@angular/cdk/a11y';
import { LucideMinus, LucidePlus, LucideShoppingBag, LucideX } from '@lucide/angular';
import { filter } from 'rxjs';
import { CartService } from './core/cart.service';
import { LiquidService } from './core/liquid.service';
import { MotionService } from './core/motion.service';
import { PERFUMES, SHOPS, bottleImg, nameOf } from './data/perfumes';
import { Wordmark } from './layout/wordmark';

@Component({
  selector: 'app-root',
  imports: [AsyncPipe, RouterOutlet, RouterLink, A11yModule, Wordmark, LucideShoppingBag, LucideX, LucidePlus, LucideMinus],
  templateUrl: './app.html',
  host: { '(document:keydown.escape)': 'close()' },
})
export class App {
  protected cart = inject(CartService);
  private liquid = inject(LiquidService); private motion = inject(MotionService); private router = inject(Router);
  protected perfumes = PERFUMES; protected shops = SHOPS; protected name = nameOf; protected bottle = bottleImg;
  protected ready = signal(false); protected menu = signal(false); protected hidden = signal(false);
  protected cartOpen = toSignal(this.cart.open$, { initialValue: false });
  private liquidEl = viewChild.required<ElementRef<HTMLCanvasElement>>('liquid');
  private mistEl = viewChild.required<ElementRef<HTMLCanvasElement>>('mist');
  private fill = viewChild.required<ElementRef<HTMLElement>>('fill');
  private busy = false;

  constructor() {
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd || e instanceof NavigationCancel || e instanceof NavigationError || e instanceof NavigationSkipped)).subscribe((e) => {
      if (!this.ready()) return;
      if (e instanceof NavigationCancel && e.code === NavigationCancellationCode.SupersededByNewNavigation) return;
      if (e instanceof NavigationEnd || e instanceof NavigationSkipped) { this.menu.set(false); this.cart.open$.next(false); this.motion.top(); this.hidden.set(false); }
      requestAnimationFrame(() => requestAnimationFrame(() => { this.motion.lenis.resize(); this.liquid.drain(); }));
    });
    effect(() => { const lock = this.menu() || this.cartOpen(); if (!this.ready()) return; lock ? this.motion.lenis.stop() : this.motion.lenis.start(); });
    afterNextRender(async () => {
      // wait for the display fonts so headlines do not jump
      await Promise.race([Promise.all(['500 40px "Manrope Variable"', '400 40px Anton', 'italic 640 40px "Fraunces Variable"'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2500))]);
      this.motion.start(this.liquidEl().nativeElement, this.mistEl().nativeElement);
      if (typeof ngDevMode !== 'undefined' && ngDevMode) Object.assign(window, { __eyos: { liquid: this.liquid, motion: this.motion } });
      this.ready.set(true);
      let last = 0;
      this.motion.onTick((t) => {
        const l = this.motion.lenis, y = l.scroll, f = this.fill().nativeElement;
        f.style.transform = `translateY(${(1 - l.progress) * 100}%) skewY(${Math.max(-14, Math.min(14, this.motion.velocity * 0.4 + Math.sin(t * 2) * 1.5))}deg)`;
        if (Math.abs(y - last) > 12) { const hero = document.querySelector('.hero')?.getBoundingClientRect().bottom ?? 0, h = y > last && y > 100 && hero < innerHeight; if (h !== this.hidden()) this.hidden.set(h); last = y; }
      });
    });
  }

  protected async toggleMenu() {
    if (this.busy) return; this.busy = true;
    await this.liquid.cover();
    this.menu.update((v) => !v); await new Promise((q) => requestAnimationFrame(q)); void this.liquid.drain(); this.busy = false;
  }
  protected close() { this.menu.set(false); this.cart.open$.next(false); }
}
