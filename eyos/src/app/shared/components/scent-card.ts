import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Perfume, bottleImg, nameOf } from '../../data/perfumes';

@Component({
  selector: 'app-scent-card',
  imports: [RouterLink],
  template: `<a [routerLink]="['/perfume', p().slug]" class="group block w-[270px]" draggable="false">
    <div class="grid h-[360px] place-items-center overflow-hidden rounded-xl" [style.background]="'linear-gradient(' + p().paper + ',' + p().paper2 + ')'"><img [src]="bottle(p())" [alt]="p().alt" class="h-[272px] max-w-[86%] object-contain transition-transform duration-1000 group-hover:-translate-y-2 group-hover:scale-[1.05]" draggable="false"></div>
    <div class="mt-3 flex items-baseline justify-between"><span class="font-serif text-2xl">{{ name(p()) }}</span><span class="text-sm font-bold">AED {{ p().price }}</span></div><p class="text-sm text-ink/70">{{ p().family }}</p></a>`,
})
export class ScentCard { p = input.required<Perfume>(); protected name = nameOf; protected bottle = bottleImg; }
