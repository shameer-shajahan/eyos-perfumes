import { Component, input } from '@angular/core';

/** The logo's four letters. */
export const EYOS_PATHS = [
  'M8 0H92V20H26Q21 20 21 25V32H86V49H21V57Q21 62 26 62H92V82H14Q0 82 0 68V14Q0 0 8 0Z',
  'M100 0H126L150 28L174 0H200L161 46V82H139V46Z',
  'M222 0H290Q304 0 304 14V68Q304 82 290 82H222Q208 82 208 68V14Q208 0 222 0ZM235 20Q230 20 230 25V57Q230 62 235 62H277Q282 62 282 57V25Q282 20 277 20Z',
  'M328 0H400V20H338Q334 20 334 25V27Q334 32 339 32H392Q406 32 406 46V68Q406 82 392 82H314V62H380Q385 62 385 57V54Q385 49 380 49H327Q313 49 313 35V14Q313 0 328 0Z',
];

/** The EYOS logo, as paths. */
@Component({
  selector: 'app-wordmark',
  host: { class: 'block' },
  template: `<svg viewBox="0 0 406 82" role="img" aria-label="EYOS" class="block w-full overflow-visible" fill="currentColor">
    @for (d of paths; track $index) { <path [attr.d]="d" fill-rule="evenodd" /> }</svg>
    @if (sub()) { <span class="mt-[.55em] block text-center text-[.62em] font-semibold tracking-[.32em] pl-[.32em]" aria-hidden="true">PERFUMES</span> }`,
})
export class Wordmark { sub = input(false); protected paths = EYOS_PATHS; }
