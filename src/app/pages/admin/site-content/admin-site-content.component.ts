import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../../services/api.service';
import { SiteContentService } from '../../../services/site-content.service';
import { SiteContentGroup } from '../../../models/ecommerce.models';

@Component({
  selector: 'app-admin-site-content',
  templateUrl: './admin-site-content.component.html'
})
export class AdminSiteContentComponent implements OnInit {
  groups: SiteContentGroup[] = [];
  private saved: Record<string, string> = {};
  isSaving = false;
  message = '';
  failed = false;

  constructor(private api: ApiService, private content: SiteContentService) {}

  ngOnInit(): void {
    this.api.get<{ groups: SiteContentGroup[] }>('admin/site-content').subscribe({
      next: res => this.setGroups(res.groups),
      error: err => {
        this.failed = true;
        this.message = err.error?.message || 'Les contenus n\'ont pas pu être chargés.';
      }
    });
  }

  private setGroups(groups: SiteContentGroup[]): void {
    this.groups = groups;
    this.saved = Object.fromEntries(groups.flatMap(g => g.fields).map(f => [f.key, f.value]));
  }

  // Sans cela, enregistrer refermerait les sections ouvertes
  trackByTitle(_: number, group: { title: string }): string {
    return group.title;
  }

  trackByKey(_: number, field: { key: string }): string {
    return field.key;
  }

  get changes(): Record<string, string> {
    return Object.fromEntries(
      this.groups.flatMap(g => g.fields).filter(f => f.value !== this.saved[f.key]).map(f => [f.key, f.value])
    );
  }

  get changesCount(): number {
    return Object.keys(this.changes).length;
  }

  cancel(): void {
    this.groups.forEach(g => g.fields.forEach(f => f.value = this.saved[f.key]));
    this.message = '';
  }

  save(): void {
    this.isSaving = true;
    this.message = '';
    this.api.put<{ message: string; groups: SiteContentGroup[] }>('admin/site-content', { content: this.changes }).subscribe({
      next: res => {
        this.setGroups(res.groups);
        this.content.load();
        this.failed = false;
        this.message = res.message;
        this.isSaving = false;
      },
      error: err => {
        this.failed = true;
        this.message = err.error?.message || 'Les contenus n\'ont pas pu être enregistrés.';
        this.isSaving = false;
      }
    });
  }
}
