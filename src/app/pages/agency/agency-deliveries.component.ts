import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { AgencyCourier, Delivery, Paginated } from '../../models/ecommerce.models';
import { ApiService } from '../../services/api.service';
import { CurrencyService } from '../../services/currency.service';

type View = 'available' | 'active' | 'problem' | 'delivered';

/** Courses à prendre, et courses dont l'agence répond. */
@Component({
  selector: 'app-agency-deliveries',
  templateUrl: './agency-deliveries.component.html'
})
export class AgencyDeliveriesComponent implements OnInit {
  @Input() approved = false;
  @Input() agencyId?: number;
  @Output() changed = new EventEmitter<void>();
  @Output() addCourier = new EventEmitter<void>();

  view: View = 'active';
  views: { id: View; label: string; empty: string }[] = [];
  deliveries?: Delivery[];
  couriers: AgencyCourier[] = [];
  couriersLoaded = false;
  /** Livreur choisi pour chaque course. */
  chosen: Record<number, number | undefined> = {};
  page = 1;
  lastPage = 1;
  busy?: number;
  error = '';
  message = '';

  constructor(private api: ApiService, public currency: CurrencyService) {}

  get empty(): string {
    return this.views.find(v => v.id === this.view)!.empty;
  }

  ngOnInit(): void {
    this.views = [
      ...(this.approved ? [{ id: 'available' as const, label: 'À prendre', empty: 'Aucune course à prendre pour le moment.' }] : []),
      { id: 'active', label: 'En cours', empty: 'Aucune course en cours.' },
      { id: 'problem', label: 'Problèmes', empty: 'Aucun échec de livraison ni litige ouvert.' },
      { id: 'delivered', label: 'Livrées', empty: 'Aucun colis livré pour le moment.' }
    ];
    this.api.get<{ couriers: AgencyCourier[] }>('agency/couriers').subscribe({
      next: res => {
        this.couriers = res.couriers.filter(c => c.status === 'ACTIVE' && (c.id_days_left ?? 0) >= 0);
        this.couriersLoaded = true;
      }
    });
    this.show(this.views[0].id);
  }

  show(view: View): void {
    this.view = view;
    this.message = '';
    this.deliveries = undefined;
    this.load(1);
  }

  load(page = this.page): void {
    this.error = '';
    const view = this.view;
    const request = view === 'available'
      ? this.api.get<Paginated<Delivery>>('agency/deliveries/available', { page })
      : this.api.get<Paginated<Delivery>>('agency/deliveries', { page, filter: view });
    request.subscribe({
      next: res => {
        if (view !== this.view) return; // réponse d'un onglet quitté entre-temps
        if (res.current_page > res.last_page) return this.load(res.last_page);
        this.deliveries = res.data;
        this.page = res.current_page;
        this.lastPage = res.last_page;
      },
      error: err => {
        if (view === this.view) this.error = err.error?.message || 'Les courses n\'ont pas pu être chargées.';
      }
    });
  }

  canAssign(d: Delivery): boolean {
    return this.approved && this.couriers.length > 0 && d.status !== 'DELIVERED' && d.order?.status !== 'CANCELLED';
  }

  others(d: Delivery): AgencyCourier[] {
    return this.couriers.filter(c => c.id !== d.delivery_agent_id);
  }

  assign(d: Delivery): void {
    this.error = this.message = '';
    this.busy = d.id;
    this.api.post<{ message: string }>(`agency/deliveries/${d.id}/assign`, { courier_id: this.chosen[d.id] }).subscribe({
      next: res => {
        this.busy = undefined;
        delete this.chosen[d.id];
        this.message = res.message;
        this.load();
        this.changed.emit();
      },
      error: err => {
        this.busy = undefined;
        this.load();
        this.error = err.error?.message || 'La course n\'a pas pu être confiée.';
      }
    });
  }
}
