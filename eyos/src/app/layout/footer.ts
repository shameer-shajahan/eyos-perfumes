import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { INSTAGRAM, PERFUMES, SHOPS, nameOf } from '../data/perfumes';
import { LiquidEdge } from '../shared/liquid/liquid-edge';
import { Wordmark } from './wordmark';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, LiquidEdge, Wordmark],
  template: `<footer class="gut relative overflow-hidden bg-brand pb-8 pt-56 flat:pt-36 text-[#f6e6d2]">
    <app-liquid-edge [color]="edge" />
    <div class="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
      <p class="note max-w-[16ch] text-4xl md:text-5xl">Experience your own scent.</p>
      <nav aria-label="Perfumes" class="flex flex-col items-start"><a routerLink="/perfumes" class="py-1.5 font-bold hover:text-gold">All perfumes</a>@for (p of perfumes; track p.slug) { <a [routerLink]="['/perfume', p.slug]" class="py-1.5 hover:text-gold">{{ name(p) }}</a> }</nav>
      <div class="flex flex-col items-start">@for (s of shops; track s.tel) { <a [href]="'tel:' + s.tel" class="py-1.5 hover:text-gold">{{ s.name }}, {{ s.city }}<br><strong>{{ s.phone }}</strong></a> }
        <a [href]="ig" target="_blank" rel="noopener" class="py-1.5 hover:text-gold">Instagram, &#64;eyos.perfumes</a></div>
    </div>
    <app-wordmark class="mt-16 text-[#f0cd95]" />
  </footer>`,
})
export class Footer { protected perfumes = PERFUMES; protected shops = SHOPS; protected ig = INSTAGRAM; protected name = nameOf; protected edge = 'var(--paper)'; }
