import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { CurrencyService } from '../../services/currency.service';
import { Delivery } from '../../models/ecommerce.models';
import { IconName } from '../../components/icon/icons';

@Component({
  selector: 'app-tracking',
  templateUrl: './tracking.component.html',
  styleUrls: ['./tracking.component.css']
})
export class TrackingComponent implements OnInit {
  readonly steps: { status: string; label: string; icon: IconName }[] = [
    { status: 'ASSIGNED', label: 'Livreur désigné', icon: 'person' },
    { status: 'PICKED_UP', label: 'Colis récupéré', icon: 'box' },
    { status: 'IN_TRANSIT', label: 'En route', icon: 'bike' },
    { status: 'DELIVERED', label: 'Livré', icon: 'check' }
  ];
  trackingCode = '';
  searchCode = '';
  delivery?: Delivery;
  isLoading = false;
  errorMessage = '';

  constructor(
    private route: ActivatedRoute,
    private api: ApiService,
    public currencyService: CurrencyService
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const code = params.get('trackingCode');
      if (code) {
        this.trackingCode = code;
        this.searchCode = code;
        this.loadTracking(code);
      }
    });
  }

  loadTracking(code: string): void {
    if (!code) return;
    this.isLoading = true;
    this.errorMessage = '';

    this.api.get<{ tracking: Delivery }>(`deliveries/track/${encodeURIComponent(code)}`).subscribe({
      next: res => {
        this.delivery = res.tracking;
        this.isLoading = false;
      },
      error: err => {
        this.errorMessage = err.status === 404
          ? `Aucun colis trouvé avec le code de suivi '${code}'. Vérifiez le code fourni.`
          : 'Le suivi est momentanément indisponible. Réessayez dans une minute.';
        this.delivery = undefined;
        this.isLoading = false;
      }
    });
  }

  /** Les notes automatiques du serveur sont en anglais et répètent le titre. */
  note(text?: string): string {
    return /^(Order |Courier |Shipment |Package |Delivery |Mission |Merchant |Payment |Assigned )/.test(text || '') ? '' : text || '';
  }

  onSearch(): void {
    if (this.searchCode) {
      this.loadTracking(this.searchCode.trim());
    }
  }

  isMilestoneReached(status: string): boolean {
    if (!this.delivery) return false;
    const stages = ['UNASSIGNED', 'ASSIGNED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED'];
    const currentIdx = stages.indexOf(this.delivery.status);
    const targetIdx = stages.indexOf(status);
    return currentIdx >= targetIdx;
  }
}
