import { ErrorHandler, NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HTTP_INTERCEPTORS, HttpClientModule } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';

// Components
import { HeaderComponent } from './components/header/header.component';
import { FooterComponent } from './components/footer/footer.component';

// Pages
import { HomeComponent } from './pages/home/home.component';
import { ProductDetailComponent } from './pages/product-detail/product-detail.component';
import { CartComponent } from './pages/cart/cart.component';
import { CheckoutComponent } from './pages/checkout/checkout.component';
import { TrackingComponent } from './pages/tracking/tracking.component';
import { AdminComponent } from './pages/admin/admin.component';
import { AdminImageFieldComponent } from './pages/admin/image-field/admin-image-field.component';
import { AdminCategoriesComponent } from './pages/admin/categories/admin-categories.component';
import { AdminSiteContentComponent } from './pages/admin/site-content/admin-site-content.component';
import { ProductDetailsFieldsComponent } from './components/product-details-fields/product-details-fields.component';
import { AdminProductFormComponent } from './pages/admin/product-form/admin-product-form.component';
import { AdminStoreFormComponent } from './pages/admin/store-form/admin-store-form.component';
import { VendorComponent } from './pages/vendor/vendor.component';
import { VendorDashboardComponent } from './pages/vendor/vendor-dashboard.component';
import { VendorProductsComponent } from './pages/vendor/vendor-products.component';
import { VendorOrdersComponent } from './pages/vendor/vendor-orders.component';
import { VendorRfqsComponent } from './pages/vendor/vendor-rfqs.component';
import { VendorStoreComponent } from './pages/vendor/vendor-store.component';
import { CourierComponent } from './pages/courier/courier.component';
import { AgencyComponent } from './pages/agency/agency.component';
import { AgencyFileComponent } from './pages/agency/agency-file.component';
import { AgencyCouriersComponent } from './pages/agency/agency-couriers.component';
import { AgencyRatesComponent } from './pages/agency/agency-rates.component';
import { AgencyRevenueComponent } from './pages/agency/agency-revenue.component';
import { AgencyDeliveriesComponent } from './pages/agency/agency-deliveries.component';
import { AdminAgenciesComponent } from './pages/admin/agencies/admin-agencies.component';
import { KycDocumentsComponent } from './components/kyc-documents/kyc-documents.component';
import { AuthComponent } from './pages/auth/auth.component';
import { OrdersComponent } from './pages/orders/orders.component';
import { AccountDeletionComponent } from './pages/account-deletion/account-deletion.component';
import { CountrySelectComponent } from './components/country-select/country-select.component';
import { PhoneInputComponent } from './components/phone-input/phone-input.component';
import { LocationPickerComponent } from './components/location-picker/location-picker.component';
import { RfqThreadComponent } from './components/rfq-thread/rfq-thread.component';
import { RfqOfferComponent } from './components/rfq-offer/rfq-offer.component';
import { IconComponent } from './components/icon/icon.component';
import { ImageFallbackDirective } from './components/icon/image-fallback.directive';
import { LabelPipe } from './components/icon/label.pipe';
import { PagerComponent } from './components/pager/pager.component';
import { AuthInterceptor } from './services/auth.interceptor';
import { AppErrorHandler } from './services/notice.service';

@NgModule({
  declarations: [
    AppComponent,
    HeaderComponent,
    FooterComponent,
    HomeComponent,
    ProductDetailComponent,
    CartComponent,
    CheckoutComponent,
    TrackingComponent,
    AdminComponent,
    AdminImageFieldComponent,
    AdminCategoriesComponent,
    AdminSiteContentComponent,
    AdminProductFormComponent,
    ProductDetailsFieldsComponent,
    AdminStoreFormComponent,
    VendorComponent,
    VendorDashboardComponent,
    VendorProductsComponent,
    VendorOrdersComponent,
    VendorRfqsComponent,
    VendorStoreComponent,
    CourierComponent,
    AgencyComponent,
    AgencyFileComponent,
    AgencyCouriersComponent,
    AgencyRatesComponent,
    AgencyRevenueComponent,
    AgencyDeliveriesComponent,
    AdminAgenciesComponent,
    KycDocumentsComponent,
    AuthComponent,
    OrdersComponent,
    AccountDeletionComponent,
    PagerComponent,
    IconComponent,
    ImageFallbackDirective,
    LabelPipe,
    CountrySelectComponent,
    PhoneInputComponent,
    LocationPickerComponent,
    RfqThreadComponent,
    RfqOfferComponent
  ],
  imports: [
    BrowserModule,
    CommonModule,
    HttpClientModule,
    FormsModule,
    AppRoutingModule
  ],
  providers: [
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
    { provide: ErrorHandler, useClass: AppErrorHandler }
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }
