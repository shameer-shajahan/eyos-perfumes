import { Component, DestroyRef, ElementRef, afterNextRender, computed, effect, inject, input } from '@angular/core';
import { LiquidService } from '../../core/liquid.service';
import { MotionService } from '../../core/motion.service';

const R = 326, LEVEL = [0, 0.36, 0.64, 0.9], TURN = 2 * Math.PI * 338;

/**
 * The round glass behind the bottle. Each movement (top, heart, base) pours in more perfume: the level rises with a slosh,
 * a ring of liquid runs outwards, and the names around the edge spin and settle. It follows time, not scroll distance, so it plays in full on a fast scroll.
 */
@Component({
  selector: 'app-bowl',
  host: { class: 'pointer-events-none block', 'aria-hidden': 'true' },
  template: `<svg class="h-full w-full overflow-visible" viewBox="0 0 800 800">
    <defs><clipPath id="bowlClip"><circle cx="400" cy="400" r="326" /></clipPath>
      <linearGradient id="bowlG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--liquid)" stop-opacity=".5" /><stop offset="1" stop-color="var(--liquid)" stop-opacity=".2" /></linearGradient></defs>
    @for (k of [0, 1, 2]; track k) { <path class="wavering" fill="none" stroke="var(--liquid)" opacity="0" /> }
    <circle cx="400" cy="400" r="326" fill="#fff" fill-opacity=".45" />
    <g clip-path="url(#bowlClip)"><path class="w0" fill="var(--liquid)" opacity=".16" /><path class="w1" fill="url(#bowlG)" />@for (b of bubbles; track $index) { <circle class="bub" fill="#fff" fill-opacity=".55" stroke="var(--liquid)" stroke-opacity=".35" [attr.r]="b.r" /> }</g>
    <circle cx="400" cy="400" r="338" fill="none" stroke="var(--accent)" stroke-opacity=".28" stroke-width="2" />
    <circle class="arc" cx="400" cy="400" r="338" fill="none" stroke="var(--accent)" stroke-width="6" stroke-linecap="round" transform="rotate(-90 400 400)" />
    <circle cx="400" cy="400" r="396" fill="none" stroke="var(--deep)" stroke-width="2.4" stroke-dasharray="0 11" stroke-linecap="round" stroke-opacity=".35" />
    <g class="names"><path id="bowlPath" d="M400 42a358 358 0 1 1-.01 0" fill="none" /><text font-size="24" font-weight="700" fill="var(--deep)"><textPath href="#bowlPath" textLength="2240">{{ line() }}</textPath></text></g></svg>`,
  styles: `.names { transform-origin: 400px 400px; }`,
})
export class Bowl {
  /** How many movements are open: 0 to 3. */
  stage = input.required<number>(); names = input.required<string[]>();
  protected line = computed(() => this.names().join('  ·  ') + '  ·  ');
  protected bubbles = Array.from({ length: 16 }, (_, i) => ({ r: 3 + ((i * 7) % 9), x: 130 + ((i * 167) % 540), v: 46 + ((i * 29) % 60), o: (i * 83) % 600 }));
  private rings: number[] = [9, 9, 9]; private next = 0; private spin = 0; private slosh = 0; private was = 0;

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, motion = inject(MotionService), still = inject(LiquidService).reduced, dr = inject(DestroyRef);
    effect(() => { const n = this.stage(); if (n > this.was && !still) { this.rings[this.next++ % 3] = 0; this.spin = 190; this.slosh = 1; } this.was = n; });
    afterNextRender(() => {
      const q = (s: string) => el.querySelector<SVGElement>(s)!, w0 = q('.w0'), w1 = q('.w1'), arc = q('.arc'), names = q('.names'), rs = [...el.querySelectorAll('.wavering')], bs = [...el.querySelectorAll('.bub')];
      let lvl = 0, ang = 0;
      const off = motion.onTick((t, dt) => {
        const b = el.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight) return;
        dt = still ? 1 : Math.min(dt, 0.04); if (still) t = 0;
        lvl += (LEVEL[this.stage()] - lvl) * Math.min(1, dt * 3.4); this.slosh *= Math.exp(-1.5 * dt); this.spin *= Math.exp(-2.2 * dt); ang += dt * (3 + this.spin);
        const top = 400 + R - lvl * R * 2, amp = 7 + this.slosh * 26 + Math.min(12, Math.abs(motion.velocity) * 0.25), tip = Math.sin(t * 5) * this.slosh * 0.16;
        const wave = (p: number, o: number) => { let d = 'M60 760'; for (let x = 60; x <= 740; x += 20) d += `L${x} ${(top + o + (x - 400) * tip * p + Math.sin(x * 0.014 * p + t * 2.1 * p) * amp + Math.sin(x * 0.031 - t * 2.9) * amp * 0.35).toFixed(1)}`; return d + 'V760Z'; };
        w0.setAttribute('d', wave(-0.8, -14)); w1.setAttribute('d', wave(1, 0)); names.style.transform = `rotate(${ang}deg)`;
        arc.setAttribute('stroke-dasharray', `${((TURN * lvl) / 0.9).toFixed(1)} ${TURN * 2}`); arc.setAttribute('opacity', lvl > 0.01 ? '1' : '0');
        bs.forEach((c, i) => { const s = this.bubbles[i], span = Math.max(1, 726 - top), y = 726 - ((t * s.v + s.o) % (span + 60)); c.setAttribute('cx', String(s.x + Math.sin(t * 1.6 + i) * 9)); c.setAttribute('cy', y.toFixed(1)); c.setAttribute('opacity', String(still || lvl < 0.05 ? 0 : Math.max(0, Math.min(1, (y - top) / 40)))); });
        rs.forEach((p, i) => {
          const a = (this.rings[i] += dt), k = a / 1.5; if (k > 1) { p.setAttribute('opacity', '0'); return; }
          const r = 200 + (1 - Math.pow(1 - k, 3)) * 330, am = 16 * (1 - k); let d = ''; for (let j = 0; j <= 72; j++) { const th = (j / 72) * 6.28319, rr = r + Math.sin(th * 7 + t * 4) * am + Math.sin(th * 4 - t * 3) * am * 0.7; d += `${j ? 'L' : 'M'}${(400 + Math.cos(th) * rr).toFixed(1)} ${(400 + Math.sin(th) * rr).toFixed(1)}`; }
          p.setAttribute('d', d + 'Z'); p.setAttribute('stroke-width', String(3 + 24 * (1 - k))); p.setAttribute('opacity', String(0.5 * (1 - k)));
        });
      });
      dr.onDestroy(off);
    });
  }
}
