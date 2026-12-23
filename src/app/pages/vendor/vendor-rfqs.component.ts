import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../services/api.service';
import { CurrencyCode, CurrencyService } from '../../services/currency.service';
import { NoticeService } from '../../services/notice.service';
import { Paginated, Rfq } from '../../models/ecommerce.models';

@Component({
  selector: 'app-vendor-rfqs',
  templateUrl: './vendor-rfqs.component.html'
})
export class VendorRfqsComponent implements OnInit {
  readonly status: Record<Rfq['status'], { label: string; css: string }> = {
    PENDING: { label: 'À traiter', css: 'bg-amber-100 text-amber-900' },
    NEGOTIATING: { label: 'En négociation', css: 'bg-blue-100 text-blue-900' },
    ACCEPTED: { label: 'Accepté', css: 'bg-emerald-100 text-emerald-900' },
    REJECTED: { label: 'Refusé', css: 'bg-red-100 text-red-900' }
  };
  rfqs: Rfq[] = [];
  page = 1;
  lastPage = 1;
  isLoading = false;
  isSending = false;
  selected?: Rfq;
  replyStatus: 'ACCEPTED' | 'REJECTED' | 'NEGOTIATING' = 'ACCEPTED';
  replyText = '';
  quotePrice: number | null = null;
  quoteCurrency: CurrencyCode = 'USD';

  constructor(private api: ApiService, private notice: NoticeService, public currency: CurrencyService) {}

  ngOnInit(): void {
    this.load(1);
  }

  load(page = this.page): void {
    this.isLoading = true;
    this.api.get<Paginated<Rfq>>('vendor/rfqs', { page }).subscribe({
      next: res => {
        this.rfqs = res.data;
        this.page = res.current_page;
        this.lastPage = res.last_page;
        this.isLoading = false;
      },
      error: err => {
        this.isLoading = false;
        this.notice.showHttpError(err);
      }
    });
  }

  open(rfq: Rfq): void {
    this.selected = rfq;
    this.replyStatus = rfq.status === 'PENDING' ? 'NEGOTIATING' : rfq.status;
    this.replyText = '';
    this.quotePrice = rfq.quoted_price ? Number(rfq.quoted_price) : null;
    this.quoteCurrency = (rfq.quoted_currency as CurrencyCode) || this.currency.currentCurrency;
  }

  send(): void {
    this.isSending = true;
    this.api.patch(`vendor/rfqs/${this.selected!.id}/reply`, {
      status: this.replyStatus,
      vendor_reply: this.replyText,
      ...(this.replyStatus !== 'REJECTED' && this.quotePrice ? { quoted_price: this.quotePrice, quoted_currency: this.quoteCurrency } : {})
    }).subscribe({
      next: () => {
        this.isSending = false;
        this.selected = undefined;
        this.load();
      },
      error: err => {
        this.isSending = false;
        this.notice.showHttpError(err);
      }
    });
  }
}
