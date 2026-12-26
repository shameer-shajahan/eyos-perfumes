import { Injectable, inject } from '@angular/core';
import { PERFUMES, Perfume } from '../data/perfumes';
import { LiquidService } from './liquid.service';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private liquid = inject(LiquidService);
  current: Perfume = PERFUMES[0];
  apply(p: Perfume) {
    this.current = p;
    const s = document.documentElement.style;
    s.setProperty('--paper', p.paper); s.setProperty('--paper2', p.paper2); s.setProperty('--deep', p.deep); s.setProperty('--accent', p.accent); s.setProperty('--liquid', p.liquid);
    this.liquid.setColor(p.liquid);
  }
}
