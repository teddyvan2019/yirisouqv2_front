import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, forkJoin, of, skip, tap } from 'rxjs';
import { ApiService } from '../../services/api.service';
import { CartService } from '../../services/cart.service';
import { CurrencyService } from '../../services/currency.service';
import { AuthService } from '../../services/auth.service';
import { isValidPhone } from '../../components/phone-input/phone';
import { GeoPoint } from '../../components/location-picker/location';
import { CartItem, PaymentGateway, Product, Rfq, StoreDelivery } from '../../models/ecommerce.models';

@Component({
  selector: 'app-checkout',
  templateUrl: './checkout.component.html',
  styleUrls: ['./checkout.component.css']
})
export class CheckoutComponent implements OnInit {
  private destroyRef = inject(DestroyRef);

  /** Commande au prix d'un devis : remplace le panier, montants dans la devise du devis. */
  quote?: Rfq;
  private quoteItems: CartItem[] = [];
  isQuote = false;

  gateways: PaymentGateway[] = [];
  selectedGatewayCode = '';
  gatewaysLoaded = false;

  // Shipping Form
  lastName = '';
  firstName = '';
  company = '';
  shippingPhone = '';
  shippingAddress = '';
  location: GeoPoint | null = null;
  shippingCity = '';
  shippingCountry = "Côte d'Ivoire";
  notes = '';

  // Livraison : une agence par boutique
  deliveries?: StoreDelivery[];
  /** store_id => agency_id */
  chosenAgency: Record<number, number> = {};
  deliveryError = '';
  private deliveryTimer?: ReturnType<typeof setTimeout>;
  private deliveryRequest = 0;

  // Payment inputs
  customerPhone = '';
  simulatedOutcome = 'success'; // mode test uniquement

  isSubmitting = false;
  errorMessage = '';
  priceMessage = '';
  confirmedOrders: any[] = [];
  isSuccess = false;
  isTestPayment = false;

  constructor(
    public cart: CartService,
    public currencyService: CurrencyService,
    public auth: AuthService,
    private api: ApiService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    const rfqId = Number(this.route.snapshot.queryParamMap.get('devis'));
    this.isQuote = rfqId > 0;
    if (!this.isQuote && this.cart.items.length === 0) {
      this.router.navigate(['/']);
      return;
    }

    // Prepopulate user shipping info reactively
    this.auth.currentUser$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(user => {
      if (user) {
        if (!this.shippingPhone) this.shippingPhone = user.phone || '';
        if (!this.customerPhone) this.customerPhone = user.phone || '';
      }
    });

    this.isQuote ? this.loadQuote(rfqId) : this.refreshPrices();
    this.loadPaymentGateways();
    this.currencyService.currentCurrency$.pipe(skip(1), takeUntilDestroyed(this.destroyRef)).subscribe(() => this.quoteDeliveries());
    this.destroyRef.onDestroy(() => clearTimeout(this.deliveryTimer));
  }

  /** Relance le calcul après une pause dans la saisie : l'ancien prix n'est plus valable. */
  quoteDeliveries(delay = 500): void {
    clearTimeout(this.deliveryTimer);
    this.deliveryRequest++;
    this.deliveries = undefined;
    this.deliveryError = '';
    if (this.shippingCity.trim() && this.items.length) this.deliveryTimer = setTimeout(() => this.loadDeliveries(), delay);
  }

  private loadDeliveries(): void {
    const request = this.deliveryRequest;
    this.api.post<{ stores: StoreDelivery[] }>('delivery-quotes', {
      ...(this.quote ? { rfq_id: this.quote.id } : { items: this.cart.items.map(i => ({ product_id: i.product.id, quantity: i.quantity })) }),
      shipping_city: this.shippingCity.trim(), shipping_country: this.shippingCountry, currency: this.orderCurrency
    }).subscribe({
      next: ({ stores }) => {
        if (request !== this.deliveryRequest) return;
        // Garde le choix déjà fait s'il existe encore, sinon la moins chère
        for (const s of stores) {
          if (!s.offers.some(o => o.agency_id === this.chosenAgency[s.store_id])) this.chosenAgency[s.store_id] = s.offers[0]?.agency_id;
        }
        this.deliveries = stores;
      },
      error: err => {
        if (request === this.deliveryRequest) this.deliveryError = err.error?.message || 'Les prix de livraison n\'ont pas pu être chargés.';
      }
    });
  }

