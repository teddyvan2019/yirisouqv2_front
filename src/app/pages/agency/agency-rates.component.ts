import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { AgencyRates, DeliveryAgency, DeliveryRate } from '../../models/ecommerce.models';
import { ApiService } from '../../services/api.service';
import { CurrencyService } from '../../services/currency.service';

/** Tarifs de l'agence par trajet : ce que l'acheteur paie pour la livraison. */
@Component({
  selector: 'app-agency-rates',
  templateUrl: './agency-rates.component.html'
})
export class AgencyRatesComponent implements OnInit {
  @Input() agency!: DeliveryAgency;
  @Input() activeCouriers = 0;
  @Output() changed = new EventEmitter<void>();

  data?: AgencyRates;
  /** Tarif ouvert ; sans identifiant : nouveau. */
  form?: Partial<DeliveryRate>;
  busy = false;
  error = '';
  message = '';

  constructor(private api: ApiService, public currency: CurrencyService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.error = '';
    this.api.get<AgencyRates>('agency/rates').subscribe({
      next: data => this.data = data,
      error: err => this.error = err.error?.message || 'Les tarifs n\'ont pas pu être chargés.'
    });
  }

  edit(rate?: DeliveryRate): void {
    this.error = this.message = '';
    this.form = rate ? { ...rate, weight_tiers: rate.weight_tiers?.map(t => ({ ...t })) } : {
      from_country: this.agency.country, from_city: '', to_country: this.agency.country, to_city: this.agency.city || '', value_percent: 0, delay_days: 1
    };
  }

  /** Passe d'un prix unique à des tranches de poids, et inversement. */
  setByWeight(byWeight: boolean): void {
    this.form!.weight_tiers = byWeight ? [{ up_to_kg: 5, price: this.form!.price ?? null! }, { up_to_kg: null, price: null! }] : undefined;
  }

  addTier(): void {
    const tiers = this.form!.weight_tiers!;
    const open = tiers.findIndex(t => t.up_to_kg === null);
    tiers.splice(open < 0 ? tiers.length : open, 0, { up_to_kg: null, price: null! });
  }

  /** Poids maximal accepté, ou null sans limite. */
  maxWeight(rate: DeliveryRate): number | null {
    return rate.weight_tiers?.length ? rate.weight_tiers[rate.weight_tiers.length - 1].up_to_kg : null;
  }

  place(city: string | null | undefined, country: string | undefined): string {
    return city ? `${city}, ${country}` : `${country} (tout le pays)`;
  }

  delay(days: number): string {
    return days === 0 ? 'Le jour même' : `${days} jour${days > 1 ? 's' : ''}`;
  }

  save(): void {
    const f = this.form!;
    const body = {
      ...f, from_city: f.from_city?.trim() || null, to_city: f.to_city?.trim() || null, price: f.price ?? 0, weight_tiers: f.weight_tiers?.length ? f.weight_tiers : null, value_percent: f.value_percent ?? 0
    };
    this.send(f.id ? this.api.put<AgencyRates>(`agency/rates/${f.id}`, body) : this.api.post<AgencyRates>('agency/rates', body), 'Tarif enregistré.');
  }

  remove(rate: DeliveryRate): void {
    if (!confirm(`Supprimer le tarif ${this.place(rate.from_city, rate.from_country)} vers ${this.place(rate.to_city, rate.to_country)} ?`)) return;
    this.send(this.api.delete<AgencyRates>(`agency/rates/${rate.id}`), 'Tarif supprimé.');
  }

  setCurrency(currency: string): void {
    this.send(this.api.put<AgencyRates>('agency/currency', { currency }), 'Devise enregistrée.');
  }

  private send(request: ReturnType<ApiService['put']>, message: string): void {
    this.busy = true;
    this.error = this.message = '';
    request.subscribe({
      next: data => {
        this.data = data as AgencyRates;
        this.form = undefined;
        this.busy = false;
        this.message = message;
        this.changed.emit();
      },
      error: err => {
        this.busy = false;
        this.error = err.error?.message || 'La modification n\'a pas pu être enregistrée.';
      }
    });
  }
}
