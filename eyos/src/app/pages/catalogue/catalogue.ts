import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { LucidePlus, LucideSearch } from '@lucide/angular';
import { map, startWith } from 'rxjs';
import { CartService } from '../../core/cart.service';
import { PERFUMES, bottleImg, imgOf, nameOf, notesOf } from '../../data/perfumes';
import { Bottle } from '../../shared/components/bottle';
import { Footer } from '../../layout/footer';
import { Melt } from '../../shared/liquid/liquid-reveal';

@Component({
  selector: 'app-catalogue',
  imports: [AsyncPipe, ReactiveFormsModule, MatFormFieldModule, MatSelectModule, RouterLink, Bottle, Footer, Melt, LucidePlus, LucideSearch],
  template: `
  <section class="gut min-h-screen bg-gradient-to-b from-paper to-white pb-28 pt-28">
    <h1 appMelt><span class="big text-[clamp(min(3.6rem,15.5vw),10vw,10rem)]">All </span><span class="ital text-[clamp(min(3.6rem,15.5vw),10vw,10rem)]">perfumes</span></h1>
    <form [formGroup]="form" class="mt-8 flex flex-wrap items-center gap-3" role="search" (submit)="$event.preventDefault()">
      <div class="flex flex-wrap gap-2" role="group" aria-label="Kind of scent">@for (m of moods; track m) { <button type="button" class="btn" [class.solid]="form.value.mood === m" [attr.aria-pressed]="form.value.mood === m" (click)="form.controls.mood.setValue(m)">{{ m }}</button> }</div>
      <div class="ml-auto flex items-center gap-3 max-[760px]:ml-0 max-[760px]:w-full max-[520px]:flex-col">
      <label class="flex h-12 min-w-0 items-center gap-2 rounded-full border-[1.5px] border-deep/35 bg-white px-4 max-[760px]:flex-1 max-[520px]:w-full max-[520px]:flex-none"><svg lucideSearch [size]="17"></svg><span class="sr-only">Search by name or note</span><input type="search" formControlName="q" placeholder="Name or note" class="w-full min-w-0 bg-transparent outline-none min-[760px]:w-44"></label>
      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-52 max-[520px]:w-full"><mat-label>Sort by</mat-label><mat-select formControlName="sort"><mat-option value="no">Collection order</mat-option><mat-option value="low">Price, low to high</mat-option><mat-option value="high">Price, high to low</mat-option><mat-option value="name">Name, A to Z</mat-option></mat-select></mat-form-field></div>
    </form>
    @if (list$ | async; as list) {
      <p class="mt-6 text-ink/75" aria-live="polite">{{ list.length }} {{ list.length === 1 ? 'perfume' : 'perfumes' }}</p>
      <ul class="mt-4 grid grid-cols-[repeat(auto-fill,minmax(min(100%,330px),1fr))] gap-x-6 gap-y-12">
        @for (p of list; track p.slug) {
          <li class="card relative" (pointerenter)="hover($event, b)">
            <a [routerLink]="['/perfume', p.slug]" class="group block">
              <div class="relative grid h-[430px] flat:h-[300px] place-items-center rounded-3xl transition-[border-radius] duration-700 group-hover:rounded-[64px]" [style.background]="'linear-gradient(' + p.paper + ',' + p.paper2 + ')'">
                @for (n of pics(p); track n; let k = $index) { <img [src]="n" alt="" loading="lazy" class="bit b{{ k }}"> }
                <app-bottle #b [p]="p" class="h-[300px] flat:h-[220px]" />
              </div>
              <div class="mt-4 flex items-baseline justify-between gap-3"><h2 class="text-3xl"><span class="font-display uppercase" [style.color]="p.deep">{{ p.first }}</span>&ngsp;<span class="note !font-semibold" [style.color]="p.accent">{{ p.last }}</span></h2><strong class="text-lg">AED {{ p.price }}</strong></div>
              <p class="mt-1 text-ink/75">{{ p.family }}, {{ p.size }}</p>
              <p class="mt-2 leading-relaxed">{{ noteLine(p) }}</p>
            </a>
            <div class="mt-4 flex gap-2"><button class="btn solid" (click)="cart.add(p)"><svg lucidePlus [size]="17"></svg> Add to bag</button><a class="btn" [routerLink]="['/perfume', p.slug]" [attr.aria-label]="'Details of ' + name(p)">Details</a></div>
          </li>
        } @empty { <li class="py-20"><p class="note text-3xl">Nothing matches that yet.</p><button class="btn mt-5" (click)="form.reset()">Show all perfumes</button></li> }
      </ul>
    }
  </section>
  <app-footer />`,
  styles: `
    .bit { position: absolute; width: 92px; height: 92px; object-fit: contain; transition: transform 1s cubic-bezier(.2,.9,.25,1); }
    .b0 { left: 5%; bottom: 7%; rotate: -12deg; } .b1 { right: 5%; bottom: 9%; rotate: 14deg; } .b2 { right: 7%; top: 9%; width: 66px; height: 66px; rotate: 20deg; } .b3 { left: 7%; top: 12%; width: 60px; height: 60px; rotate: -20deg; }
    .card:hover .b0 { transform: translate(14px,-16px) rotate(-14deg); } .card:hover .b1 { transform: translate(-14px,-14px) rotate(16deg); } .card:hover .b2 { transform: translate(-10px,14px) rotate(-18deg); } .card:hover .b3 { transform: translate(12px,12px) rotate(18deg); }`,
})
export class Catalogue {
  protected cart = inject(CartService); protected name = nameOf; protected bottle = bottleImg;
  protected moods = ['All', ...new Set(PERFUMES.map((p) => p.mood))];
  protected form = new FormGroup({
    mood: new FormControl('All', { nonNullable: true }), q: new FormControl('', { nonNullable: true }), sort: new FormControl<'no' | 'low' | 'high' | 'name'>('no', { nonNullable: true }),
  });
  protected list$ = this.form.valueChanges.pipe(startWith(null), map(() => {
    const { mood, q, sort } = this.form.getRawValue(), s = q.trim().toLowerCase();
    const l = PERFUMES.filter((p) => (mood === 'All' || p.mood === mood) && (!s || [nameOf(p), p.family, ...notesOf(p).map((n) => n.name)].join(' ').toLowerCase().includes(s)));
    return l.sort((a, b) => (sort === 'low' ? a.price - b.price : sort === 'high' ? b.price - a.price : sort === 'name' ? nameOf(a).localeCompare(nameOf(b)) : a.no.localeCompare(b.no)));
  }));
  protected noteLine = (p: (typeof PERFUMES)[number]) => notesOf(p).slice(0, 6).map((n) => n.name).join(', ');
  protected pics = (p: (typeof PERFUMES)[number]) => notesOf(p).map((n) => imgOf(n.name)).filter(Boolean).slice(0, 4);
  private last = 0;
  protected hover(e: PointerEvent, b: Bottle) { if (e.pointerType !== 'mouse' || e.timeStamp - this.last < 900) return; this.last = e.timeStamp; void b.spray(); }
}
