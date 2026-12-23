import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { ApiService } from '../../services/api.service';
import { CurrencyService } from '../../services/currency.service';
import { NoticeService } from '../../services/notice.service';
import { VendorDashboard, VendorTotals } from '../../models/ecommerce.models';
import { ORDER_STATUS } from './order-status';
import type { VendorTab } from './vendor.component';

/** Arrondit au-dessus à une valeur lisible sur un axe : 1, 2, 5, 10, 20, 50… */
export function niceMax(value: number): number {
  if (value <= 0) return 1;
  const power = Math.pow(10, Math.floor(Math.log10(value)));
  return [1, 2, 2.5, 5, 10].map(n => n * power).find(n => n >= value)!;
}

@Component({
  selector: 'app-vendor-dashboard',
  templateUrl: './vendor-dashboard.component.html'
})
export class VendorDashboardComponent implements OnInit {
  @Output() go = new EventEmitter<{ tab: VendorTab; filter: string }>();

  readonly periods = [7, 30, 90];
  readonly status = ORDER_STATUS;
  readonly todos: { key: keyof VendorDashboard['todo']; label: string; tab: VendorTab; filter: string }[] = [
    { key: 'to_ship', label: 'Commandes à préparer', tab: 'orders', filter: 'to_ship' },
    { key: 'rfqs', label: 'Devis sans réponse', tab: 'rfqs', filter: '' },
    { key: 'disputes', label: 'Litiges en cours', tab: 'orders', filter: 'disputed' },
    { key: 'out_of_stock', label: 'Produits en rupture', tab: 'products', filter: 'out_of_stock' },
    { key: 'low_stock', label: 'Stocks faibles', tab: 'products', filter: 'low_stock' },
    { key: 'flagged', label: 'Retirés par la modération', tab: 'products', filter: 'flagged' }
  ];
  readonly kpis: { key: keyof VendorTotals; label: string; money?: boolean }[] = [
    { key: 'revenue', label: 'Ventes', money: true },
    { key: 'orders', label: 'Commandes' },
    { key: 'average_order', label: 'Panier moyen', money: true },
    { key: 'units', label: 'Articles vendus' }
  ];

  days = 30;
  data?: VendorDashboard;
  hovered?: VendorDashboard['series'][number];
  isLoading = false;

  constructor(private api: ApiService, private notice: NoticeService, public currency: CurrencyService) {}

  ngOnInit(): void {
    this.load(30);
  }

  load(days: number): void {
    this.days = days;
    this.isLoading = true;
    this.api.get<VendorDashboard>('vendor/dashboard', { days }).subscribe({
      next: res => {
        if (res.days !== this.days) return; // réponse d'une période quittée entre-temps
        this.data = res;
        this.hovered = undefined;
        this.isLoading = false;
      },
      error: err => {
        this.isLoading = false;
        this.notice.showHttpError(err);
      }
    });
  }

  get pending() {
    return this.todos.filter(t => (this.data?.todo[t.key] || 0) > 0);
  }

  value(kpi: { key: keyof VendorTotals; money?: boolean }): string {
    const v = this.data!.current[kpi.key];
    return kpi.money ? this.currency.format(v) : v.toLocaleString('fr-FR');
  }

  /** Évolution en %, ou null si la période précédente est vide. */
  change(key: keyof VendorTotals): number | null {
    const before = this.data!.previous[key];
    return before > 0 ? Math.round((this.data!.current[key] - before) / before * 100) : null;
  }

  /** Haut de l'axe, dans la devise affichée. */
  get axisMax(): number {
    return niceMax(this.currency.convert(Math.max(0, ...this.data!.series.map(d => d.revenue))));
  }

  height(revenue: number): number {
    return this.currency.convert(revenue) / this.axisMax * 100;
  }

  axisLabel(value: number): string {
    return this.currency.formatIn(value, this.currency.currentCurrency);
  }
}
