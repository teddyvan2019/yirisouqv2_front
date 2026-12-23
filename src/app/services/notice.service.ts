import { ErrorHandler, Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject } from 'rxjs';

/** Message global affiché en haut de l'écran. */
@Injectable({ providedIn: 'root' })
export class NoticeService {
  private messageSubject = new BehaviorSubject<string>('');
  public message$ = this.messageSubject.asObservable();

  public show(message: string): void {
    this.messageSubject.next(message);
  }

  public clear(): void {
    this.messageSubject.next('');
  }

  public showHttpError(err: HttpErrorResponse): void {
    if (err.status === 401) return; // géré par AuthInterceptor
    if (err.status === 429) {
      this.show('Trop de requêtes. Patientez une minute puis réessayez.');
    } else if (err.status >= 400 && err.status < 500 && err.error?.message) {
      this.show(err.error.message);
    } else {
      this.show('Le serveur ne répond pas correctement. Réessayez dans un instant.');
    }
  }
}

/** Toute requête en échec sans gestion locale est signalée au lieu de passer inaperçue. */
@Injectable()
export class AppErrorHandler extends ErrorHandler {
  constructor(private notice: NoticeService) {
    super();
  }

  override handleError(error: any): void {
    if (error instanceof HttpErrorResponse) {
      this.notice.showHttpError(error);
      return;
    }
    super.handleError(error);
  }
}
