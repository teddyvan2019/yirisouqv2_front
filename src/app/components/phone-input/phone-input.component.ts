import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { COUNTRY_LIST, Country } from '../country-select/countries';
import { FREQUENT_COUNTRIES, OTHER_COUNTRIES, parsePhone } from './phone';

/** Téléphone international : indicatif choisi dans une liste, valeur au format « +226 70000000 ». */
@Component({
  selector: 'app-phone-input',
  template: `
    <div class="flex gap-2">
      <select aria-label="Indicatif du pays" [ngModel]="code" (ngModelChange)="code = $event; emit()" [ngModelOptions]="{ standalone: true }"
        class="w-28 flex-shrink-0 border border-slate-300 rounded-lg px-2 py-2 bg-white">
        <optgroup label="Fréquents">
          <option *ngFor="let c of frequent" [value]="c.code">{{ flag(c) }} +{{ c.dial }} {{ c.name }}</option>
        </optgroup>
        <optgroup label="Tous les pays">
          <option *ngFor="let c of others" [value]="c.code">{{ flag(c) }} +{{ c.dial }} {{ c.name }}</option>
        </optgroup>
      </select>
      <input [id]="inputId" type="tel" autocomplete="tel-national" maxlength="25" placeholder="Numéro sans indicatif"
        [ngModel]="number" (ngModelChange)="onNumber($event)" [ngModelOptions]="{ standalone: true }"
        class="flex-1 min-w-0 border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-900" />
    </div>
  `
})
export class PhoneInputComponent implements OnChanges {
  @Input() inputId = '';
  @Input() value: string | null | undefined = '';
  /** Nom du pays saisi ailleurs dans le formulaire : donne l'indicatif tant qu'aucun numéro n'est saisi. */
  @Input() country = '';
  @Output() valueChange = new EventEmitter<string>();

  readonly frequent = FREQUENT_COUNTRIES;
  readonly others = OTHER_COUNTRIES;
  code = FREQUENT_COUNTRIES[0].code;
  number = '';
  private emitted = '';

  ngOnChanges(changes: SimpleChanges): void {
    const value = this.value || '';
    if (value !== this.emitted) {
      this.read(value);
      this.emitted = value;
      // Ancien numéro sans indicatif : la valeur doit correspondre à ce qui est affiché
      if (value && !parsePhone(value).country) setTimeout(() => this.emit());
    }
    if (changes['country'] && !this.number) this.code = COUNTRY_LIST.find(c => c.name === this.country)?.code || this.code;
  }

  onNumber(text: string): void {
    this.read(text); // un numéro collé avec son indicatif règle aussi la liste
    this.emit();
  }

  emit(): void {
    const dial = COUNTRY_LIST.find(c => c.code === this.code)!.dial;
    this.emitted = this.number.trim() ? `+${dial} ${this.number.trim()}` : '';
    this.valueChange.emit(this.emitted);
  }

  flag(country: Country): string {
    return String.fromCodePoint(...[...country.code].map(letter => 0x1f1a5 + letter.charCodeAt(0)));
  }

  private read(text: string): void {
    const { country, number } = parsePhone(text);
    if (country) this.code = country.code;
    this.number = number;
  }
}
