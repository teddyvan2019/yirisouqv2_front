import { Injectable } from '@angular/core';
import { ApiService } from './api.service';
import { Category } from '../models/ecommerce.models';

/** Catégories visibles, partagées par l'en-tête et l'accueil. */
@Injectable({ providedIn: 'root' })
export class CategoryService {
  categories: Category[] = [];

  constructor(private api: ApiService) {}

  load(): void {
    this.api.get<{ categories: Category[] }>('categories').subscribe({
      next: res => this.categories = res.categories || [],
      error: () => {}
    });
  }

  find(slug: string): Category | undefined {
    return this.categories.flatMap(c => [c, ...(c.children || [])]).find(c => c.slug === slug);
  }
}
