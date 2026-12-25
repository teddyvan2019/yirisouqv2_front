import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { AgencyFile, DeliveryAgency } from '../../models/ecommerce.models';
import { ApiService } from '../../services/api.service';

type AgencyForm = Pick<DeliveryAgency, 'name' | 'manager_name' | 'business_number' | 'country' | 'city' | 'address' | 'phone' | 'email'>;

@Component({
  selector: 'app-agency-file',
  templateUrl: './agency-file.component.html'
})
export class AgencyFileComponent implements OnInit {
  @Input() file!: AgencyFile;
  @Output() changed = new EventEmitter<AgencyFile>();
  @Output() reload = new EventEmitter<void>();

  form!: AgencyForm;
  accepted = false;
  isSaving = false;
  error = '';
  message = '';

  constructor(private api: ApiService) {}

  /** Dossier pas encore transmis, ou refusé. */
  get editable(): boolean {
    return this.file.agency.status === 'DRAFT' || this.file.agency.status === 'REJECTED';
  }

  ngOnInit(): void {
    const { name, manager_name, business_number, country, city, address, phone, email } = this.file.agency;
    this.form = { name, manager_name, business_number, country, city, address, phone, email };
  }

  save(send = false): void {
    this.error = this.message = '';
    if (!this.form.name?.trim()) {
      this.error = 'Indiquez le nom de l\'agence.';
      return;
    }
    this.isSaving = true;
    this.api.put<AgencyFile>('agency', this.form).subscribe({
      next: file => {
        this.changed.emit(file);
        if (send) return this.submit();
        this.isSaving = false;
        this.message = 'Dossier enregistré.';
      },
      error: this.fail
    });
  }

  private submit(): void {
    this.api.post<AgencyFile>('agency/submit', { accept_responsibility: this.accepted }).subscribe({
      next: file => {
        this.isSaving = false;
        this.changed.emit(file);
      },
      error: this.fail
    });
  }

  private fail = (err: any): void => {
    this.isSaving = false;
    this.error = err.error?.message || 'Le dossier n\'a pas pu être enregistré.';
  };
}
