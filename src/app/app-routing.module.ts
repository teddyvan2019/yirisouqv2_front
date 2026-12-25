import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import { ProductDetailComponent } from './pages/product-detail/product-detail.component';
import { CartComponent } from './pages/cart/cart.component';
import { CheckoutComponent } from './pages/checkout/checkout.component';
import { TrackingComponent } from './pages/tracking/tracking.component';
import { AdminComponent } from './pages/admin/admin.component';
import { VendorComponent } from './pages/vendor/vendor.component';
import { CourierComponent } from './pages/courier/courier.component';
import { AgencyComponent } from './pages/agency/agency.component';
import { AuthComponent } from './pages/auth/auth.component';
import { OrdersComponent } from './pages/orders/orders.component';
import { AccountDeletionComponent } from './pages/account-deletion/account-deletion.component';
import { authGuard } from './guards/auth.guard';

const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'product/:slug', component: ProductDetailComponent },
  { path: 'cart', component: CartComponent },
  { path: 'checkout', component: CheckoutComponent, canActivate: [authGuard] },
  { path: 'orders', component: OrdersComponent, canActivate: [authGuard] },
  { path: 'track', component: TrackingComponent },
  { path: 'track/:trackingCode', component: TrackingComponent },
  { path: 'admin', component: AdminComponent, canActivate: [authGuard], data: { role: 'ADMIN' } },
  { path: 'vendor', component: VendorComponent, canActivate: [authGuard], data: { role: 'VENDOR' } },
  { path: 'courier', component: CourierComponent, canActivate: [authGuard], data: { role: 'DELIVERY_AGENT' } },
  { path: 'agency', component: AgencyComponent, canActivate: [authGuard], data: { role: 'DELIVERY_AGENCY' } },
  { path: 'auth', component: AuthComponent },
  { path: 'auth/reset', component: AuthComponent },
  { path: 'compte/suppression', component: AccountDeletionComponent },
  { path: '**', redirectTo: '' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, {
    scrollPositionRestoration: 'top',
    // Les liens vers le catalogue amènent aux résultats, même si on reclique sur le lien déjà actif
    anchorScrolling: 'enabled',
    onSameUrlNavigation: 'reload'
  })],
  exports: [RouterModule]
})
export class AppRoutingModule { }
