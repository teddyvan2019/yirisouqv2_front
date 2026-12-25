import { Component, OnInit } from '@angular/core';
import { ViewportScroller } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { CartService } from '../../services/cart.service';
import { CurrencyService } from '../../services/currency.service';
import { CategoryService } from '../../services/category.service';
import { SiteContentService } from '../../services/site-content.service';
import { LanguageService } from '../../services/language.service';
import { Category, Paginated, Product, Store } from '../../models/ecommerce.models';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent implements OnInit {
  products: Product[] = [];
  stores: Store[] = [];
  featuredProducts: Product[] = [];
  isLoading = true;
  loadFailed = false;
  page = 1;
  lastPage = 1;
  total = 0;
  featuredOnly = false;
  selectedCategorySlug = '';
  selectedStoreId = '';
  quoteMode = false;
  searchQuery = '';
  selectedSort = 'latest';
  minPrice?: number;
  maxPrice?: number;
  maxMoq?: number;

  constructor(
    private api: ApiService,
    private route: ActivatedRoute,
    public router: Router,
    public cart: CartService,
    public currencyService: CurrencyService,
    public langService: LanguageService,
    public categoryService: CategoryService,
    public content: SiteContentService,
    private scroller: ViewportScroller
  ) {
    this.scroller.setOffset([0, 16]);
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      this.selectedCategorySlug = params['category'] || '';
      this.searchQuery = params['q'] || '';
      this.featuredOnly = params['featured'] === 'true';
      this.selectedStoreId = params['store'] || '';
      this.quoteMode = params['devis'] === '1';
      this.loadCatalog(1, true);
    });

    this.loadStores();
  }

  get selectedCategory(): Category | undefined {
    return this.selectedCategorySlug ? this.categoryService.find(this.selectedCategorySlug) : undefined;
  }

  get catalogTitle(): string {
    if (this.selectedStoreId) {
      const store = this.stores.find(s => String(s.id) === this.selectedStoreId) || this.products[0]?.store;
      return store ? `Produits de ${store.name}` : 'Produits de la boutique';
    }
    if (this.searchQuery) return `Résultats pour « ${this.searchQuery} »`;
    if (this.featuredOnly) return 'Produits en vedette';
    return this.content.heading('catalog_title');
  }

  get isFiltered(): boolean {
    return !!(this.selectedCategorySlug || this.selectedStoreId || this.searchQuery || this.featuredOnly);
  }

  /** Le contenu chargé après coup déplace la section visée par le lien : on s'y replace. */
  private scrollToTarget(): void {
    const target = this.route.snapshot.fragment;
    if (target) setTimeout(() => this.scroller.scrollToAnchor(target));
  }

  loadStores(): void {
    this.api.get<{ data: Store[] }>('stores').subscribe({
      next: res => {
        this.stores = res.data || [];
        this.scrollToTarget();
      }
    });
  }

  loadCatalog(page = 1, scroll = false): void {
    this.isLoading = true;
    this.loadFailed = false;
    const params: any = {
      sort: this.selectedSort,
      page,
    };
    if (this.selectedCategorySlug) params.category = this.selectedCategorySlug;
    if (this.selectedStoreId) params.store_id = this.selectedStoreId;
    if (this.searchQuery) params.q = this.searchQuery;
    if (this.featuredOnly) params.featured = 1;
    if (this.minPrice) params.min_price = this.minPrice;
    if (this.maxPrice) params.max_price = this.maxPrice;
    if (this.maxMoq) params.max_moq = this.maxMoq;

    this.api.get<Paginated<Product>>('products', params).subscribe({
      next: res => {
        this.products = res.data || [];
        this.page = res.current_page;
        this.lastPage = res.last_page;
        this.total = res.total;
        this.featuredProducts = this.products.filter(p => p.is_featured);
        this.isLoading = false;
        if (scroll) this.scrollToTarget();
      },
      error: () => {
        this.loadFailed = true;
        this.isLoading = false;
      }
    });
  }

  filterByCategory(slug: string): void {
    // « Voir tous les produits » efface aussi la recherche
    const queryParams = slug ? { category: slug, store: null } : { category: null, q: null, featured: null, store: null };
    this.router.navigate(['/'], { queryParams, queryParamsHandling: 'merge', fragment: 'catalogue' });
  }

  getLowestTierPrice(product: Product): number {
    if (!product.tiers || product.tiers.length === 0) {
      return Number(product.base_price);
    }
    const lowest = Math.min(...product.tiers.map(t => Number(t.unit_price)));
    return lowest;
  }

  addToCartQuick(product: Product, event: Event): void {
    event.stopPropagation();
    this.cart.addItem(product, product.moq);
  }
}
