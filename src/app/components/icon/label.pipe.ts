import { Pipe, PipeTransform } from '@angular/core';

const LABELS = {
  role: { ADMIN: 'Administrateur', VENDOR: 'Boutique', DELIVERY_AGENT: 'Livreur', BUYER: 'Acheteur' },
  order: {
    PENDING: 'En attente de paiement', PAID: 'Payée', PROCESSING: 'En préparation', READY_FOR_PICKUP: 'Attend le livreur',
    ASSIGNED_TO_COURIER: 'Livreur désigné', IN_TRANSIT: 'En livraison', DELIVERED: 'Livrée', CANCELLED: 'Annulée'
  },
  delivery: {
    UNASSIGNED: 'En attente d\'un livreur', ASSIGNED: 'À récupérer', PICKED_UP: 'Colis récupéré',
    IN_TRANSIT: 'En livraison', DELIVERED: 'Livré', FAILED: 'Échec de livraison'
  },
  log: {
    ORDER_PLACED: 'Commande enregistrée', ORDER_PAID: 'Commande payée', UNASSIGNED: 'Commande enregistrée', READY_FOR_PICKUP: 'Colis prêt chez la boutique',
    ASSIGNED: 'Livreur désigné', PICKED_UP: 'Colis récupéré', IN_TRANSIT: 'En route vers le destinataire',
    DELIVERED: 'Colis remis', FAILED: 'Tentative de livraison échouée', CANCELLED: 'Commande annulée'
  },
  dispute: {
    OPEN: 'ouvert', UNDER_REVIEW: 'en cours d\'examen', RESOLVED_REFUNDED: 'acheteur remboursé',
    RESOLVED_RELEASED: 'fonds versés à la boutique', REJECTED: 'rejeté'
  }
} as const;

/** Traduit un code de l'API pour l'affichage ; un code inconnu reste visible tel quel. */
@Pipe({ name: 'label' })
export class LabelPipe implements PipeTransform {
  transform(code: string | null | undefined, kind: keyof typeof LABELS): string {
    return (LABELS[kind] as Record<string, string>)[code || ''] ?? code ?? '';
  }
}
