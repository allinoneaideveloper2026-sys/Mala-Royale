import { describe, expect, it } from 'vitest';
import { COURIERS, findCourier, shipmentOf } from '../src/domain/couriers';

describe('delivery partners', () => {
  it('lists seven partners, each with a secure tracking link', () => {
    expect(COURIERS).toHaveLength(7);
    COURIERS.forEach(courier => expect(courier.url.startsWith('https://')).toBe(true));
  });
  it('finds a partner from names typed by hand', () => {
    expect(findCourier('dtdc')?.id).toBe('dtdc');
    expect(findCourier('Speed Post')?.id).toBe('indiapost');
    expect(findCourier('Blue Dart Express')?.id).toBe('bluedart');
    expect(findCourier('Some local courier')).toBeUndefined();
  });
  it('takes the shipment record first, then the courier bill', () => {
    expect(shipmentOf({ shipment: { partner: 'DTDC Express', trackingId: 'X1' }, courierBill: { courierName: 'Old', trackingId: 'Y' } })?.trackingId).toBe('X1');
    expect(shipmentOf({ courierBill: { courierName: 'Delhivery', trackingId: 'Z9' } })?.partner).toBe('Delhivery');
    expect(shipmentOf({})).toBeUndefined();
  });
});
