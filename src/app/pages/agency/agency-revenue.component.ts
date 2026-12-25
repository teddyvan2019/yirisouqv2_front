import { Component, OnInit } from '@angular/core';
import { AgencyRevenue } from '../../models/ecommerce.models';
import { ApiService } from '../../services/api.service';
import { CurrencyService } from '../../services/currency.service';
import { niceMax } from '../vendor/vendor-dashboard.component';

type Totals = AgencyRevenue['current'];

/** Chiffre d'affaires de l'agence, dans sa devise. */
@Component({
  selector: 'app-agency-revenue',
  templateUrl: './agency-revenue.component.html'
})
export class AgencyRevenueComponent implements OnInit {
  readonly periods = [7, 30, 90];
  readonly kpis: { key: keyof Totals; label: string; money?: boolean }[] = [
    { key: 'revenue', label: 'Chiffre d\'affaires', money: true },
    { key: 'net', label: 'Part de l\'agence', money: true },
    { key: 'deliveries', label: 'Colis livrés' },
    { key: 'average', label: 'Prix moyen', money: true }
  ];
  days = 30;
  data?: AgencyRevenue;
  hovered?: AgencyRevenue['series'][number];
  axisMax = 1;
  loading = false;
  error = '';

  constructor(private api: ApiService, private currency: CurrencyService) {}

  ngOnInit(): void {
    this.load(30);
  }

  load(days: number): void {
    this.days = days;
    this.loading = true;
    this.error = '';
    this.api.get<AgencyRevenue>('agency/revenue', { days }).subscribe({
      next: res => {
        if (res.days !== this.days) return; // réponse d'une période quittée entre-temps
        this.data = res;
        this.axisMax = niceMax(Math.max(0, ...res.series.map(d => d.revenue)));
        this.hovered = undefined;
        this.loading = false;
      },
      error: err => {
        this.loading = false;
        this.error = err.error?.message || 'Le chiffre d\'affaires n\'a pas pu être chargé.';
      }
    });
  }

  money(amount: number): string {
    return this.currency.formatIn(amount, this.data!.currency);
  }

  /** Évolution en %, ou null si la période précédente est vide. */
  change(key: keyof Totals): number | null {
    const before = this.data!.previous[key];
    return before > 0 ? Math.round((this.data!.current[key] - before) / before * 100) : null;
  }
}
