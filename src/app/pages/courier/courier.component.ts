import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { CurrencyService } from '../../services/currency.service';
import { Delivery, Paginated } from '../../models/ecommerce.models';
import { directionsUrl, storeDirectionsUrl } from '../../components/location-picker/location';

@Component({
  selector: 'app-courier',
  templateUrl: './courier.component.html',
  styleUrls: ['./courier.component.css']
})
export class CourierComponent implements OnInit {
  readonly directionsUrl = directionsUrl;
  readonly storeDirectionsUrl = storeDirectionsUrl;
  activeTab: 'available' | 'my_missions' = 'available';
  availableDeliveries: Delivery[] = [];
  myDeliveries: Delivery[] = [];
  isLoading = true;
  actionMessage = '';
  errorMessage = '';
  availablePage = 1;
  availableLastPage = 1;
  availableTotal = 0;
  myPage = 1;
  myLastPage = 1;
  myTotal = 0;

  // Delivery Completion Modal State
  selectedDeliveryForComplete?: Delivery;
  proofNote = 'Colis remis en main propre au destinataire. Signature client obtenue.';

  constructor(
    private api: ApiService,
    public auth: AuthService,
    public currencyService: CurrencyService
  ) {}

  ngOnInit(): void {
    this.loadDeliveries();
  }

  private showError = (err: any): void => {
    this.actionMessage = '';
    this.errorMessage = err.error?.message || 'L\'action n\'a pas pu être enregistrée.';
    this.loadDeliveries();
  };

  loadDeliveries(availablePage = this.availablePage, myPage = this.myPage): void {
    this.isLoading = true;

    // Load available unassigned missions
    this.api.get<Paginated<Delivery>>('courier/deliveries/available', { page: availablePage }).subscribe({
      next: res => {
        if (res.current_page > res.last_page) return this.loadDeliveries(res.last_page, this.myPage);
        this.availableDeliveries = res.data || [];
        this.availablePage = res.current_page;
        this.availableLastPage = res.last_page;
        this.availableTotal = res.total;
        this.isLoading = false;
      },
      error: err => {
        this.isLoading = false;
        this.errorMessage = err.error?.message || 'Les missions n\'ont pas pu être chargées.';
      }
    });

    // Load my claimed missions
    this.api.get<Paginated<Delivery>>('courier/deliveries/my-missions', { page: myPage }).subscribe({
      next: res => {
        this.myDeliveries = res.data || [];
        this.myPage = res.current_page;
        this.myLastPage = res.last_page;
        this.myTotal = res.total;
      }
    });
  }

  acceptMission(delivery: Delivery): void {
    this.api.post<{ message: string; delivery: Delivery }>(`courier/deliveries/${delivery.id}/accept`, {}).subscribe({
      error: this.showError,
      next: () => {
        this.errorMessage = '';
        this.actionMessage = `Mission ${delivery.tracking_code} acceptée avec succès !`;
        this.activeTab = 'my_missions';
        this.loadDeliveries();
      }
    });
  }

  startTransit(delivery: Delivery): void {
    this.api.patch<{ message: string; delivery: Delivery }>(`courier/deliveries/${delivery.id}/status`, {
      status: 'IN_TRANSIT',
      location_note: 'Colis ramassé chez le fournisseur. En cours de livraison vers le client.'
    }).subscribe({
      error: this.showError,
      next: () => {
        this.errorMessage = '';
        this.actionMessage = `Statut mis à jour : Colis en transit.`;
        this.loadDeliveries();
      }
    });
  }

  openCompleteModal(delivery: Delivery): void {
    this.selectedDeliveryForComplete = delivery;
  }

  confirmDelivered(): void {
    if (!this.selectedDeliveryForComplete) return;

    this.api.patch<{ message: string; delivery: Delivery }>(`courier/deliveries/${this.selectedDeliveryForComplete.id}/status`, {
      status: 'DELIVERED',
      proof_of_delivery_note: this.proofNote,
      location_note: 'Colis remis avec succès au destinataire.'
    }).subscribe({
      error: this.showError,
      next: () => {
        this.errorMessage = '';
        this.actionMessage = `Félicitations ! Livraison clôturée avec succès.`;
        this.selectedDeliveryForComplete = undefined;
        this.loadDeliveries();
      }
    });
  }
}
