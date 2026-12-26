import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { bySlug } from './data/perfumes';
import { LiquidService } from './core/liquid.service';

/** Every page change (links, back, forward) waits for the wave to cover the screen. App drains it afterwards. */
const flood: CanActivateFn = async (route) => {
  const router = inject(Router), liquid = inject(LiquidService);
  if (!router.navigated) return true;
  await liquid.cover(bySlug(route.params['slug'])?.liquid);
  return true;
};
const known: CanActivateFn = (r) => !!bySlug(r.params['slug']) || inject(Router).parseUrl('/');

export const routes: Routes = [
  { path: '', pathMatch: 'full', title: 'EYOS Perfumes, Dubai', canActivate: [flood], loadComponent: () => import('./pages/home/home').then((m) => m.Home) },
  { path: 'perfumes', title: 'All perfumes | EYOS Perfumes', canActivate: [flood], loadComponent: () => import('./pages/catalogue/catalogue').then((m) => m.Catalogue) },
  { path: 'perfume/:slug', canActivate: [known, flood], loadComponent: () => import('./pages/product/product').then((m) => m.Product) },
  { path: 'checkout', title: 'Checkout | EYOS Perfumes', canActivate: [flood], loadComponent: () => import('./pages/checkout/checkout').then((m) => m.Checkout) },
  { path: '**', redirectTo: '' },
];
