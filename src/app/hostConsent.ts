/** Asks the host to confirm a sensitive action. Returns true outside the browser (e.g. tests). */
export function confirmHostAction(message: string): boolean {
  if (typeof window === 'undefined') return true;
  return window.confirm(`${message} This action requires host consent.`);
}
