import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { AgencyCourier, DeliveryAgency, User } from '../../../models/ecommerce.models';
import { ApiService } from '../../../services/api.service';
import { CurrencyService } from '../../../services/currency.service';

interface AgencyDetail {
  agency: DeliveryAgency;
  required_documents: Record<string, boolean>;
  couriers: AgencyCourier[];
}

@Component({
  selector: 'app-admin-agencies',
  templateUrl: './admin-agencies.component.html'
})
export class AdminAgenciesComponent implements OnInit {
  @Output() changed = new EventEmitter<void>();

  agencies?: DeliveryAgency[];
  /** Anciens comptes livreurs, inscrits sans agence. */
  unattached: User[] = [];
  chosenAgency: Record<number, number | undefined> = {};
  detail?: AgencyDetail;
  openCourier?: number;
  note = '';
  busy = false;
  error = '';
  message = '';

  constructor(private api: ApiService, public currency: CurrencyService) {}

  get approved(): DeliveryAgency[] {
    return (this.agencies || []).filter(a => a.status === 'APPROVED');
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.get<{ agencies: DeliveryAgency[] }>('admin/agencies').subscribe({
      next: res => this.agencies = res.agencies,
      error: this.fail
    });
    this.api.get<{ couriers: User[] }>('admin/couriers').subscribe({
      next: res => this.unattached = res.couriers.filter(c => !c.courier_profile),
      error: this.fail
    });
  }

  open(id: number): void {
    this.error = this.message = this.note = '';
    this.openCourier = undefined;
    this.loadDetail(id);
  }

  back(): void {
    this.detail = undefined;
    this.error = this.message = '';
    this.load();
  }

  decide(status: 'APPROVED' | 'REJECTED' | 'SUSPENDED'): void {
    this.error = this.message = '';
    if (status !== 'APPROVED' && !this.note.trim()) {
      this.error = 'Indiquez le motif : l\'agence le verra dans son espace.';
      return;
    }
    this.run(`admin/agencies/${this.detail!.agency.id}/status`, { status, review_note: this.note.trim() || null });
  }

  block(courier: { id: number; name: string }, blocked: boolean): void {
    if (blocked && !confirm(`Bloquer ${courier.name} ? Son agence ne pourra pas l'activer.`)) return;
    this.run(`admin/couriers/${courier.id}/block`, { blocked });
  }

  attach(courier: User): void {
    this.run(`admin/couriers/${courier.id}/agency`, { agency_id: this.chosenAgency[courier.id] });
  }

  private run(url: string, body: unknown): void {
    this.error = this.message = '';
    this.busy = true;
    this.api.patch<{ message: string }>(url, body).subscribe({
      next: res => {
        this.busy = false;
        this.message = res.message;
        this.note = '';
        this.load();
        if (this.detail) this.loadDetail(this.detail.agency.id);
        this.changed.emit();
      },
      error: this.fail
    });
  }

  private loadDetail(id: number): void {
    this.api.get<AgencyDetail>(`admin/agencies/${id}`).subscribe({ next: res => this.detail = res, error: this.fail });
  }

  private fail = (err: any): void => {
    this.busy = false;
    this.error = err.error?.message || 'L\'action n\'a pas pu être enregistrée.';
  };
}
