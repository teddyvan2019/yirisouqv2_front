import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { ApiService } from '../../../services/api.service';
import { CategoryService } from '../../../services/category.service';
import { Category } from '../../../models/ecommerce.models';

@Component({
  selector: 'app-admin-categories',
  templateUrl: './admin-categories.component.html'
})
export class AdminCategoriesComponent implements OnInit {
  /** Une catégorie a changé : la liste des produits affiche peut-être un ancien nom. */
  @Output() changed = new EventEmitter<void>();

  /** Catégories principales, chacune suivie de ses sous-catégories. */
  rows: Category[] = [];
  isLoading = true;
  isBusy = false;
  message = '';
  failed = false;

  editing?: Partial<Category>;
  formError = '';

  deleting?: Category;
  moveTo: number | null = null;
  deleteError = '';

  constructor(private api: ApiService, private categories: CategoryService) {}

  ngOnInit(): void {
    this.load();
  }

  get roots(): Category[] {
    return this.rows.filter(c => !c.parent_id);
  }

  load(): void {
    this.api.get<{ categories: Category[] }>('admin/categories').subscribe({
      next: res => {
        this.setRows(res.categories);
        this.isLoading = false;
      },
      error: err => {
        this.isLoading = false;
        this.report(err.error?.message || 'Les catégories n\'ont pas pu être chargées.', true);
      }
    });
  }

  private setRows(all: Category[]): void {
    this.rows = all.filter(c => !c.parent_id).flatMap(root => [root, ...all.filter(c => c.parent_id === root.id)]);
  }

  private report(message: string, failed = false): void {
    this.message = message;
    this.failed = failed;
  }

  private afterChange(message: string): void {
    this.report(message);
    this.load();
    this.categories.load();
    this.changed.emit();
  }

  private siblings(category: Category): Category[] {
    return this.rows.filter(c => (c.parent_id || null) === (category.parent_id || null));
  }

  canMove(category: Category, step: 1 | -1): boolean {
    const siblings = this.siblings(category);
    return !!siblings[siblings.indexOf(category) + step];
  }

  move(category: Category, step: 1 | -1): void {
    const siblings = this.siblings(category);
    const neighbour = siblings[siblings.indexOf(category) + step];
    if (!neighbour) return;

    const ids = this.rows.map(c => c.id === category.id ? neighbour.id : c.id === neighbour.id ? category.id : c.id);
    this.isBusy = true;
    this.api.put<{ categories: Category[] }>('admin/categories/order', { ids }).subscribe({
      next: res => {
        this.setRows(res.categories);
        this.categories.load();
        this.isBusy = false;
      },
      error: err => {
        this.isBusy = false;
        this.report(err.error?.message || 'L\'ordre n\'a pas pu être enregistré.', true);
        this.load();
      }
    });
  }

  toggleActive(category: Category): void {
    this.isBusy = true;
    this.api.put(`admin/categories/${category.id}`, { is_active: !category.is_active }).subscribe({
      next: () => {
        this.isBusy = false;
        this.afterChange(category.is_active ? `« ${category.name} » est masquée du site.` : `« ${category.name} » est visible sur le site.`);
      },
      error: err => {
        this.isBusy = false;
        this.report(err.error?.message || 'La catégorie n\'a pas pu être modifiée.', true);
      }
    });
  }

  openForm(category?: Category): void {
    this.formError = '';
    this.editing = category ? { ...category, parent_id: category.parent_id || null } : { name: '', description: '', image: '', parent_id: null, is_active: true };
  }

  save(): void {
    if (!this.editing) return;
    if (!this.editing.name?.trim()) {
      this.formError = 'Saisissez le nom de la catégorie.';
      return;
    }
    const { id, name, description, image, parent_id, is_active } = this.editing;
    const payload = { name, description, image, parent_id, is_active };
    this.isBusy = true;
    this.formError = '';

    (id ? this.api.put(`admin/categories/${id}`, payload) : this.api.post('admin/categories', payload)).subscribe({
      next: () => {
        this.isBusy = false;
        this.editing = undefined;
        this.afterChange(id ? 'Catégorie mise à jour.' : 'Catégorie créée.');
      },
      error: err => {
        this.isBusy = false;
        this.formError = err.error?.message || 'La catégorie n\'a pas pu être enregistrée.';
      }
    });
  }

  openDelete(category: Category): void {
    this.deleting = category;
    this.moveTo = null;
    this.deleteError = '';
  }

  confirmDelete(): void {
    if (!this.deleting) return;
    this.isBusy = true;
    this.deleteError = '';
    const query = this.moveTo ? `?move_products_to=${this.moveTo}` : '';

    this.api.delete<{ message: string }>(`admin/categories/${this.deleting.id}${query}`).subscribe({
      next: res => {
        this.isBusy = false;
        this.deleting = undefined;
        this.afterChange(res.message);
      },
      error: err => {
        this.isBusy = false;
        this.deleteError = err.error?.message || 'La catégorie n\'a pas pu être supprimée.';
      }
    });
  }
}
