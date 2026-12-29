/** Smoothly scrolls to the product catalog section. Runs after a short delay so the page has finished switching views. */
export function scrollToCatalog(): number {
  return window.setTimeout(() => document.getElementById('mr-catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
}
