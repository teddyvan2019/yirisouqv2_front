import { Product, ProductSpec } from '../../models/ecommerce.models';

/** Dimensions du colis et caractéristiques libres, communes aux fiches vendeur et administrateur. */
export interface ProductDetails {
  length_cm: number | null;
  width_cm: number | null;
  height_cm: number | null;
  specs: ProductSpec[];
}

export function detailsOf(p?: Product): ProductDetails {
  return {
    length_cm: p?.length_cm ?? null,
    width_cm: p?.width_cm ?? null,
    height_cm: p?.height_cm ?? null,
    specs: (p?.specs || []).map(s => ({ ...s }))
  };
}

/** Valeurs à envoyer : les lignes laissées vides sont ignorées. */
export function cleanDetails(d: ProductDetails): ProductDetails {
  return {
    length_cm: Number(d.length_cm) || null,
    width_cm: Number(d.width_cm) || null,
    height_cm: Number(d.height_cm) || null,
    specs: d.specs.map(s => ({ name: s.name.trim(), value: s.value.trim() })).filter(s => s.name || s.value)
  };
}

export function detailsError(details: ProductDetails): string {
  const d = cleanDetails(details);
  // Un champ vidé peut valoir null ou une chaîne vide ; 0 est une saisie, à refuser
  const sizes = [details.length_cm, details.width_cm, details.height_cm].map(v => String(v ?? '').trim()).filter(v => v !== '');
  if (sizes.length % 3 !== 0) return 'Indiquez la longueur, la largeur et la hauteur, ou laissez les trois vides.';
  if (sizes.some(v => !(Number(v) >= 0.1 && Number(v) <= 100000))) return 'Chaque dimension doit être comprise entre 0,1 et 100 000 cm.';
  if (d.specs.some(s => !s.name || !s.value)) return 'Complétez le nom et la valeur de chaque caractéristique.';
  if (new Set(d.specs.map(s => s.name.toLowerCase())).size !== d.specs.length) return 'Deux caractéristiques portent le même nom.';
  return '';
}
