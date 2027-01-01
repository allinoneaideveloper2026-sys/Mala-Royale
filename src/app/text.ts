/**
 * Title case for product names and other display text: every word starts with a capital
 * and the rest is lower case. Words that contain digits (for example "KCH03") stay upper case.
 */
export function toTitleCase(value: string): string {
  return value
    .trim()
    .replace(/\S+/g, word => (/\d/.test(word) ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()));
}
