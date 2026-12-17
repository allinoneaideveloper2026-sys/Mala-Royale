// The first digits of an Indian pincode identify the state. Works without any online service.
// Ranges shared by more than one state are left out, so the customer types those.
const RANGES: Array<[number, number, string]> = [
  [110, 119, 'Delhi'], [120, 139, 'Haryana'], [140, 159, 'Punjab'], [160, 160, 'Chandigarh'], [170, 179, 'Himachal Pradesh'],
  [180, 193, 'Jammu and Kashmir'], [194, 194, 'Ladakh'], [200, 239, 'Uttar Pradesh'], [250, 259, 'Uttar Pradesh'], [270, 289, 'Uttar Pradesh'],
  [300, 349, 'Rajasthan'], [360, 395, 'Gujarat'], [400, 402, 'Maharashtra'], [403, 403, 'Goa'], [404, 449, 'Maharashtra'],
  [450, 489, 'Madhya Pradesh'], [490, 499, 'Chhattisgarh'], [500, 509, 'Telangana'], [510, 539, 'Andhra Pradesh'], [560, 599, 'Karnataka'],
  [600, 604, 'Tamil Nadu'], [606, 608, 'Tamil Nadu'], [610, 649, 'Tamil Nadu'], [670, 681, 'Kerala'], [683, 699, 'Kerala'],
  [700, 736, 'West Bengal'], [737, 737, 'Sikkim'], [738, 743, 'West Bengal'], [744, 744, 'Andaman and Nicobar Islands'],
  [750, 779, 'Odisha'], [780, 789, 'Assam'], [800, 809, 'Bihar'], [840, 859, 'Bihar'],
];

export function stateFromPincode(pincode: string): string | undefined {
  if (!/^[1-9]\d{5}$/.test(pincode)) return undefined;
  const prefix = Number(pincode.slice(0, 3));
  return RANGES.find(([from, to]) => prefix >= from && prefix <= to)?.[2];
}
