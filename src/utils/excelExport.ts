import * as XLSX from 'xlsx';
import { Courier, Order, Product } from '../types/lign';

export function exportLignOperationsExcel(
  orders: Order[],
  products: Product[],
  couriers: Courier[]
): string {
  const wb = XLSX.utils.book_new();

  // Feuille 1 : Commandes
  const ordersRows = orders.map((o) => ({
    'ID Commande': o.id,
    Date: o.createdAt,
    Client: o.customerName,
    WhatsApp: o.whatsapp,
    Email: o.customerEmail || '—',
    Zone: o.zone,
    Commune: o.commune,
    Vague: o.wave === 'VAGUE_11H00' ? '11h00 GMT' : '15h30 GMT',
    'Mode Paiement': o.paymentProvider,
    'Payeur Délégué': o.paidByThirdParty ? `Oui (${o.payerName || 'Proche'})` : 'Non',
    'Essai 30/70': o.isTryOn3070 ? 'Oui' : 'Non',
    'Total TTC (FCFA)': o.totalFcfa,
    'Encaissé (FCFA)': o.amountPaidFcfa,
    'Solde Dû (FCFA)': o.amountDueFcfa,
    Statut: o.status,
    Livreur: o.courierName,
    'Double Validation PIN+QR': o.qrVerifiedAt
      ? `Oui (${o.qrVerifiedAt})`
      : o.smsOfflineFallbackUsed
        ? 'Fallback SMS GSM'
        : 'En attente',
    'Note Client -> Livreur': o.clientRating ? `${o.clientRating.score}/5` : '—',
    'Note Livreur -> Client': o.courierRating ? `${o.courierRating.score}/5` : '—',
  }));
  const wsOrders = XLSX.utils.json_to_sheet(ordersRows);
  XLSX.utils.book_append_sheet(wb, wsOrders, 'Commandes');

  // Feuille 2 : Encaissements Mobile Money
  const paymentsRows = orders.map((o) => ({
    'Réf. Transaction': o.providerTxId,
    Commande: o.id,
    Opérateur: o.paymentProvider,
    'Montant Encaissé (FCFA)': o.amountPaidFcfa,
    'Avoir Déduit (FCFA)': o.creditAppliedFcfa,
    'Reste à Encaisser (FCFA)': o.amountDueFcfa,
    Statut: o.amountDueFcfa === 0 ? 'SOLDÉ (0 FCFA DÛ)' : 'ACOMPTE 30 %',
    Date: o.createdAt,
  }));
  const wsPayments = XLSX.utils.json_to_sheet(paymentsRows);
  XLSX.utils.book_append_sheet(wb, wsPayments, 'Encaissements Mobile Money');

  // Feuille 3 : Stocks & Ruptures
  const stockRows: Record<string, string | number>[] = [];
  for (const p of products) {
    const total = Object.values(p.stockBySize).reduce((a, b) => a + b, 0);
    stockRows.push({
      SKU: p.sku,
      Article: p.name,
      Catégorie: p.category,
      'Prix Net TTC (FCFA)': p.priceFcfa,
      'Stock Total': total,
      'Détail par Taille': p.sizes.map((s) => `${s}:${p.stockBySize[s] ?? 0}`).join(' | '),
      'Comportement Rupture':
        p.outOfStockBehavior === 'HIDE_FROM_STORE'
          ? 'Masquer de la vitrine'
          : 'Afficher en Rupture',
      'Essai 30/70': p.eligibleTryOn3070 ? 'Actif' : 'Non',
    });
  }
  const wsStocks = XLSX.utils.json_to_sheet(stockRows);
  XLSX.utils.book_append_sheet(wb, wsStocks, 'Stocks & Ruptures');

  // Feuille 4 : Performance Flotte
  const fleetRows = couriers.map((c) => ({
    Matricule: c.code,
    Livreur: c.fullName,
    Téléphone: c.phone,
    Véhicule: c.vehicle,
    Zone: c.zone,
    Vague: c.wave === 'VAGUE_11H00' ? '11h00 GMT' : '15h30 GMT',
    Approbation: c.approvalStatus || 'APPROVED',
    'Statut Terrain': c.status,
    'Remises OTP': c.deliveriesCompleted,
    'Note Moyenne (/5)': c.ratingAvg !== undefined ? Number(c.ratingAvg.toFixed(2)) : 5,
    'Nb Évaluations': c.ratingCount ?? 0,
    'Alertes SMS Hors-Ligne': c.offlineSmsUsageCount ?? 0,
    'Gains Jour (FCFA)': c.dailyEarningsFcfa ?? 0,
  }));
  const wsFleet = XLSX.utils.json_to_sheet(fleetRows);
  XLSX.utils.book_append_sheet(wb, wsFleet, 'Performance Flotte');

  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `LIGN_Abidjan_Operations_${dateStamp}.xlsx`;
  XLSX.writeFile(wb, filename);
  return filename;
}
