import { Component, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { NoticeService } from '../../services/notice.service';
import { Store } from '../../models/ecommerce.models';
import { VendorProductsComponent } from './vendor-products.component';

export type VendorTab = 'dashboard' | 'products' | 'orders' | 'rfqs' | 'store';

@Component({
  selector: 'app-vendor',
  templateUrl: './vendor.component.html',
  styleUrls: ['./vendor.component.css']
})
export class VendorComponent implements OnInit {
  @ViewChild(VendorProductsComponent) private productsView?: VendorProductsComponent;

  readonly tabs: { id: VendorTab; label: string }[] = [
    { id: 'dashboard', label: 'Tableau de bord' },
    { id: 'products', label: 'Produits' },
    { id: 'orders', label: 'Commandes' },
    { id: 'rfqs', label: 'Devis' },
    { id: 'store', label: 'Ma boutique' }
  ];
  activeTab: VendorTab = 'dashboard';
  filter = '';
  store?: Store;
  loadFailed = false;

  constructor(
    private api: ApiService,
    private notice: NoticeService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Suit aussi les liens du pied de page quand l'espace boutique est déjà ouvert
    this.route.queryParamMap.subscribe(params => {
      const tab = this.tabs.find(t => t.id === params.get('tab'))?.id || 'dashboard';
      if (tab !== this.activeTab) this.open(tab);
    });
    this.loadStore();
  }

  loadStore(): void {
    this.loadFailed = false;
    this.api.get<{ store: Store }>('vendor/store').subscribe({
      next: res => this.store = res.store,
      error: err => {
        this.loadFailed = true;
        this.notice.showHttpError(err);
      }
    });
  }

  open(tab: VendorTab, filter = ''): void {
    if (this.productsView && !this.productsView.canLeave()) {
      this.router.navigate([], { queryParams: { tab: this.activeTab }, replaceUrl: true });
      return;
    }
    this.filter = filter;
    this.activeTab = tab;
    // L'onglet reste le même après un rechargement de la page
    this.router.navigate([], { queryParams: { tab }, replaceUrl: true });
  }
}
