import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { ApiService } from '../../../services/api.service';
import { ProductDetails, cleanDetails, detailsError, detailsOf } from '../../../components/product-details-fields/product-details';
import { Category, Product, ProductTier } from '../../../models/ecommerce.models';

@Component({
  selector: 'app-admin-product-form',
  templateUrl: './admin-product-form.component.html'
})
export class AdminProductFormComponent implements OnInit {
  @Input() product!: Product;
  @Output() saved = new EventEmitter<Product>();
  @Output() closed = new EventEmitter<void>();

  form!: Pick<Product, 'name' | 'description' | 'base_price' | 'moq' | 'stock' | 'unit' | 'weight_kg' | 'images'> & ProductDetails & { category_id: number | null; tiers: ProductTier[] };
  categories: Category[] = [];
  isSaving = false;
  error = '';

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    const p = this.product;
    this.form = {
      name: p.name,
      description: p.description,
      category_id: p.category_id || null,
      base_price: Number(p.base_price),
      moq: p.moq,
      stock: p.stock,
      unit: p.unit,
      weight_kg: p.weight_kg ?? null,
      ...detailsOf(p),
      images: [...(p.images || [])],
      tiers: (p.tiers || []).map(t => ({ min_quantity: t.min_quantity, max_quantity: t.max_quantity, unit_price: Number(t.unit_price) })),
    };
    this.api.get<{ categories: Category[] }>('admin/categories').subscribe({
      next: res => this.categories = res.categories,
      error: () => this.error = 'La liste des catégories n\'a pas pu être chargée.'
    });
  }

  trackByIndex(index: number): number {
    return index;
  }

  save(): void {
    this.error = detailsError(this.form);
    if (this.error) return;
    this.isSaving = true;
    const { stock, ...rest } = this.form;
    const payload: Record<string, unknown> = { ...rest, ...cleanDetails(this.form), images: this.form.images.filter(Boolean) };
    // Le stock bouge avec les commandes : ne l'envoyer que s'il a été modifié ici
    if (stock !== this.product.stock) {
      payload['stock'] = stock;
      payload['expected_stock'] = this.product.stock;
    }

    this.api.put<{ product: Product }>(`admin/products/${this.product.id}`, payload).subscribe({
      next: res => this.saved.emit(res.product),
      error: err => {
        this.error = err.error?.message || 'La fiche produit n\'a pas pu être enregistrée.';
        this.isSaving = false;
      }
    });
  }
}
