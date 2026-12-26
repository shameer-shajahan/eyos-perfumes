import { NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, ElementRef, TemplateRef, afterNextRender, computed, contentChild, inject, input } from '@angular/core';
import { LiquidService } from '../../core/liquid.service';
import { MotionService } from '../../core/motion.service';

/** A row of cards on the inside of a cylinder. It turns slowly on its own and waits while you point at a card or use the keyboard. Drag, swipe, arrow keys; it glides and settles like something heavy in liquid. */
@Component({
  selector: 'app-arc',
  imports: [NgTemplateOutlet],
  host: { class: 'relative block flat:[zoom:.72] max-[359px]:[zoom:.86] h-[calc(500px+max(200px,20vw))] w-full select-none overflow-hidden cursor-grab active:cursor-grabbing [touch-action:pan-y]', tabindex: '0', role: 'group', '[attr.aria-label]': 'label()' },
  template: `<div class="pointer-events-none absolute inset-0 [perspective:1100px] [transform-style:preserve-3d]">
      @for (i of slots(); track i) { <div class="arc-card pointer-events-auto absolute left-1/2 top-[300px] will-change-transform" [attr.aria-hidden]="i >= count() ? 'true' : null"><ng-container [ngTemplateOutlet]="tpl()!" [ngTemplateOutletContext]="{ $implicit: i % count() }" /></div> }
    </div>
    <svg class="pointer-events-none absolute inset-x-0 top-[500px] h-[max(200px,20vw)] w-full overflow-visible" viewBox="0 0 1600 240" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <path [attr.id]="id" d="M-150 360Q800 -150 1750 360" fill="none" /><text class="note" font-size="36" fill="var(--deep)"><textPath class="arc-text" [attr.href]="'#' + id">{{ line() }}</textPath></text></svg>`,
})
export class Arc {
  count = input.required<number>(); label = input.required<string>(); text = input.required<string>();
  protected tpl = contentChild.required(TemplateRef);
  protected slots = computed(() => Array.from({ length: Math.ceil(15 / this.count()) * this.count() }, (_, i) => i));
  protected line = computed(() => Array(8).fill(this.text()).join('  ✦  '));
  protected id = 'arc' + Math.random().toString(36).slice(2, 8);
  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, motion = inject(MotionService), dr = inject(DestroyRef), still = inject(LiquidService).reduced;
    afterNextRender(() => {
      const cards = [...host.querySelectorAll<HTMLElement>('.arc-card')], tp = host.querySelector('.arc-text')!, N = cards.length;
      let u = 0, v = 0, down = false, lx = 0, sx = 0, moved = false, target: number | null = null, sway = 0;
      const step = () => (innerWidth < 800 ? 0.42 : 0.37);
      /** cards per second when nobody touches it */
      const DRIFT = still ? 0 : 0.13; let hover = false, drift = 0;
      host.addEventListener('pointerover', (e) => { hover = e.pointerType === 'mouse' && !!(e.target as Element).closest('.arc-card'); }); host.addEventListener('pointerleave', () => { hover = false; });
      host.addEventListener('focusout', () => { target = null; });
      host.addEventListener('pointerdown', (e) => { down = true; lx = sx = e.clientX; moved = false; v = 0; target = null; });
      const move = (e: PointerEvent) => { if (!down) return; const d = e.clientX - lx; lx = e.clientX; if (Math.abs(e.clientX - sx) > 7) moved = true; const du = (-d / innerWidth) * (innerWidth < 800 ? 2.6 : 5); u += du; v = v * 0.6 + du * 0.4 * 60; };
      const up = () => { if (!down) return; down = false; target = null; };
      addEventListener('pointermove', move, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
      host.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
      // the repeats that fill the circle can be clicked, but the keyboard and screen readers meet each perfume once
      cards.slice(this.count()).forEach((c) => c.querySelectorAll('a').forEach((a) => (a.tabIndex = -1))); host.addEventListener('mousedown', (e) => e.preventDefault());
      host.addEventListener('dragstart', (e) => e.preventDefault());
      host.addEventListener('keydown', (e) => { const k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (k) { e.preventDefault(); target = Math.round(target ?? u) + k; } });
      host.addEventListener('focusin', (e) => { const i = cards.findIndex((c) => c.contains(e.target as Node)); if (i >= 0 && !down) { let d = (i - u) % N; if (d > N / 2) d -= N; if (d < -N / 2) d += N; target = u + d; } });
      const off = motion.onTick((t, dt) => {
        const r = host.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
        dt = Math.min(dt, 0.04);
        if (!down) { if (target !== null) u += (target - u) * Math.min(1, dt * 6); else { u += v * dt; v *= Math.exp(-2.6 * dt); u += drift * dt; } }
        const rest = down || hover || target !== null || host.matches(':focus-visible, :has(:focus-visible)'); drift += ((rest ? 0 : DRIFT) - drift) * Math.min(1, dt * 2.5);
        if (!DRIFT && !down && target === null && Math.abs(v) < 0.4) u += (Math.round(u) - u) * dt * 2.2;
        const speed = down ? v : v + motion.velocity * 0.012; sway += (speed - sway) * Math.min(1, dt * 5);
        const R = innerWidth < 800 ? 700 : 820, s = step();
        cards.forEach((c, i) => {
          let d = (((i - u) % N) + N) % N; if (d > N / 2) d -= N; const a = d * s, vis = Math.abs(a) < 1.3;
          c.style.visibility = vis ? '' : 'hidden'; if (!vis) return;
          const bob = Math.sin(t * 1.2 + i) * 4;
          c.style.transform = `translate(-50%,-50%) translate3d(${Math.sin(a) * R}px,${bob + (1 - Math.cos(a)) * 250}px,${(1 - Math.cos(a)) * R * 0.95}px) rotateZ(${a * 9}deg) rotateY(${-a}rad) skewX(${Math.max(-9, Math.min(9, -sway * 1.6))}deg)`;
        });
        tp.setAttribute('startOffset', String(-900 - ((u * 60 + t * 14) % 700)));
      });
      dr.onDestroy(() => { off(); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); });
    });
  }
}
