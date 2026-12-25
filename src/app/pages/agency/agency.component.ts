import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AgencyFile } from '../../models/ecommerce.models';
import { ApiService } from '../../services/api.service';
import { NoticeService } from '../../services/notice.service';

export type AgencyTab = 'deliveries' | 'couriers' | 'rates' | 'revenue' | 'file';

@Component({
  selector: 'app-agency',
  templateUrl: './agency.component.html'
})
export class AgencyComponent implements OnInit {
  readonly tabs: { id: AgencyTab; label: string }[] = [
    { id: 'deliveries', label: 'Courses' },
    { id: 'couriers', label: 'Livreurs' },
    { id: 'rates', label: 'Tarifs' },
    { id: 'revenue', label: 'Chiffre d\'affaires' },
    { id: 'file', label: 'Dossier de l\'agence' }
  ];
  activeTab: AgencyTab = 'deliveries';
  file?: AgencyFile;
  loadFailed = false;

  constructor(private api: ApiService, private notice: NoticeService, private route: ActivatedRoute, private router: Router) {}

  /** Agréée un jour : garde l'accès à ses courses, même suspendue. */
  get opened(): boolean {
    return !!this.file && ['APPROVED', 'SUSPENDED'].includes(this.file.agency.status);
  }

  ngOnInit(): void {
    this.activeTab = this.tabs.find(t => t.id === this.route.snapshot.queryParamMap.get('tab'))?.id || 'deliveries';
    this.load();
  }

  load(): void {
    this.loadFailed = false;
    this.api.get<AgencyFile>('agency').subscribe({
      next: file => this.file = file,
      error: err => {
        this.loadFailed = true;
        this.notice.showHttpError(err);
      }
    });
  }

  open(tab: AgencyTab): void {
    this.activeTab = tab;
    this.router.navigate([], { queryParams: { tab }, replaceUrl: true });
  }
}
