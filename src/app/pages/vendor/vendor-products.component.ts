import { Component, HostListener, Input, OnInit } from '@angular/core';
import { ApiService } from '../../services/api.service';
import { CurrencyService } from '../../services/currency.service';
import { ImageUploadService } from '../../services/image-upload.service';
import { NoticeService } from '../../services/notice.service';
import { ProductDetails, cleanDetails, detailsError, detailsOf } from '../../components/product-details-fields/product-details';
import { Category, Paginated, Product, ProductTier } from '../../models/ecommerce.models';

interface ProductForm extends ProductDetails {
  id?: number;
  name: string;
  description: string;
  category_id: number | null;
  base_price: number | null;
  moq: number | null;
  stock: number | null;
  low_stock_threshold: number | null;
  unit: string;
  weight_kg: number | null;
  is_visible: boolean;
  images: string[];
  tiers: { min_quantity: number | null; unit_price: number | null }[];
}

/** Trie les paliers et déduit chaque maximum du palier suivant : ni trou, ni chevauchement. */
export function buildTiers(rows: ProductForm['tiers']): ProductTier[] {
  const sorted = rows
    .map(t => ({ min_quantity: Number(t.min_quantity), unit_price: Number(t.unit_price) }))
    .sort((a, b) => a.min_quantity - b.min_quantity);
  return sorted.map((t, i) => ({ ...t, max_quantity: sorted[i + 1] ? sorted[i + 1].min_quantity - 1 : null }));
}

@Component({
  selector: 'app-vendor-products',
  templateUrl: './vendor-products.component.html'
})
export class VendorProductsComponent implements OnInit {
  @Input() filter = '';

  readonly maxImages = 10;
  readonly filters = [
    { id: '', label: 'Tous' },
    { id: 'online', label: 'En ligne' },
    { id: 'hidden', label: 'Masqués' },
    { id: 'low_stock', label: 'Stock faible' },
    { id: 'out_of_stock', label: 'Rupture' },
    { id: 'no_weight', label: 'Poids manquant' },
    { id: 'flagged', label: 'Modération' }
  ];
  products: Product[] = [];
  categories: Category[] = [];
  search = '';
  page = 1;
  lastPage = 1;
  total = 0;
  isLoading = false;

  form?: ProductForm;
  private savedForm = '';
  private originalStock = 0;
  uploading = 0;
  isSaving = false;
  formError = '';
  message = '';

  constructor(
    private api: ApiService,
    private notice: NoticeService,
    public images: ImageUploadService,
    public currency: CurrencyService
  ) {}

  ngOnInit(): void {
    this.load(1);
    this.api.get<{ categories: Category[] }>('categories').subscribe(res => {
      this.categories = res.categories.flatMap(c => [c, ...(c.children || [])]);
    });
  }

  load(page = this.page): void {
    this.isLoading = true;
    this.api.get<Paginated<Product>>('vendor/products', { page, q: this.search, filter: this.filter }).subscribe({
      next: res => {
        if (page > res.last_page) return this.load(res.last_page);
        this.products = res.data;
        this.page = res.current_page;
        this.lastPage = res.last_page;
        this.total = res.total;
        this.isLoading = false;
      },
      error: err => {
        this.isLoading = false;
        this.notice.showHttpError(err);
      }
    });
  }

  setFilter(filter: string): void {
    this.filter = filter;
    this.load(1);
  }

  state(p: Product): { label: string; css: string } {
    if (p.moderation_status !== 'APPROVED') return { label: 'Retiré par la modération', css: 'bg-red-100 text-red-900' };
    if (p.is_visible === false) return { label: 'Masqué', css: 'bg-slate-200 text-slate-800' };
    if (p.stock === 0) return { label: 'Rupture de stock', css: 'bg-red-100 text-red-900' };
    return { label: 'En ligne', css: 'bg-emerald-100 text-emerald-900' };
  }

  // --- Fiche produit ---

  create(): void {
    this.openForm({
      name: '', description: '', category_id: null, base_price: null, moq: 1, stock: null,
      low_stock_threshold: 10, unit: 'pièces', weight_kg: null, ...detailsOf(), is_visible: true, images: [], tiers: []
    });
  }

  edit(p: Product, copy = false): void {
    this.openForm({
      id: copy ? undefined : p.id,
      name: copy ? `${p.name} (copie)`.slice(0, 200) : p.name,
      description: p.description,
      category_id: p.category_id ?? null,
      base_price: Number(p.base_price),
      moq: p.moq,
      stock: p.stock,
      low_stock_threshold: p.low_stock_threshold ?? 10,
      unit: p.unit,
      weight_kg: p.weight_kg ?? null,
      ...detailsOf(p),
      is_visible: copy ? false : p.is_visible !== false,
      images: [...(p.images || [])],
      tiers: (p.tiers || []).map(t => ({ min_quantity: t.min_quantity, unit_price: Number(t.unit_price) }))
    });
  }

  private openForm(form: ProductForm): void {
    this.form = form;
    this.savedForm = JSON.stringify(form);
    this.originalStock = form.stock ?? 0;
    this.formError = '';
    this.message = '';
    window.scrollTo({ top: 0 });
  }

