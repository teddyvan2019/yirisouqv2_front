export interface GeoPoint {
  lat: number;
  lng: number;
}

/** Lien d'itinéraire : ouvre l'application de cartes du téléphone ou le site. */
export function directionsUrl(order?: { shipping_latitude?: number | null; shipping_longitude?: number | null }): string {
  if (order?.shipping_latitude == null || order.shipping_longitude == null) return '';
  return `https://www.google.com/maps/dir/?api=1&destination=${order.shipping_latitude},${order.shipping_longitude}`;
}
