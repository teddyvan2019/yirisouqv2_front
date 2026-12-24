import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-pager',
  template: `
    <div *ngIf="lastPage > 1" class="flex items-center justify-center gap-4 pt-4 text-xs font-bold">
      <button type="button" (click)="pageChange.emit(page - 1)" [disabled]="page <= 1"
        class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40"><app-icon name="back"></app-icon> Précédent</button>
      <span class="text-slate-500">Page {{ page }} / {{ lastPage }}</span>
      <button type="button" (click)="pageChange.emit(page + 1)" [disabled]="page >= lastPage"
        class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40">Suivant <app-icon name="next"></app-icon></button>
    </div>
  `
})
export class PagerComponent {
  @Input() page = 1;
  @Input() lastPage = 1;
  @Output() pageChange = new EventEmitter<number>();
}
