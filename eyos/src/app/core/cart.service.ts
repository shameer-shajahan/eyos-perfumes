import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, combineLatest, map } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Perfume, bySlug, nameOf } from '../data/perfumes';

export interface CartLine { slug: string; qty: number; }
const KEY = 'eyos.cart.v1', MAX_QTY = 20;

@Injectable({ providedIn: 'root' })
export class CartService {
  private snack = inject(MatSnackBar);
  private readonly lines$ = new BehaviorSubject<CartLine[]>(this.load());
  readonly open$ = new BehaviorSubject(false);
  readonly items$ = this.lines$.pipe(map((ls) => ls.map((l) => ({ perfume: bySlug(l.slug)!, qty: l.qty }))));
  readonly count$ = this.lines$.pipe(map((ls) => ls.reduce((n, l) => n + l.qty, 0)));
  readonly total$ = this.items$.pipe(map((is) => is.reduce((n, i) => n + i.qty * i.perfume.price, 0)));
  readonly view$ = combineLatest({ items: this.items$, count: this.count$, total: this.total$ });

  constructor() {
    this.lines$.subscribe((l) => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* private mode */ } });
    // the "added" message would cover the checkout button of the open bag
    this.open$.subscribe((o) => { if (o) this.snack.dismiss(); });
    addEventListener('storage', (e) => { if (e.key === KEY) this.lines$.next(this.load()); });
  }
  add(p: Perfume, qty = 1) {
    const ls = this.lines$.value, has = ls.some((l) => l.slug === p.slug);
    this.lines$.next(has ? ls.map((l) => (l.slug === p.slug ? { ...l, qty: Math.min(MAX_QTY, l.qty + qty) } : l)) : [...ls, { slug: p.slug, qty }]);
    this.snack.open(`${nameOf(p)} added to your bag`, 'View bag', { duration: 3200 }).onAction().subscribe(() => this.open$.next(true));
  }
  set(slug: string, qty: number) {
    this.lines$.next(qty < 1 ? this.lines$.value.filter((l) => l.slug !== slug) : this.lines$.value.map((l) => (l.slug === slug ? { ...l, qty: Math.min(MAX_QTY, qty) } : l)));
  }
  clear() { this.lines$.next([]); }
  private load(): CartLine[] {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
      return Array.isArray(v) ? v.filter((l) => bySlug(l?.slug) && Number.isInteger(l.qty) && l.qty > 0).map((l) => ({ slug: l.slug, qty: Math.min(MAX_QTY, l.qty) })) : [];
    } catch { return []; }
  }
}
