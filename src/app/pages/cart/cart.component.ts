import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { CartService } from '../../services/cart.service';
import { CurrencyService } from '../../services/currency.service';

@Component({
  selector: 'app-cart',
  templateUrl: './cart.component.html',
  styleUrls: ['./cart.component.css']
})
export class CartComponent {
  constructor(
    public cart: CartService,
    public currencyService: CurrencyService,
    private router: Router
  ) {}

  updateQty(productId: number, newQty: number): void {
    if (newQty < 1) return;
    this.cart.updateQuantity(productId, newQty);
  }

  removeItem(productId: number): void {
    this.cart.removeItem(productId);
  }

  clear(): void {
    this.cart.clearCart();
  }

  proceedToCheckout(): void {
    // La garde de route demande la connexion puis ramène ici
    this.router.navigate(['/checkout']);
  }
}
