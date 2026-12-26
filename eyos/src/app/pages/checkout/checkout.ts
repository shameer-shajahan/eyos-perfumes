import { AsyncPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Clipboard } from '@angular/cdk/clipboard';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { LucideCopy, LucidePhone } from '@lucide/angular';
import { startWith } from 'rxjs';
import { CartService } from '../../core/cart.service';
import { SHOPS, bottleImg, nameOf } from '../../data/perfumes';
import { Footer } from '../../layout/footer';

@Component({
  selector: 'app-checkout',
  imports: [AsyncPipe, ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatRadioModule, MatSelectModule, LucideCopy, LucidePhone, Footer],
  templateUrl: './checkout.html',
})
export class Checkout {
  protected cart = inject(CartService); private clip = inject(Clipboard); private snack = inject(MatSnackBar);
  protected name = nameOf; protected bottle = bottleImg; protected shops = SHOPS;
  protected emirates = ['Abu Dhabi', 'Ajman', 'Dubai', 'Fujairah', 'Ras Al Khaimah', 'Sharjah', 'Umm Al Quwain'];
  protected form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    phone: ['', [Validators.required, Validators.pattern(/^\s*(\+971|00971|0)?[\s-]*5\d([\s-]*\d){7}\s*$/)]],
    method: ['delivery' as 'delivery' | 'pickup'],
    emirate: ['Dubai', Validators.required], address: ['', [Validators.required, Validators.minLength(6)]],
    shop: [SHOPS[0].name], note: ['', Validators.maxLength(300)],
  });
  protected method = toSignal(this.form.controls.method.valueChanges.pipe(startWith('delivery' as const)), { initialValue: 'delivery' as const });
  private view = toSignal(this.cart.view$, { requireSync: false });
  protected done = signal(false); private saved = signal<ReturnType<typeof this.form.getRawValue> | null>(null);
  protected shop = computed(() => SHOPS.find((s) => this.saved()?.method === 'pickup' && s.name === this.saved()?.shop) ?? SHOPS[0]);
  protected summary = computed(() => {
    const v = this.view(), f = this.saved(); if (!v || !f) return '';
    return [`EYOS order for ${f.name}, ${f.phone}`, ...v.items.map((i) => `${i.qty} x ${nameOf(i.perfume)} (${i.perfume.size}), AED ${i.qty * i.perfume.price}`), `Total: AED ${v.total}`,
      f.method === 'pickup' ? `Pick up: ${f.shop}` : `Deliver to: ${f.address}, ${f.emirate}`, ...(f.note ? [`Note: ${f.note}`] : [])].join('\n');
  });
  constructor() {
    this.form.controls.method.valueChanges.subscribe((m) => { const { address, emirate } = this.form.controls; if (m === 'pickup') { address.disable(); emirate.disable(); } else { address.enable(); emirate.enable(); } });
  }
  protected submit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); setTimeout(() => document.querySelector<HTMLElement>('app-checkout input.ng-invalid, app-checkout textarea.ng-invalid')?.focus()); return; }
    this.saved.set(this.form.getRawValue()); this.done.set(true); scrollTo(0, 0);
  }
  protected copy() { this.clip.copy(this.summary()); this.snack.open('Order copied', undefined, { duration: 1800 }); }
}
