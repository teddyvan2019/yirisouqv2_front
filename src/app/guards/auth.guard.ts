import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router, RouterStateSnapshot } from '@angular/router';
import { NoticeService } from '../services/notice.service';
import { AuthService } from '../services/auth.service';

/**
 * Réserve une page aux utilisateurs connectés et, si `data.role` est défini, à ce rôle.
 * Confort de navigation uniquement : les données restent protégées par l'API.
 */
export const authGuard: CanActivateFn = (route: ActivatedRouteSnapshot, state: RouterStateSnapshot) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/auth'], { queryParams: { returnUrl: state.url } });
  }

  const role = route.data['role'];
  if (!role || auth.currentUser?.role === role) return true;

  inject(NoticeService).show('Cette page est réservée à un autre type de compte.');
  return router.createUrlTree(['/']);
};
