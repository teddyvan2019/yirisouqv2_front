import { Component, ElementRef, EventEmitter, Input, NgZone, OnDestroy, Output, ViewChild } from '@angular/core';
import type * as Leaflet from 'leaflet';
import { GeoPoint } from './location';

/** Fond OpenStreetMap : gratuit pour un trafic modéré, à remplacer par un fournisseur dédié si le site grandit. */
const TILES_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILES_CREDIT = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';

/** Vue de départ quand aucun point n'est choisi : principale ville du pays. */
const CITY_BY_COUNTRY: Record<string, [number, number]> = {
  'Burkina Faso': [12.3714, -1.5197],
  "Côte d'Ivoire": [5.36, -4.0083],
  Mali: [12.6392, -8.0029],
  Sénégal: [14.7167, -17.4677],
  Togo: [6.1319, 1.2228],
  Bénin: [6.3703, 2.3912],
  Niger: [13.5116, 2.1254],
  Guinée: [9.6412, -13.5784],
  Ghana: [5.6037, -0.187],
  France: [48.8566, 2.3522]
};
const STREET_ZOOM = 16;

@Component({
  selector: 'app-location-picker',
  templateUrl: './location-picker.component.html'
})
export class LocationPickerComponent implements OnDestroy {
  @Input() point: GeoPoint | null = null;
  @Input() country = '';
  @Output() pointChange = new EventEmitter<GeoPoint | null>();
  @ViewChild('mapBox') private mapBox?: ElementRef<HTMLElement>;

  isOpen = false;
  isLocating = false;
  error = '';
  /** Marge d'erreur de la position donnée par l'appareil, en mètres. */
  accuracy?: number;

  private leaflet?: typeof Leaflet;
  private map?: Leaflet.Map;
  private marker?: Leaflet.Marker;

  constructor(private zone: NgZone) {}

  ngOnDestroy(): void {
    this.map?.remove();
    this.map = undefined;
  }

  locate(): void {
    this.error = '';
    if (!navigator.geolocation) {
      this.error = 'Votre navigateur ne donne pas la position. Choisissez le point sur la carte.';
      return;
    }
    this.isLocating = true;
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => this.zone.run(() => {
        this.isLocating = false;
        this.choose({ lat: coords.latitude, lng: coords.longitude }, coords.accuracy);
        this.openMap();
      }),
      err => this.zone.run(() => {
        this.isLocating = false;
        this.error = err.code === err.PERMISSION_DENIED
          ? 'L\'accès à votre position est refusé. Autorisez-le dans le navigateur ou choisissez le point sur la carte.'
          : 'Votre position n\'a pas pu être trouvée. Choisissez le point sur la carte.';
      }),
      { enableHighAccuracy: true, timeout: 15000 }
    );
  }

  toggleMap(): void {
    if (!this.isOpen) {
      this.openMap();
      return;
    }
    this.isOpen = false;
    this.map?.remove();
    this.map = this.marker = undefined;
  }

  clear(): void {
    this.point = null;
    this.accuracy = undefined;
    this.marker?.remove();
    this.marker = undefined;
    this.pointChange.emit(null);
  }

  private choose(point: GeoPoint, accuracy?: number): void {
    // 6 décimales : environ 10 cm, comme en base
    this.point = { lat: +point.lat.toFixed(6), lng: +point.lng.toFixed(6) };
    this.accuracy = accuracy;
    this.error = '';
    this.pointChange.emit(this.point);
    this.showMarker();
  }

  private async openMap(): Promise<void> {
    if (this.map) return;
    this.isOpen = true;
    try {
      // Chargée seulement si l'acheteur ouvre la carte
      const module: any = await import('leaflet');
      this.leaflet = module.default || module;
    } catch {
      this.isOpen = false;
      this.error = 'La carte n\'a pas pu être chargée. Vérifiez votre connexion puis réessayez.';
      return;
    }
    if (!this.isOpen || this.map || !this.mapBox) return;

    // Hors zone Angular : les mouvements de souris sur la carte ne rafraîchissent pas toute la page
    this.zone.runOutsideAngular(() => {
      const start = CITY_BY_COUNTRY[this.country];
      this.map = this.leaflet!.map(this.mapBox!.nativeElement).setView(start || [10, 0], start ? 12 : 2);
      this.leaflet!.tileLayer(TILES_URL, { maxZoom: 19, attribution: TILES_CREDIT }).addTo(this.map);
      this.map.on('click', (event: Leaflet.LeafletMouseEvent) => this.pick(event.latlng.wrap()));
    });
    this.showMarker();
  }

  private pick(point: GeoPoint): void {
    this.zone.run(() => this.choose(point));
  }

  private showMarker(): void {
    if (!this.map || !this.point) return;
    this.zone.runOutsideAngular(() => {
      const map = this.map!;
      if (this.marker) {
        this.marker.setLatLng(this.point!);
      } else {
        const icon = this.leaflet!.divIcon({ html: '<svg width="40" height="40" viewBox="0 0 24 24"><path d="M12 1.5a7.5 7.5 0 0 0-7.5 7.5c0 5.4 7.5 13.5 7.5 13.5S19.5 14.4 19.5 9A7.5 7.5 0 0 0 12 1.5Z" fill="#C44D00" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="9" r="2.7" fill="#fff"/></svg>', className: '', iconSize: [40, 40], iconAnchor: [20, 38] });
        this.marker = this.leaflet!.marker(this.point!, { icon, draggable: true, title: 'Point de livraison' }).addTo(map);
        this.marker.on('dragend', () => this.pick(this.marker!.getLatLng().wrap()));
      }
      map.setView(this.point!, Math.max(map.getZoom(), STREET_ZOOM));
    });
  }
}
