export type Language = 'en';

export interface TranslationDictionary {
  appName: string;
  tagline: string;
  roleDeveloper: string;
  roleHost: string;
  roleCustomer: string;
  courierNoticeTitle: string;
  courierNoticeBody: string;
  acceptCourierNotice: string;
  step1Address: string;
  step2Payment: string;
  step3Confirm: string;
  enterUtr: string;
  placeOrder: string;
  verifyPayment: string;
  markDispatched: string;
  shareApp: string;
  reportIssue: string;
  addHostHeader: string;
  publishProduct: string;
  itemTotal: string;
  courierCharge: string;
  orderStage: string;
  myOrders: string;
}

export const TRANSLATIONS: Record<Language, TranslationDictionary> = {
  en: {
    appName: 'Mala Royale',
    tagline: 'Exclusive Sarees & Custom Kuchu Styles',
    roleDeveloper: 'Developer View',
    roleHost: 'Host / Owner View',
    roleCustomer: 'Customer View',
    courierNoticeTitle: 'Important Courier Charge Notice',
    courierNoticeBody: 'Item price and courier charge are separate. Courier charge depends on parcel size, weight, and distance, and will be calculated after packing.',
    acceptCourierNotice: 'I understand and accept the courier policy',
    step1Address: '1. Shipping Address',
    step2Payment: '2. Item Payment',
    step3Confirm: '3. Order Confirmation',
    enterUtr: 'Enter 12-digit UTR Number',
    placeOrder: 'Place Order & Submit UTR',
    verifyPayment: 'Verify Payment',
    markDispatched: 'Submit for Dispatch',
    shareApp: 'Share App / Catalog',
    reportIssue: 'Report Bug / Suggest Feature',
    addHostHeader: 'Authorized Host Email Management',
    publishProduct: 'Publish Product to Catalog',
    itemTotal: 'Item Total',
    courierCharge: 'Courier Charge',
    orderStage: 'Order Stage',
    myOrders: 'My Active Orders & Progress',
  },
};
