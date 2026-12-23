import { Order } from '../../models/ecommerce.models';

export const ORDER_STATUS: Record<Order['status'], { label: string; css: string }> = {
  PENDING: { label: 'En attente de paiement', css: 'bg-slate-100 text-slate-700' },
  PAID: { label: 'À préparer', css: 'bg-amber-100 text-amber-900' },
  PROCESSING: { label: 'En préparation', css: 'bg-amber-100 text-amber-900' },
  READY_FOR_PICKUP: { label: 'Attend le livreur', css: 'bg-blue-100 text-blue-900' },
  ASSIGNED_TO_COURIER: { label: 'Livreur désigné', css: 'bg-blue-100 text-blue-900' },
  IN_TRANSIT: { label: 'En livraison', css: 'bg-blue-100 text-blue-900' },
  DELIVERED: { label: 'Livrée', css: 'bg-emerald-100 text-emerald-900' },
  CANCELLED: { label: 'Annulée', css: 'bg-red-100 text-red-900' }
};
