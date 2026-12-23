import { Component, Input, OnInit } from '@angular/core';
import { ApiService } from '../../services/api.service';
import { CurrencyService } from '../../services/currency.service';
import { NoticeService } from '../../services/notice.service';
import { Order, Paginated } from '../../models/ecommerce.models';
import { ORDER_STATUS } from './order-status';
import { directionsUrl } from '../../components/location-picker/location';

@Component({
  selector: 'app-vendor-orders',
  templateUrl: './vendor-orders.component.html'
})
export class VendorOrdersComponent implements OnInit {
  readonly directionsUrl = directionsUrl;
  @Input() filter = '';

  readonly status = ORDER_STATUS;
  readonly filters = [
    { id: '', label: 'Toutes' },
    { id: 'to_ship', label: 'À préparer' },
    { id: 'shipping', label: 'En livraison' },
    { id: 'delivered', label: 'Livrées' },
    { id: 'cancelled', label: 'Annulées' },
    { id: 'disputed', label: 'En litige' }
  ];
  readonly escrow: Record<string, string> = {
    HELD_IN_ESCROW: 'Fonds sous séquestre',
    RELEASED_TO_VENDOR: 'Fonds débloqués en votre faveur',
    REFUNDED_TO_BUYER: 'Acheteur remboursé'
  };
  readonly reasons: Record<string, string> = {
    DAMAGED_GOODS: 'Marchandise endommagée',
    NON_CONFORMING: 'Produit non conforme',
    SHIPPING_DELAY: 'Retard de livraison',
    FRAUD_SUSPECTED: 'Fraude suspectée'
  };
  orders: Order[] = [];
  search = '';
  page = 1;
  lastPage = 1;
  total = 0;
  openedId?: number;
  isLoading = false;
  isUpdating = false;
  disputeReply = '';
  message = '';

  constructor(private api: ApiService, private notice: NoticeService, public currency: CurrencyService) {}

  ngOnInit(): void {
    this.load(1);
  }

  load(page = this.page): void {
    this.isLoading = true;
    this.api.get<Paginated<Order>>('vendor/orders', { page, q: this.search, filter: this.filter }).subscribe({
      next: res => {
        if (page > res.last_page) return this.load(res.last_page);
        this.orders = res.data;
        this.page = res.current_page;
        this.lastPage = res.last_page;
        this.total = res.total;
        this.isLoading = false;
      },
      error: err => {
        this.isLoading = false;
        this.notice.showHttpError(err);
      }
    });
  }

  setFilter(filter: string): void {
    this.filter = filter;
    this.load(1);
  }

  toggle(order: Order): void {
    this.message = '';
    this.openedId = this.openedId === order.id ? undefined : order.id;
    this.disputeReply = order.dispute?.vendor_statement || '';
  }

  hasOpenDispute(order: Order): boolean {
    return order.dispute?.status === 'OPEN' || order.dispute?.status === 'UNDER_REVIEW';
  }

  canCancel(order: Order): boolean {
    return ['PAID', 'PROCESSING', 'READY_FOR_PICKUP'].includes(order.status)
      && order.escrow_status === 'HELD_IN_ESCROW' && !this.hasOpenDispute(order);
  }

  setStatus(order: Order, status: 'PROCESSING' | 'READY_FOR_PICKUP' | 'CANCELLED'): void {
    if (status === 'CANCELLED' && !confirm(`Annuler la commande ${order.order_number} ? L'acheteur sera remboursé et le stock vous sera rendu.`)) return;
    this.send(this.api.patch(`vendor/orders/${order.id}/status`, { status }), 'La commande est à jour.');
  }

  replyDispute(order: Order): void {
    this.send(this.api.patch(`vendor/disputes/${order.dispute!.id}/reply`, { vendor_statement: this.disputeReply }), 'Votre réponse au litige est envoyée.');
  }

  private send(request: ReturnType<ApiService['patch']>, success: string): void {
    this.message = '';
    this.isUpdating = true;
    request.subscribe({
      next: () => {
        this.isUpdating = false;
        this.notice.clear();
        this.message = success;
        this.load();
      },
      error: err => {
        this.isUpdating = false;
        this.notice.showHttpError(err);
        this.load();
      }
    });
  }
}
