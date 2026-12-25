import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { AgencyCourier } from '../../models/ecommerce.models';
import { ApiService } from '../../services/api.service';

type CourierForm = Pick<AgencyCourier, 'name' | 'email' | 'phone' | 'id_type' | 'id_number' | 'id_expires_at' | 'birth_date' | 'address' | 'vehicle_type' | 'vehicle_plate'>;
interface CourierResponse { message: string; courier: AgencyCourier; }

/** Inscription, vérification d'identité et activation des livreurs par leur agence. */
@Component({
  selector: 'app-agency-couriers',
  templateUrl: './agency-couriers.component.html'
})
export class AgencyCouriersComponent implements OnInit {
  @Input() approved = false;
  @Output() changed = new EventEmitter<void>();

  readonly idTypes = ['NATIONAL_ID', 'PASSPORT', 'RESIDENCE_PERMIT', 'DRIVING_LICENSE'];
  readonly vehicles = ['WALK', 'BIKE', 'MOTO', 'CAR', 'VAN'];

  couriers?: AgencyCourier[];
  /** Dossier ouvert ; `null` pour un nouveau livreur. */
  selected?: AgencyCourier | null;
  form = this.blank();
  certified = false;
  busy = false;
  error = '';
  message = '';

  constructor(private api: ApiService) {}

  get editable(): boolean {
    return this.selected === null || this.selected?.status === 'PENDING' || this.selected?.status === 'SUSPENDED';
  }

  get motorised(): boolean {
    return ['MOTO', 'CAR', 'VAN'].includes(this.form.vehicle_type || '');
  }

  /** Pièce expirée, ou qui expire dans moins de 30 jours. */
  idNotice(courier: AgencyCourier): string {
    const days = courier.id_days_left;
    if (days == null || days >= 30) return '';
    if (days < 0) return 'Pièce d\'identité expirée : ce livreur ne peut plus prendre de course.';
    return days === 0 ? 'La pièce d\'identité expire aujourd\'hui.' : `La pièce d'identité expire dans ${days} jour${days > 1 ? 's' : ''}.`;
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.error = '';
    this.api.get<{ couriers: AgencyCourier[] }>('agency/couriers').subscribe({
      next: res => this.couriers = res.couriers,
      error: err => this.error = err.error?.message || 'Les livreurs n\'ont pas pu être chargés.'
    });
  }

  edit(courier: AgencyCourier | null): void {
    this.error = this.message = '';
    this.show(courier);
  }

  back(): void {
    this.selected = undefined;
    this.error = this.message = '';
    this.load();
  }

  save(activate = false): void {
    this.error = this.message = '';
    if (!this.form.name.trim() || !this.form.phone || !this.form.email.trim()) {
      this.error = 'Indiquez le nom, l\'e-mail et le téléphone du livreur.';
      return;
    }
    // Un champ vidé doit arriver vide, pas sous forme de texte
    const body = Object.fromEntries(Object.entries(this.form).map(([key, value]) => [key, value || null]));
    const certified = this.certified; // done() remet la case à zéro
    this.busy = true;
    const request = this.selected
      ? this.api.put<CourierResponse>(`agency/couriers/${this.selected.id}`, body)
      : this.api.post<CourierResponse>('agency/couriers', body);
    request.subscribe({
      next: res => {
        this.done(res);
        if (activate) this.act('activate', { certified });
      },
      error: this.fail
    });
  }

  suspend(): void {
    if (confirm(`Suspendre ${this.selected!.name} ? Ce livreur sera déconnecté tout de suite.`)) this.act('suspend');
  }

  act(action: 'activate' | 'suspend' | 'invite', body = {}): void {
    this.error = this.message = '';
    this.busy = true;
    this.api.post<CourierResponse>(`agency/couriers/${this.selected!.id}/${action}`, body).subscribe({ next: res => this.done(res), error: this.fail });
  }

  /** Les pièces ont changé : relire le dossier sans perdre la saisie en cours. */
  refreshDocuments(): void {
    this.api.get<{ couriers: AgencyCourier[] }>('agency/couriers').subscribe({
      next: res => this.selected = res.couriers.find(c => c.id === this.selected?.id) || this.selected
    });
  }

  private done(res: CourierResponse): void {
    this.busy = false;
    this.message = res.message;
    this.show(res.courier);
    this.changed.emit();
  }

  private fail = (err: any): void => {
    this.busy = false;
    this.error = err.error?.message || 'L\'action n\'a pas pu être enregistrée.';
  };

  private show(courier: AgencyCourier | null): void {
    this.selected = courier;
    this.certified = false;
    this.form = this.blank();
    if (!courier) return;
    for (const key of Object.keys(this.form) as (keyof CourierForm)[]) this.form[key] = courier[key] || '';
  }

  private blank(): CourierForm {
    return { name: '', email: '', phone: '', id_type: '', id_number: '', id_expires_at: '', birth_date: '', address: '', vehicle_type: '', vehicle_plate: '' };
  }
}
