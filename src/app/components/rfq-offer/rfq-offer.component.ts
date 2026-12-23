import { Component, Input } from '@angular/core';
import { CurrencyService } from '../../services/currency.service';
import { Rfq } from '../../models/ecommerce.models';

/** Prix proposé par la boutique ; le bouton d'action éventuel est fourni par la page. */
@Component({
  selector: 'app-rfq-offer',
  template: `
    <div *ngIf="rfq.quoted_price && rfq.quoted_currency" class="flex flex-wrap items-center justify-between gap-3 p-4 rounded-lg border border-amber-300 bg-amber-50 text-slate-900">
      <div>
        <div class="text-xs">Prix proposé : <strong>{{ currency.formatIn(rfq.quoted_price, rfq.quoted_currency) }}</strong> l'unité</div>
        <div class="text-base font-black">Total pour {{ rfq.quantity }} : {{ currency.formatIn(rfq.quoted_total || 0, rfq.quoted_currency) }}</div>
        <div class="text-[11px] text-slate-700">
          <ng-container *ngIf="rfq.order; else validity">Commande {{ rfq.order.order_number }}</ng-container>
          <ng-template #validity>{{ rfq.can_order ? 'Valable jusqu’au' : 'Expiré le' }} {{ rfq.quote_expires_at | date:'dd/MM/yyyy' }}</ng-template>
        </div>
      </div>
      <ng-content></ng-content>
    </div>
  `
})
export class RfqOfferComponent {
  @Input() rfq!: Rfq;

  constructor(public currency: CurrencyService) {}
}