  get orderCurrency(): string {
    return this.isQuote ? this.quote?.quoted_currency || 'USD' : this.currencyService.currentCurrency;
  }

  /** Dans la devise de la commande. */
  get deliveryTotal(): number {
    return (this.deliveries || []).reduce((sum, s) => sum + (s.offers.find(o => o.agency_id === this.chosenAgency[s.store_id])?.fee || 0), 0);
  }

  /** Un colis dépasse le poids accepté par toutes les agences : l'API refuserait la commande. */
  get tooHeavy(): boolean {
    return !!this.deliveries?.some(s => s.max_weight_kg != null);
  }

  /** Des agences desservent le pays, mais pas la ville saisie. */
  get unservedCity(): boolean {
    return !!this.deliveries?.some(s => s.served_cities?.length);
  }

  chooseCity(city: string): void {
    this.shippingCity = city;
    this.quoteDeliveries(0);
  }

  get amountDue(): string {
    const goods = this.isQuote ? this.total : this.currencyService.convert(this.total);
    return this.currencyService.formatIn(goods + this.deliveryTotal, this.orderCurrency);
  }

  delay(days: number): string {
    return days === 0 ? 'livré le jour même' : `livré sous ${days} jour${days > 1 ? 's' : ''}`;
  }

  get items(): CartItem[] {
    return this.isQuote ? this.quoteItems : this.cart.items;
  }

  get total(): number {
    return this.isQuote ? Number(this.quote?.quoted_total || 0) : this.cart.totalAmount;
  }

  money(amount: number): string {
    return this.isQuote ? this.currencyService.formatIn(amount, this.quote?.quoted_currency || '') : this.currencyService.format(amount);
  }

  private loadQuote(id: number): void {
    this.api.get<{ rfq: Rfq }>(`rfqs/${id}`).subscribe({
      next: ({ rfq }) => {
        this.quote = rfq;
        this.quoteItems = rfq.product ? [{
          product: rfq.product, quantity: rfq.quantity, unit_price: Number(rfq.quoted_price), subtotal: Number(rfq.quoted_total)
        }] : [];
        this.quoteDeliveries(0);
        if (!rfq.can_order) this.errorMessage = 'Ce devis ne peut pas être commandé : il est déjà commandé, expiré ou sans prix proposé.';
      },
      error: () => this.errorMessage = 'Ce devis est introuvable.'
    });
  }