  private get isDirty(): boolean {
    return !!this.form && (this.uploading > 0 || JSON.stringify(this.form) !== this.savedForm);
  }

  canLeave(): boolean {
    return !this.isDirty || confirm('Abandonner les modifications non enregistrées ?');
  }

  @HostListener('window:beforeunload', ['$event'])
  warnBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.isDirty) event.preventDefault();
  }

  closeForm(): void {
    if (this.canLeave()) this.form = undefined;
  }

  async addImages(input: HTMLInputElement, replaceIndex?: number): Promise<void> {
    const form = this.form!;
    const files = Array.from(input.files || []);
    input.value = ''; // permet de choisir à nouveau le même fichier
    const replaced = replaceIndex === undefined ? undefined : form.images[replaceIndex];
    this.formError = '';

    for (const file of files) {
      if (!replaced && form.images.length >= this.maxImages) {
        this.formError = `${this.maxImages} images maximum par produit.`;
        break;
      }
      this.uploading++;
      try {
        const url = await this.images.upload(file);
        // La liste a pu être réordonnée pendant l'envoi : retrouver l'image par son adresse
        const at = replaced ? form.images.indexOf(replaced) : -1;
        at >= 0 ? form.images.splice(at, 1, url) : form.images.push(url);
      } catch (e: any) {
        this.formError = e.message;
      } finally {
        this.uploading--;
      }
    }
  }

  moveImage(index: number, by: number): void {
    const [image] = this.form!.images.splice(index, 1);
    this.form!.images.splice(index + by, 0, image);
  }

  addTier(): void {
    const tiers = this.form!.tiers;
    const last = tiers[tiers.length - 1];
    tiers.push({ min_quantity: last ? Number(last.min_quantity) * 2 : Number(this.form!.moq) || 1, unit_price: null });
  }

  private validate(form: ProductForm): string {
    if (!form.name.trim() || !form.description.trim()) return 'Indiquez le nom et la description du produit.';
    if (!(Number(form.base_price) > 0)) return 'Indiquez un prix supérieur à 0.';
    if (!(Number(form.moq) >= 1)) return 'La quantité minimale doit être d\'au moins 1.';
    if (form.stock === null || form.stock < 0) return 'Indiquez le stock disponible (0 si vous êtes en rupture).';
    if (!(Number(form.weight_kg) > 0)) return 'Indiquez le poids d\'une unité, emballage compris : il sert à calculer la livraison.';
    if (detailsError(form)) return detailsError(form);
    if (form.images.length === 0) return 'Ajoutez au moins une image.';
    if (form.tiers.some(t => !(Number(t.min_quantity) >= 1) || !(Number(t.unit_price) > 0))) return 'Complétez la quantité et le prix de chaque palier.';
    if (new Set(form.tiers.map(t => Number(t.min_quantity))).size !== form.tiers.length) return 'Deux paliers commencent à la même quantité.';
    return '';
  }

  save(): void {
    const form = this.form!;
    this.formError = this.validate(form);
    if (this.formError || this.uploading || this.isSaving) return;

    const { id, stock, ...fields } = form;
    const payload: Record<string, unknown> = {
      ...fields,
      ...cleanDetails(form),
      low_stock_threshold: form.low_stock_threshold ?? 0,
      tiers: buildTiers(form.tiers)
    };
    // Le stock n'est envoyé que s'il a été modifié : une vente en cours ne doit pas être écrasée
    if (!id || stock !== this.originalStock) payload['stock'] = stock;
    if (id && 'stock' in payload) payload['expected_stock'] = this.originalStock;

    this.isSaving = true;
    const request = id
      ? this.api.put<{ product: Product }>(`vendor/products/${id}`, payload)
      : this.api.post<{ product: Product }>('vendor/products', payload);
    request.subscribe({
      next: res => {
        this.isSaving = false;
        this.form = undefined;
        this.message = `« ${res.product.name} » est enregistré.`;
        this.load(id ? this.page : 1);
      },
      error: err => {
        this.isSaving = false;
        this.formError = err.error?.message || 'Le produit n\'a pas pu être enregistré. Réessayez.';
        if (err.status === 409) this.refreshStock(id!);
      }
    });
  }

  private refreshStock(id: number): void {
    const stock = Number(/maintenant de (\d+)/.exec(this.formError)?.[1]);
    if (this.form?.id === id && Number.isFinite(stock)) {
      this.form.stock = this.originalStock = stock;
    }
  }

  toggleVisibility(p: Product): void {
    this.api.put<{ product: Product }>(`vendor/products/${p.id}`, { is_visible: p.is_visible === false }).subscribe({
      next: () => this.load(),
      error: err => this.notice.showHttpError(err)
    });
  }

  remove(p: Product): void {
    if (!confirm(`Supprimer « ${p.name} » ? Pour le retirer temporairement, utilisez plutôt « Masquer ».`)) return;
    this.api.delete(`vendor/products/${p.id}`).subscribe({
      next: () => this.load(),
      error: err => this.notice.showHttpError(err)
    });
  }
}
