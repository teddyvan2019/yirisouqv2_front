import { TestBed } from '@angular/core/testing';
import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { ApiService } from './api.service';
import { AuthInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

describe('AuthInterceptor', () => {
  let auth: AuthService;
  let http: HttpTestingController;
  let navigate: jasmine.Spy;
  let currentUrl = '/';

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, RouterTestingModule],
      providers: [{ provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true }]
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    navigate = spyOn(router, 'navigate');
    spyOnProperty(router, 'url').and.callFake(() => currentUrl);
    auth.setUser({ id: 1, name: 'T', email: 't@test.com', role: 'BUYER' }, 'jeton');
  });
  afterEach(() => localStorage.clear());

  const failWith401 = (before = () => {}) => {
    TestBed.inject(ApiService).get('orders').subscribe({ error: () => {} });
    before();
    http.expectOne(r => r.url.endsWith('/orders')).flush({}, { status: 401, statusText: 'Unauthorized' });
  };

  it('ferme la session et renvoie à la connexion depuis une page protégée', () => {
    currentUrl = '/orders';
    failWith401();
    expect(auth.isAuthenticated()).toBeFalse();
    expect(navigate).toHaveBeenCalledWith(['/auth'], { queryParams: { returnUrl: '/orders' } });
  });

  it('laisse le visiteur sur une page publique', () => {
    currentUrl = '/product/x';
    failWith401();
    expect(auth.isAuthenticated()).toBeFalse();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('ignore le refus tardif d\'un ancien jeton', () => {
    failWith401(() => auth.setUser({ id: 2, name: 'U', email: 'u@test.com', role: 'BUYER' }, 'nouveau'));
    expect(auth.isAuthenticated()).toBeTrue();
  });
});
