import { Component, Input } from '@angular/core';
import { Rfq } from '../../models/ecommerce.models';

/** Échange entre l'acheteur et la boutique, de la demande initiale au dernier message. */
@Component({
  selector: 'app-rfq-thread',
  template: `
    <ol class="space-y-2" aria-label="Échange">
      <li *ngFor="let m of entries" class="p-3 rounded-lg border max-w-[90%]"
        [ngClass]="m.sender === viewer ? 'ml-auto bg-slate-50 border-slate-200' : 'bg-emerald-50 border-emerald-200'">
        <div class="text-[11px] text-slate-600 mb-1">
          <strong>{{ m.sender === viewer ? 'Vous' : otherName }}</strong>, {{ m.created_at | date:'dd/MM/yyyy HH:mm' }}
        </div>
        <p class="whitespace-pre-line break-words text-slate-900">{{ m.body }}</p>
      </li>
    </ol>
  `
})
export class RfqThreadComponent {
  @Input() rfq!: Rfq;
  @Input() viewer: 'BUYER' | 'VENDOR' = 'BUYER';

  get entries() {
    return [{ sender: 'BUYER', body: this.rfq.message, created_at: this.rfq.created_at }, ...(this.rfq.messages || [])];
  }

  get otherName(): string {
    return this.viewer === 'BUYER' ? this.rfq.store?.name || 'La boutique' : this.rfq.user?.name || 'L\'acheteur';
  }
}