  /** Le panier vient du navigateur : les prix ont pu changer depuis l'ajout. */
  private refreshPrices(): void {
    const before = this.cart.totalAmount;
    const requests = this.cart.items.map(item =>
      this.api.get<{ product: Product }>(`products/${item.product.id}`).pipe(
        tap(res => this.cart.refreshProduct(res.product)),
        catchError(() => {
          this.errorMessage = `« ${item.product.name} » n'est plus disponible ou n'a pas pu être vérifié.`;
          return of(null);
        })
      )
    );
    forkJoin(requests).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.quoteDeliveries(0);
      if (Math.abs(this.cart.totalAmount - before) >= 0.01) {
        this.priceMessage = 'Des prix ont changé depuis l\'ajout au panier. Le total a été mis à jour.';
      }
    });
  }

  get isTestGateway(): boolean {
    return !!this.gateways.find(g => g.code === this.selectedGatewayCode)?.is_sandbox;
  }

  loadPaymentGateways(): void {
    this.api.get<{ gateways: PaymentGateway[] }>('payment-gateways').subscribe({
      next: res => {
        this.gateways = res.gateways || [];
        this.gatewaysLoaded = true;
        this.selectedGatewayCode = this.gateways[0]?.code || '';
      },
      error: () => {
        this.gatewaysLoaded = true;
        this.errorMessage = 'Impossible de charger les moyens de paiement. Rechargez la page.';
      }
    });
  }

  submitOrder(): void {
    const [firstName, lastName, company] = [this.firstName, this.lastName, this.company].map(v => v.trim());
    if (!lastName || !firstName || (!this.shippingAddress.trim() && !this.location)) {
      this.errorMessage = 'Veuillez renseigner votre nom, votre prénom et l\'adresse de livraison (ou un point sur la carte).';
      return;
    }
    if (!this.shippingCity.trim()) {
      this.errorMessage = 'Veuillez renseigner la ville de livraison.';
      return;
    }
    if (!isValidPhone(this.shippingPhone)) {
      this.errorMessage = 'Vérifiez le téléphone de livraison : choisissez l\'indicatif puis saisissez le numéro.';
      return;
    }

    const gateway = this.gateways.find(g => g.code === this.selectedGatewayCode);
    if (!gateway) {
      this.errorMessage = 'Aucun moyen de paiement disponible pour le moment.';
      return;
    }

    const isMobileMoney = ['orange_money', 'moov_money'].includes(gateway.code);
    if (isMobileMoney && this.customerPhone && !isValidPhone(this.customerPhone)) {
      this.errorMessage = 'Vérifiez le numéro de téléphone utilisé pour le paiement.';
      return;
    }

    if (!this.deliveries) {
      this.errorMessage = this.deliveryError || 'Attendez le calcul des frais de livraison.';
      return;
    }

    if (this.unservedCity) {
      this.errorMessage = 'Aucune agence ne livre dans cette ville. Choisissez une ville desservie.';
      return;
    }
    if (this.tooHeavy) {
      this.errorMessage = 'Un colis est trop lourd pour être livré à cette adresse.';
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = '';

    const payload: any = {
      ...(this.quote
        ? { rfq_id: this.quote.id, currency: this.quote.quoted_currency, expected_total: this.quote.quoted_total }
        : {
          items: this.cart.items.map(i => ({ product_id: i.product.id, quantity: i.quantity })),
          currency: this.currencyService.currentCurrency,
          expected_total_usd: Math.round(this.cart.totalAmount * 100) / 100
        }),
      deliveries: this.deliveries.filter(s => s.offers.length).map(s => ({ store_id: s.store_id, agency_id: this.chosenAgency[s.store_id] })),
      expected_delivery_total: Math.round(this.deliveryTotal * 100) / 100,
      shipping_name: `${firstName} ${lastName}${company ? ` (${company})` : ''}`,
      shipping_phone: this.shippingPhone,
      shipping_address: this.shippingAddress.trim() || 'Point indiqué sur la carte',
      shipping_city: this.shippingCity.trim(),
      shipping_country: this.shippingCountry,
      shipping_latitude: this.location?.lat,
      shipping_longitude: this.location?.lng,
      payment_gateway: this.selectedGatewayCode,
      payment_payload: {
        customer_phone: this.customerPhone || this.shippingPhone,
        ...(gateway.is_sandbox ? { simulate_outcome: this.simulatedOutcome } : {}),
      },
      notes: this.notes
    };

    this.api.post<{ message: string; orders: any[] }>('orders', payload).subscribe({
      next: res => {
        this.confirmedOrders = res.orders;
        if (!this.isQuote) this.cart.clearCart();
        this.isTestPayment = gateway.is_sandbox;
        this.isSuccess = true;
        this.isSubmitting = false;
      },
      error: err => {
        this.errorMessage = err.error?.message || 'Erreur lors du traitement de la commande.';
        this.isSubmitting = false;
        if (err.status === 422) this.quote ? this.loadQuote(this.quote.id) : this.refreshPrices();
      }
    });
  }
}
