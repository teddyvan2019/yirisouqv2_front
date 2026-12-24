import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { ApiService } from '../../services/api.service';
import { ImageUploadService } from '../../services/image-upload.service';
import { Store } from '../../models/ecommerce.models';

type StoreForm = Pick<Store, 'name' | 'description' | 'country' | 'city' | 'address' | 'phone' | 'email' | 'business_number' | 'logo' | 'banner'>;

@Component({
  selector: 'app-vendor-store',
  templateUrl: './vendor-store.component.html'
})
export class VendorStoreComponent implements OnInit {
  @Input() store!: Store;
  @Output() saved = new EventEmitter<Store>();

  form!: StoreForm;
  uploading?: 'logo' | 'banner';
  isSaving = false;
  error = '';
  message = '';

  constructor(private api: ApiService, public images: ImageUploadService) {}

  ngOnInit(): void {
    const { name, description, country, city, address, phone, email, business_number, logo, banner } = this.store;
    this.form = { name, description, country, city, address, phone, email, business_number, logo, banner };
  }

  async setImage(field: 'logo' | 'banner', input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.error = '';
    this.uploading = field;
    try {
      this.form[field] = await this.images.upload(file);
    } catch (e: any) {
      this.error = e.message;
    } finally {
      this.uploading = undefined;
    }
  }

  save(): void {
    this.error = this.message = '';
    if (!this.form.name?.trim() || !this.form.country?.trim()) {
      this.error = 'Indiquez le nom et le pays de la boutique.';
      return;
    }
    this.isSaving = true;
    this.api.put<{ store: Store }>('vendor/store', this.form).subscribe({
      next: res => {
        this.isSaving = false;
        this.message = 'Votre boutique est à jour.';
        this.saved.emit(res.store);
      },
      error: err => {
        this.isSaving = false;
        this.error = err.error?.message || 'Les modifications n\'ont pas pu être enregistrées.';
      }
    });
  }
}
