import { Pipe, PipeTransform } from '@angular/core';

const LABELS = {
  role: { ADMIN: 'Administrateur', VENDOR: 'Boutique', DELIVERY_AGENT: 'Livreur', DELIVERY_AGENCY: 'Agence de livraison', BUYER: 'Acheteur' },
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
  agency: {
    DRAFT: 'dossier à compléter', PENDING: 'dossier à l\'examen', APPROVED: 'agréée', REJECTED: 'dossier refusé', SUSPENDED: 'suspendue', CLOSED: 'fermée'
  },
  courier: { PENDING: 'à vérifier', ACTIVE: 'actif', SUSPENDED: 'suspendu', BLOCKED: 'bloqué par YiriSouq' },
  vehicle: { WALK: 'À pied', BIKE: 'Vélo', MOTO: 'Moto', CAR: 'Voiture', VAN: 'Camionnette' },
  idType: { NATIONAL_ID: 'Carte nationale d\'identité', PASSPORT: 'Passeport', RESIDENCE_PERMIT: 'Titre de séjour', DRIVING_LICENSE: 'Permis de conduire' },
  document: {
    REGISTRATION: 'Registre du commerce (RCCM)', MANAGER_ID: 'Pièce d\'identité du responsable', INSURANCE: 'Attestation d\'assurance', TAX: 'Attestation fiscale',
    ID_FRONT: 'Pièce d\'identité, recto', ID_BACK: 'Pièce d\'identité, verso', SELFIE: 'Photo du visage du livreur', DRIVING_LICENSE: 'Permis de conduire'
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
