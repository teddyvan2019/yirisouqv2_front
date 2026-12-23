import { Injectable, Injector } from '@angular/core';
import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from './auth.service';
import { NoticeService } from './notice.service';

/** Session expirée ou compte désactivé : on nettoie la session et on renvoie vers la connexion. */
@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  // AuthService utilise HttpClient dès son constructeur : l'injecter ici créerait un cycle
  constructor(private injector: Injector) {}

  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    return next.handle(req).pipe(
      catchError((err: HttpErrorResponse) => {
        if (err.status === 401) {
          const auth = this.injector.get(AuthService);
          const token = localStorage.getItem('yiri_token');
          // Ignorer le refus tardif d'un ancien jeton si une nouvelle session est ouverte
          if (auth.isAuthenticated() && req.headers.get('Authorization') === `Bearer ${token}`) {
            const router = this.injector.get(Router);
            auth.clearSession();
            this.injector.get(NoticeService).show('Votre session a expiré ou votre compte est suspendu. Reconnectez-vous.');
            // Une page publique reste consultable
            if (/^\/(admin|vendor|courier|checkout|orders)(?=[/?#]|$)/.test(router.url)) {
              router.navigate(['/auth'], { queryParams: { returnUrl: router.url } });
            }
          }
        }
        return throwError(() => err);
      })
    );
  }
}
