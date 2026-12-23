import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { COUNTRIES, toListedCountry } from './countries';

@Component({
  selector: 'app-country-select',
  template: `
    <select [id]="inputId" [ngModel]="value" (ngModelChange)="value = $event; valueChange.emit($event)"
      [ngModelOptions]="{ standalone: true }" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
      <option value="" disabled>Choisir un pays</option>
      <option *ngIf="unlisted" [value]="unlisted">{{ unlisted }}</option>
      <option *ngFor="let country of countries" [value]="country">{{ country }}</option>
    </select>
  `
})
export class CountrySelectComponent implements OnInit {
  @Input() inputId = '';
  @Input() value = '';
  @Output() valueChange = new EventEmitter<string>();

  readonly countries = COUNTRIES;
  /** Ancienne saisie libre absente de la liste : gardée au choix pour ne pas la perdre. */
  unlisted = '';

  ngOnInit(): void {
    const listed = toListedCountry(this.value || '');
    if (listed && !COUNTRIES.includes(listed)) this.unlisted = listed;
    if (listed !== this.value) {
      this.value = listed;
      // Après le cycle d'affichage en cours, sinon Angular signale une valeur modifiée trop tôt
      setTimeout(() => this.valueChange.emit(listed));
    }
  }
}
