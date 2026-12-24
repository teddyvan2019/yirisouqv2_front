import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { ApiService } from '../../../services/api.service';
import { Store } from '../../../models/ecommerce.models';

@Component({
  selector: 'app-admin-store-form',
  templateUrl: './admin-store-form.component.html'
})
export class AdminStoreFormComponent implements OnInit {
  @Input() store!: Store;
  @Output() saved = new EventEmitter<Store>();
  @Output() closed = new EventEmitter<void>();

  form!: Pick<Store, 'name' | 'description' | 'country' | 'city' | 'address' | 'phone' | 'email' | 'logo' | 'banner'>;
  isSaving = false;
  error = '';

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    const { name, description, country, city, address, phone, email, logo, banner } = this.store;
    this.form = { name, description, country, city, address, phone, email, logo, banner };
  }

  save(): void {
    this.isSaving = true;
    this.error = '';
    this.api.put<{ store: Store }>(`admin/stores/${this.store.id}`, this.form).subscribe({
      next: res => this.saved.emit(res.store),
      error: err => {
        this.error = err.error?.message || 'La boutique n\'a pas pu être enregistrée.';
        this.isSaving = false;
      }
    });
  }
}
