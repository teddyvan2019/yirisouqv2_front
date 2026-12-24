import { Component, OnInit } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../services/api.service';
import { CurrencyService } from '../../services/currency.service';
import { NoticeService } from '../../services/notice.service';
import { Order, Paginated, Rfq } from '../../models/ecommerce.models';
import { ORDER_STATUS } from '../vendor/order-status';

@Component({
  selector: 'app-orders',
  templateUrl: './orders.component.html'
})
export class OrdersComponent implements OnInit {
  readonly statusCss = ORDER_STATUS;
  orders: Order[] = [];
  page = 1;
  lastPage = 1;
  isLoading = true;
  errorMessage = '';

  rfqs: Rfq[] = [];
  rfqPage = 1;
  rfqLastPage = 1;
  rfqReplies: Record<number, string | undefined> = {};
  rfqBusy = false;

  // Ouverture d'un litige
  disputedOrder?: Order;
  disputeReason = 'NON_CONFORMING';
  disputeStatement = '';
  disputeError = '';
  isSubmitting = false;

  constructor(private api: ApiService, public currencyService: CurrencyService, private notice: NoticeService) {}

  ngOnInit(): void {
    this.loadOrders();
    this.loadRfqs();
  }

  loadRfqs(page = 1): void {
    this.api.get<Paginated<Rfq>>('rfqs', { page }).subscribe(res => {
      this.rfqs = res.data;
      this.rfqPage = res.current_page;
      this.rfqLastPage = res.last_page;
    });
  }

  rfqStatus(rfq: Rfq): { label: string; css: string } {
    if (rfq.order) return { label: 'Commandé', css: 'bg-emerald-100 text-emerald-900' };
    if (rfq.closed_at) return { label: 'Clôturé', css: 'bg-slate-200 text-slate-800' };
    return {
      PENDING: { label: 'En attente de la boutique', css: 'bg-amber-100 text-amber-900' },
      NEGOTIATING: { label: 'En négociation', css: 'bg-blue-100 text-blue-900' },
      ACCEPTED: { label: 'Accepté par la boutique', css: 'bg-emerald-100 text-emerald-900' },
      REJECTED: { label: 'Refusé par la boutique', css: 'bg-red-100 text-red-900' }
    }[rfq.status];
  }

  replyRfq(rfq: Rfq): void {
    this.updateRfq(rfq, this.api.post<{ rfq: Rfq }>(`rfqs/${rfq.id}/messages`, { message: this.rfqReplies[rfq.id] }));
  }

  closeRfq(rfq: Rfq): void {
    if (!confirm('Clôturer cette demande de devis ? Plus aucun message ne pourra être envoyé.' +
      (rfq.can_order ? ' Vous pourrez encore commander au prix proposé.' : ''))) return;
    this.updateRfq(rfq, this.api.patch<{ rfq: Rfq }>(`rfqs/${rfq.id}/close`, {}));
  }

  private updateRfq(rfq: Rfq, request: Observable<{ rfq: Rfq }>): void {
    this.rfqBusy = true;
    request.subscribe({
      next: ({ rfq: updated }) => {
        this.rfqBusy = false;
        this.rfqReplies[rfq.id] = '';
        Object.assign(rfq, {
          status: updated.status, closed_at: updated.closed_at, messages: updated.messages, can_order: updated.can_order
        });
      },
      error: err => {
        this.rfqBusy = false;
        this.notice.showHttpError(err);
      }
    });
  }

  loadOrders(page = 1): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.api.get<Paginated<Order>>('orders', { page }).subscribe({
      next: res => {
        this.orders = res.data;
        this.page = res.current_page;
        this.lastPage = res.last_page;
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'Impossible de charger vos commandes.';
        this.isLoading = false;
      }
    });
  }

  canDispute(order: Order): boolean {
    return order.escrow_status === 'HELD_IN_ESCROW' && (!order.dispute || order.dispute.status === 'REJECTED') && !['PENDING', 'CANCELLED'].includes(order.status);
  }

  openDispute(order: Order): void {
    this.disputedOrder = order;
    this.disputeStatement = '';
    this.disputeError = '';
  }

  submitDispute(): void {
    if (!this.disputedOrder) return;
    this.isSubmitting = true;
    this.disputeError = '';
    this.api.post(`orders/${this.disputedOrder.id}/disputes`, {
      reason: this.disputeReason,
      buyer_statement: this.disputeStatement
    }).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.disputedOrder = undefined;
        this.loadOrders(this.page);
      },
      error: err => {
        this.isSubmitting = false;
        this.disputeError = err.error?.message || 'Le litige n\'a pas pu être ouvert.';
      }
    });
  }
}
