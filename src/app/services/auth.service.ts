import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { ApiService } from './api.service';
import { User } from '../models/ecommerce.models';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(private api: ApiService) {
    this.loadInitialUser();
    // Changement de compte dans un autre onglet : ne pas garder l'ancienne identité affichée
    window.addEventListener('storage', event => {
      if (event.key === 'yiri_user' || event.key === null) window.location.reload();
    });
  }

  private loadInitialUser(): void {
    const savedUser = localStorage.getItem('yiri_user');
    const token = localStorage.getItem('yiri_token');
    if (savedUser && token) {
      try {
        this.currentUserSubject.next(JSON.parse(savedUser));
        // Verify with server
        this.api.get<{ user: User }>('auth/me').subscribe({
          next: (res) => {
            // Ignorer la réponse si la session a changé entre-temps
            if (localStorage.getItem('yiri_token') === token) this.setUser(res.user, token);
          },
          error: () => {} // un 401 est traité par AuthInterceptor ; une coupure réseau ne déconnecte pas
        });
      } catch (e) {
        this.clearSession();
      }
    }
  }

  public get currentUser(): User | null {
    return this.currentUserSubject.value;
  }

  public isAuthenticated(): boolean {
    return !!this.currentUser && !!localStorage.getItem('yiri_token');
  }

  public isAdmin(): boolean {
    return this.currentUser?.role === 'ADMIN';
  }

  public isVendor(): boolean {
    return this.currentUser?.role === 'VENDOR';
  }

  public isDelivery(): boolean {
    return this.currentUser?.role === 'DELIVERY_AGENT';
  }

  public isAgency(): boolean {
    return this.currentUser?.role === 'DELIVERY_AGENCY';
  }

  public isBuyer(): boolean {
    return this.currentUser?.role === 'BUYER';
  }

  public login(credentials: { email: string; password: string }): Observable<any> {
    return this.api.post<any>('auth/login', credentials).pipe(
      tap((res) => {
        if (res.token && res.user) {
          this.setUser(res.user, res.token);
        }
      })
    );
  }

  public register(payload: any): Observable<any> {
    return this.api.post<any>('auth/register', payload).pipe(
      tap((res) => {
        if (res.token && res.user) {
          this.setUser(res.user, res.token);
        }
      })
    );
  }

  public forgotPassword(email: string): Observable<{ message: string }> {
    return this.api.post('auth/forgot-password', { email });
  }

  public resetPassword(payload: { token: string; email: string; password: string; password_confirmation: string }): Observable<{ message: string }> {
    // Le serveur ferme toutes les sessions du compte : celle de ce navigateur aussi
    return this.api.post<{ message: string }>('auth/reset-password', payload).pipe(tap(() => this.clearSession()));
  }

  /** Ferme aussi la session de ce navigateur si c'est celle du compte supprimé. */
  public deleteAccount(email: string, password: string): Observable<{ message: string }> {
    return this.api.post<{ message: string }>('auth/delete-account', { email, password }).pipe(tap(() => {
      if (this.currentUser?.email.toLowerCase() === email.toLowerCase()) this.clearSession();
    }));
  }

  public logout(): void {
    if (localStorage.getItem('yiri_token')) {
      // Révoque le jeton côté serveur ; la session locale est effacée dans tous les cas
      this.api.post('auth/logout', {}).subscribe({ error: () => {} });
    }
    this.clearSession();
  }

  public clearSession(): void {
    localStorage.removeItem('yiri_token');
    localStorage.removeItem('yiri_user');
    this.currentUserSubject.next(null);
  }

  public setUser(user: User, token: string): void {
    localStorage.setItem('yiri_token', token);
    localStorage.setItem('yiri_user', JSON.stringify(user));
    this.currentUserSubject.next(user);
  }
}
