import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { AuthService } from '../services/auth.service';
import { User } from '../models/ecommerce.models';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  const run = (url: string, role?: string) => {
    const route = { data: role ? { role } : {} } as unknown as ActivatedRouteSnapshot;
    const result = TestBed.runInInjectionContext(() => authGuard(route, { url } as RouterStateSnapshot));
    return result instanceof UrlTree ? TestBed.inject(Router).serializeUrl(result) : result;
  };
  const signIn = (role: User['role']) =>
    TestBed.inject(AuthService).setUser({ id: 1, name: 'T', email: 't@test.com', role }, 'token');

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [RouterTestingModule, HttpClientTestingModule] });
  });
  afterEach(() => localStorage.clear());

  it('envoie un visiteur vers la connexion en gardant la page demandée', () => {
    expect(run('/admin', 'ADMIN')).toBe('/auth?returnUrl=%2Fadmin');
  });

  it('refuse un autre rôle', () => {
    signIn('BUYER');
    expect(run('/admin', 'ADMIN')).toBe('/');
    expect(run('/checkout')).toBe(true);
  });

  it('accepte le bon rôle', () => {
    signIn('ADMIN');
    expect(run('/admin', 'ADMIN')).toBe(true);
  });
});
