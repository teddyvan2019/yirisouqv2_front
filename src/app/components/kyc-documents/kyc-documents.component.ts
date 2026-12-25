import { Component, EventEmitter, Input, OnDestroy, Output } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { KycDocument } from '../../models/ecommerce.models';
import { ApiService } from '../../services/api.service';
import { ImageUploadService } from '../../services/image-upload.service';

/** Pièces justificatives d'une agence ou d'un livreur : consultation, et envoi si `uploadUrl` est fourni. */
@Component({
  selector: 'app-kyc-documents',
  templateUrl: './kyc-documents.component.html'
})
export class KycDocumentsComponent implements OnDestroy {
  @Input() documents: KycDocument[] = [];
  /** Pièce => obligatoire. */
  @Input() required: Record<string, boolean> = {};
  @Input() viewUrl = 'agency/documents';
  @Input() uploadUrl = '';
  /** Pièces déjà vérifiées par la plateforme : seules les facultatives restent modifiables. */
  @Input() optionalOnly = false;
  @Output() uploaded = new EventEmitter<void>();

  busy = '';
  error = '';
  preview?: { url: string; type: string };

  constructor(private api: ApiService, private images: ImageUploadService) {}

  get types(): string[] {
    return Object.keys(this.required);
  }

  find(type: string): KycDocument | undefined {
    return this.documents.find(d => d.type === type);
  }

  canUpload(type: string): boolean {
    return !!this.uploadUrl && !(this.optionalOnly && this.required[type]);
  }

  async view(doc: KycDocument): Promise<void> {
    this.error = '';
    this.busy = doc.type;
    try {
      const url = URL.createObjectURL(await firstValueFrom(this.api.blob(`${this.viewUrl}/${doc.id}`)));
      if (doc.mime === 'application/pdf') {
        const link = document.createElement('a');
        link.href = url;
        link.download = `${doc.type.toLowerCase()}.pdf`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
      } else {
        this.close();
        this.preview = { url, type: doc.type };
      }
    } catch {
      this.error = 'Cette pièce n\'a pas pu être ouverte.';
    } finally {
      this.busy = '';
    }
  }

  async upload(type: string, input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.error = '';
    this.busy = type;
    try {
      await this.images.uploadDocument(this.uploadUrl, type, file);
      this.uploaded.emit();
    } catch (e: any) {
      this.error = e.message;
    } finally {
      this.busy = '';
    }
  }

  close(): void {
    if (this.preview) URL.revokeObjectURL(this.preview.url);
    this.preview = undefined;
  }

  ngOnDestroy(): void {
    this.close();
  }
}
