// Delivery partners the host can choose from. Choosing one gives the customer and the host a ready link to its tracking page.
export interface CourierPartner { id: string; name: string; blurb: string; url: string; aliases: string[] }

export const COURIERS: CourierPartner[] = [
  { id: 'bluedart', name: 'Blue Dart Express', blurb: 'Best for urgent, time-sensitive intercity air deliveries and documents across 35,000+ locations.', url: 'https://www.bluedart.com/tracking', aliases: ['blue dart', 'bluedart'] },
  { id: 'dtdc', name: 'DTDC Express', blurb: 'Widely used for affordable domestic parcels and international shipping across 14,000+ Indian locations.', url: 'https://www.dtdc.com/track-your-shipment/', aliases: ['dtdc'] },
  { id: 'indiapost', name: 'India Post (Speed Post)', blurb: 'Unmatched reach across 155,000+ post offices: the most economical choice for rural and remote pin codes.', url: 'https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx', aliases: ['india post', 'indiapost', 'speed post', 'speedpost'] },
  { id: 'delhivery', name: 'Delhivery', blurb: 'One of India\u2019s largest e-commerce and express parcel networks covering over 18,850 pin codes.', url: 'https://www.delhivery.com/tracking', aliases: ['delhivery'] },
  { id: 'xpressbees', name: 'Xpressbees', blurb: 'E-commerce logistics provider strong in Tier-2 and Tier-3 cities across 19,000+ pin codes.', url: 'https://www.xpressbees.com/track', aliases: ['xpressbees', 'xpress bees'] },
  { id: 'shadowfax', name: 'Shadowfax', blurb: 'Hyperlocal and same-day urban delivery network.', url: 'https://tracker.shadowfax.in/', aliases: ['shadowfax', 'shadow fax'] },
  { id: 'ekart', name: 'Ekart Logistics', blurb: 'Flipkart\u2019s supply-chain arm, used for e-commerce and same-day or next-day deliveries.', url: 'https://ekartlogistics.com/', aliases: ['ekart', 'e-kart'] },
];

export const OTHER_COURIER = 'Other';

/** Finds a partner from what was saved, even if it was typed by hand ("dtdc", "Speed Post"). */
export function findCourier(name: string | undefined): CourierPartner | undefined {
  const text = String(name ?? '').trim().toLowerCase();
  if (!text) return undefined;
  return COURIERS.find(courier => courier.name.toLowerCase() === text || courier.aliases.some(alias => text.includes(alias)));
}

export interface Shipment { partner: string; trackingId: string; handedOverAt?: string }

/** The courier and tracking number of an order, from the shipment record or the older courier bill. */
export function shipmentOf(order: { shipment?: Shipment; deliveryPartner?: string; courierBill?: { courierName: string; trackingId: string } }): Shipment | undefined {
  const partner = order.shipment?.partner || order.courierBill?.courierName || order.deliveryPartner || '';
  const trackingId = order.shipment?.trackingId || order.courierBill?.trackingId || '';
  return partner || trackingId ? { partner, trackingId } : undefined;
}
