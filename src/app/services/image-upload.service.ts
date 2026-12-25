import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class ImageUploadService {
  readonly accept = 'image/jpeg,image/png,image/webp';
  private readonly maxSide = 1600;

  constructor(private api: ApiService) {}

  /** Réduit l'image dans le navigateur (photos de téléphone, connexions lentes), puis l'envoie. */
  async upload(file: File): Promise<string> {
    if (!this.accept.split(',').includes(file.type)) {
      throw new Error(`« ${file.name} » : utilisez une image JPEG, PNG ou WebP.`);
    }

    const body = new FormData();
    body.append('image', await this.shrink(file), 'image');
    try {
      return (await firstValueFrom(this.api.upload<{ url: string }>('vendor/images', body))).url;
    } catch (err: any) {
      if (err.status === 429) throw new Error('Trop d\'images envoyées. Patientez une minute.');
      throw new Error(`« ${file.name} » : ${err.status === 422 && err.error?.message || 'l\'envoi a échoué. Réessayez.'}`);
    }
  }

  /** Pièce justificative : photo réduite comme les autres images, PDF envoyé tel quel. */
  async uploadDocument(endpoint: string, type: string, file: File): Promise<void> {
    const pdf = file.type === 'application/pdf';
    if (!pdf && !this.accept.split(',').includes(file.type)) {
      throw new Error(`« ${file.name} » : utilisez une image JPEG, PNG, WebP ou un PDF.`);
    }
    if (pdf && file.size > 5 * 1024 * 1024) throw new Error(`« ${file.name} » : 5 Mo maximum.`);

    const body = new FormData();
    body.append('type', type);
    body.append('file', pdf ? file : await this.shrink(file), pdf ? 'document.pdf' : 'image');
    try {
      await firstValueFrom(this.api.upload(endpoint, body));
    } catch (err: any) {
      if (err.status === 429) throw new Error('Trop de fichiers envoyés. Patientez une minute.');
      throw new Error(`« ${file.name} » : ${err.status === 422 && err.error?.message || 'l\'envoi a échoué. Réessayez.'}`);
    }
  }

  private async shrink(file: File): Promise<Blob> {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const scale = Math.min(1, this.maxSide / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
      const type = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/webp'; // garde la transparence
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, type, 0.9));
      if (!blob) throw new Error();
      return blob;
    } catch {
      throw new Error(`« ${file.name} » : cette image est illisible.`);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}
