import { IconComponent } from '../icon/icon.component';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { directionsUrl } from './location';
import { LocationPickerComponent } from './location-picker.component';

describe('Point de livraison', () => {
  let fixture: ComponentFixture<LocationPickerComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ declarations: [LocationPickerComponent, IconComponent] });
    fixture = TestBed.createComponent(LocationPickerComponent);
    fixture.detectChanges();
  });

  it('explique quoi faire si la position est refusée', () => {
    spyOn(navigator.geolocation, 'getCurrentPosition').and.callFake((_ok: any, fail: any) => fail({ code: 1, PERMISSION_DENIED: 1 }));
    fixture.componentInstance.locate();
    expect(fixture.componentInstance.error).toContain('refusé');
    expect(fixture.componentInstance.isLocating).toBeFalse();
  });

  it('transmet la position arrondie, puis la retire', () => {
    const emitted: any[] = [];
    const picker = fixture.componentInstance;
    picker.pointChange.subscribe(p => emitted.push(p));
    spyOn(picker as any, 'openMap');
    spyOn(navigator.geolocation, 'getCurrentPosition').and.callFake((ok: any) =>
      ok({ coords: { latitude: 12.37123456, longitude: -1.51976543, accuracy: 20 } }));
    picker.locate();
    picker.clear();
    expect(emitted).toEqual([{ lat: 12.371235, lng: -1.519765 }, null]);
  });

  it('ne propose un itinéraire que si un point existe', () => {
    expect(directionsUrl({ shipping_latitude: null, shipping_longitude: null })).toBe('');
    expect(directionsUrl({ shipping_latitude: 0, shipping_longitude: -1.5 })).toContain('destination=0,-1.5');
  });
});
