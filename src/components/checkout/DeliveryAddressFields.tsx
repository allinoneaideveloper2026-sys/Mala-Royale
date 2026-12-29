import React, { useEffect } from 'react';
import { useTr } from '../../lang/ui';
import { CustomerAddress } from '../../domain/types';
import { PinIcon, TruckIcon } from '../storefront/Icons';

export default function DeliveryAddressFields({
  address,
  setAddress,
  isCheckingPincode,
  onCheckPincode,
}: {
  address: CustomerAddress;
  setAddress: React.Dispatch<React.SetStateAction<CustomerAddress>>;
  isCheckingPincode: boolean;
  onCheckPincode: () => void;
}) {
  const tr = useTr();
  const fields: Array<{ key: keyof CustomerAddress; label: string; required?: boolean; numeric?: boolean }> = [
    { key: 'fullName', label: tr('Customer name'), required: true },
    { key: 'phone', label: tr('WhatsApp / phone number'), required: true, numeric: true },
    { key: 'houseNameOrNumber', label: tr('House name / number') },
    { key: 'street1', label: tr('Address line 1 (primary address details)'), required: true },
    { key: 'street2', label: tr('Address line 2 (apartment, suite or other details) [optional]') },
    { key: 'landmark1', label: tr('Landmark 1'), required: true },
    { key: 'landmark2', label: tr('Landmark 2') },
    { key: 'city', label: tr('City'), required: true },
    { key: 'taluk', label: tr('Taluk [optional]') },
    { key: 'district', label: tr('District'), required: true },
    { key: 'state', label: tr('State'), required: true },
    { key: 'country', label: tr('Country'), required: true },
    { key: 'pincode', label: tr('Pincode'), required: true, numeric: true },
  ];

  // As soon as a 6-digit pincode is typed, look it up and fill State, District and Country. The customer can still change them.
  useEffect(() => {
    if (/^\d{6}$/.test(address.pincode) && !address.pincodeCheck && !isCheckingPincode) onCheckPincode();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address.pincode, address.pincodeCheck]);

  const lookupFailed = address.pincodeCheck && ['UNAVAILABLE', 'NOT_FOUND'].includes(address.pincodeCheck.status);

  return (
    <>
      <p style={{ margin: 0, color: '#666', fontSize: '0.85rem' }}>{tr('Address details are collected only to deliver this order. The host will use your WhatsApp number to confirm your order and share delivery updates.')}</p>
      <p className="mr-note"><span className="mr-glyph"><PinIcon /></span> {tr('Enter your pincode to auto-fill city, district and state.')}</p>
      <p className="mr-note mr-note-warn"><span className="mr-glyph"><TruckIcon /></span> {tr('Before you pay, check that India Post, DTDC or Blue Dart delivers to your address. Orders to addresses we cannot deliver to may be rejected.')}</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.6rem' }}>
        {fields.map(field => (
          <label key={field.key} style={{ display: 'grid', gap: '0.2rem', fontSize: '0.85rem' }}>
            {field.label}{field.required ? ' *' : ''}
            <input
              value={String(address[field.key] || '')}
              onChange={event => setAddress(previous => ({
                ...previous,
                [field.key]: event.target.value,
                ...(field.key === 'pincode' ? { pincodeCheck: undefined } : {}),
              }))}
              required={field.required}
              inputMode={field.numeric ? 'numeric' : 'text'}
              maxLength={field.key === 'pincode' ? 6 : undefined}
              pattern={field.key === 'pincode' ? '[0-9]{6}' : undefined}
            />
          </label>
        ))}
      </div>
      {lookupFailed && !address.state && <p role="status" style={{ margin: 0, color: '#8a4b08', fontSize: '0.85rem' }}>{tr('We could not fill the State and Country from this pincode. Please type them yourself.')}</p>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
        <button type="button" disabled={isCheckingPincode || address.pincode.length !== 6} onClick={onCheckPincode} style={{ padding: '0.55rem 0.8rem' }}>
          {isCheckingPincode ? tr('Checking pincode...') : tr('Check pincode online')}
        </button>
        {address.pincodeCheck && (
          <span role="status" style={{ color: address.pincodeCheck.status === 'NOT_FOUND' || address.pincodeCheck.status === 'NOT_SERVICEABLE' ? '#b00020' : '#555', fontSize: '0.85rem' }}>
            {address.pincodeCheck.provider}: {address.pincodeCheck.message}
          </span>
        )}
      </div>
    </>
  );
}
