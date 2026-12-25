import { cleanDetails, detailsError } from '../../components/product-details-fields/product-details';
import { convertToParamMap } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { AuthComponent } from '../auth/auth.component';
import { VendorComponent } from './vendor.component';
import { niceMax } from './vendor-dashboard.component';
import { buildTiers } from './vendor-products.component';

describe('Espace boutique', () => {
  it('déduit les bornes des paliers, même saisis dans le désordre', () => {
    expect(buildTiers([{ min_quantity: 50, unit_price: 8 }, { min_quantity: 10, unit_price: 9 }])).toEqual([
      { min_quantity: 10, max_quantity: 49, unit_price: 9 },
      { min_quantity: 50, max_quantity: null, unit_price: 8 }
    ]);
  });

  it('choisit un maximum d\'axe lisible', () => {
    expect([0, 1, 390, 501, 234000].map(niceMax)).toEqual([1, 1, 500, 1000, 250000]);
  });

  it('change d\'onglet quand un lien du pied de page change l\'adresse', () => {
    const queryParamMap = new BehaviorSubject(convertToParamMap({ tab: 'products' }));
    const router = { navigate: jasmine.createSpy() };
    const vendor = new VendorComponent({ get: () => of({}) } as any, {} as any, { queryParamMap } as any, router as any);
    vendor.ngOnInit();
    expect(vendor.activeTab).toBe('products');
    queryParamMap.next(convertToParamMap({ tab: 'orders' }));
    expect(vendor.activeTab).toBe('orders');

    // Modification en cours que l'utilisateur ne veut pas perdre : l'onglet et l'adresse restent
    (vendor as any).productsView = { canLeave: () => false };
    queryParamMap.next(convertToParamMap({ tab: 'store' }));
    expect(vendor.activeTab).toBe('orders');
    expect(router.navigate.calls.mostRecent().args[1].queryParams).toEqual({ tab: 'orders' });
  });

  it('ouvre l\'inscription vendeur depuis « Ouvrir une boutique »', () => {
    const route = { snapshot: { routeConfig: { path: 'auth' } }, queryParamMap: of(convertToParamMap({ role: 'VENDOR' })) };
    const auth = new AuthComponent({} as any, {} as any, route as any);
    auth.ngOnInit();
    expect([auth.mode, auth.regRole]).toEqual(['register', 'VENDOR']);
  });
});

describe('caractéristiques du produit', () => {
  const details = { length_cm: null, width_cm: null, height_cm: null, specs: [] };

  it('ignore les lignes vides et refuse les saisies incomplètes', () => {
    expect(cleanDetails({ ...details, specs: [{ name: ' Couleur ', value: 'Bleu' }, { name: '', value: ' ' }] }).specs).toEqual([{ name: 'Couleur', value: 'Bleu' }]);
    expect(detailsError(details)).toBe('');
    expect(detailsError({ ...details, length_cm: 30 })).toContain('largeur');
    expect(detailsError({ ...details, length_cm: 30, width_cm: 20, height_cm: 5 })).toBe('');
    for (const length_cm of [0, 0.05, 200000]) {
      expect(detailsError({ ...details, length_cm, width_cm: 20, height_cm: 5 })).toContain('entre 0,1 et 100 000');
    }
    expect(detailsError({ ...details, specs: [{ name: 'Couleur', value: '' }] })).toContain('Complétez');
    expect(detailsError({ ...details, specs: [{ name: 'Couleur', value: 'Bleu' }, { name: 'couleur', value: 'Vert' }] })).toContain('même nom');
  });
});
