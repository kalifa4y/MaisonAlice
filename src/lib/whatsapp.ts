import { Order } from '../types';

export function generateWhatsAppOrderUrl(order: Order, merchantPhone: string = '22371039647'): string {
  const paymentLabels: Record<string, string> = {
    orange_money: 'Orange Money',
    wave: 'Wave',
    moov_money: 'Moov Money'
  };

  const cleanPhone = merchantPhone.replace(/[^0-9]/g, '');

  const lines = [
    `*NOUVELLE COMMANDE — MAISON ALICE BAMAKO*`,
    `──────────────────────────────`,
    `*Commande N° :* ${order.orderNumber}`,
    `*Client(e) :* ${order.customerName}`,
    `*Téléphone :* ${order.customerPhone}`
  ];

  if (order.isGift && (order.recipientName || order.recipientPhone)) {
    lines.push(
      `*Cadeau pour :* ${order.recipientName || 'Destinataire'}${
        order.recipientPhone ? ` (${order.recipientPhone})` : ''
      }`
    );
  }

  lines.push(
    `*Coffret :* ${order.packName} (${order.packPrice.toLocaleString('fr-FR')} FCFA)`,
    `*Zone / Livraison :* ${order.deliveryZoneName}`,
    `*Adresse & Repères :* ${order.deliveryAddress}`,
    `*Frais de livraison :* ${
      order.deliveryFee === 0 ? 'Offerte (0 FCFA)' : `${order.deliveryFee.toLocaleString('fr-FR')} FCFA`
    }`,
    `*TOTAL À RÉGLER :* ${order.totalAmount.toLocaleString('fr-FR')} FCFA`,
    `*Mode de paiement :* ${paymentLabels[order.paymentMethod] || order.paymentMethod}`
  );

  if (order.notes) {
    lines.push(`*Message sur la carte :* ${order.notes}`);
  }

  lines.push(`──────────────────────────────`);
  lines.push(`*Bonjour Maison Alice, je valide ma commande et je vous joins ma confirmation de règlement.*`);

  const fullMessage = lines.join('\n');
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(fullMessage)}`;
}

export function generateOrderNumber(): string {
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  const randomNum = String(bytes[0] % 10000).padStart(4, '0');
  const year = new Date().getFullYear();
  return `#MA-${year}-${randomNum}`;
}
