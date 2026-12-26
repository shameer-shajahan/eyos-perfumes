import { DestroyRef, Directive, ElementRef, afterNextRender, inject } from '@angular/core';
import gsap from 'gsap';
import { LiquidService } from '../../core/liquid.service';

let uid = 0;
/** Text arrives as liquid and settles into type. The filter exists only while it runs. */
export function meltIn(el: HTMLElement, delay = 0) {
  const id = `melt${uid++}`, ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('style', 'position:absolute;width:0;height:0'); svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<filter id="${id}" x="-20%" y="-30%" width="140%" height="160%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".011 .024" numOctaves="2" seed="${uid}"/><feDisplacementMap in="SourceGraphic" xChannelSelector="R" yChannelSelector="G" scale="0"/></filter>`;
  document.body.append(svg);
  const d = svg.querySelector('feDisplacementMap')!, s = { v: 45 }, off = () => { el.style.filter = ''; svg.remove(); };
  el.style.filter = `url(#${id})`;
  gsap.fromTo(el, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.9, delay, ease: 'power3.out', clearProps: 'transform,opacity' });
  return gsap.to(s, { v: 0, duration: 0.95, delay, ease: 'power3.out', onUpdate: () => d.setAttribute('scale', s.v.toFixed(1)), onComplete: off, onInterrupt: off });
}

@Directive({ selector: '[appMelt]' })
export class Melt {
  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, dr = inject(DestroyRef);
    if (inject(LiquidService).reduced) return;
    afterNextRender(() => {
      el.style.opacity = '0'; let tw: gsap.core.Tween | undefined;
      const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); tw = meltIn(el); } }, { threshold: 0.2 });
      io.observe(el); dr.onDestroy(() => { io.disconnect(); tw?.kill(); });
    });
  }
}
