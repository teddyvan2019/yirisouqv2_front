import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ApiService } from '../../../services/api.service';

/** Champ image : adresse web, ou fichier envoyé depuis l'ordinateur. */
@Component({
  selector: 'app-admin-image-field',
  template: `
    <div class="flex items-center gap-3">
      <img *ngIf="value" [src]="value" alt="Aperçu" class="w-14 h-14 rounded-lg object-cover border border-slate-200 bg-slate-50 flex-shrink-0" />
      <div class="flex-1 min-w-0 space-y-1.5">
        <input type="url" [ngModel]="value" (ngModelChange)="valueChange.emit($event)" [attr.aria-label]="label"
          placeholder="https://... ou choisissez un fichier"
          class="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono text-[11px]" />
        <div class="flex items-center gap-3">
          <label class="font-bold text-alibaba-orange hover:underline cursor-pointer focus-within:underline">
            {{ isUploading ? 'Envoi en cours...' : 'Choisir un fichier' }}
            <input type="file" accept="image/jpeg,image/png,image/webp" (change)="upload($event)" [disabled]="isUploading" class="sr-only" />
          </label>
          <button *ngIf="value" type="button" (click)="valueChange.emit('')" class="font-bold text-slate-500 hover:text-red-700">Retirer</button>
        </div>
        <p *ngIf="error" role="alert" class="text-red-700 font-bold">{{ error }}</p>
      </div>
    </div>
  `
})
export class AdminImageFieldComponent {
  @Input() value?: string | null = '';
  @Input() label = 'Image';
  @Output() valueChange = new EventEmitter<string>();
  isUploading = false;
  error = '';

  constructor(private api: ApiService) {}

  upload(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    this.error = '';
    this.isUploading = true;
    const body = new FormData();
    body.append('image', file);
    this.api.upload<{ url: string }>('admin/images', body).subscribe({
      next: res => {
        this.valueChange.emit(res.url);
        this.isUploading = false;
      },
      error: err => {
        this.error = err.error?.message || 'L\'image n\'a pas pu être envoyée.';
        this.isUploading = false;
      }
    });
  }
}
