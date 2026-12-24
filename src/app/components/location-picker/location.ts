export interface GeoPoint {
  lat: number;
  lng: number;
}

/** Itinéraire vers l'adresse de ramassage de la boutique. */
export function storeDirectionsUrl(store?: { address?: string | null; city?: string | null; country?: string }): string {
  if (!store?.address) return '';
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent([store.address, store.city, store.country].filter(Boolean).join(', '))}`;
}

/** Lien d'itinéraire : ouvre l'application de cartes du téléphone ou le site. */
export function directionsUrl(order?: { shipping_latitude?: number | null; shipping_longitude?: number | null }): string {
  if (order?.shipping_latitude == null || order.shipping_longitude == null) return '';
  return `https://www.google.com/maps/dir/?api=1&destination=${order.shipping_latitude},${order.shipping_longitude}`;
}
