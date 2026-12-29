# Mala Royale: Round 3 & 4 updates

> Speed, design, and code-structure updates. Nothing here changes checkout, payments, orders, or the Worker.

## At a glance

| Area | What changed | Status |
|---|---|---|
| Speed | Unused font removed, hero preloaded, below-the-fold images lazy-loaded | Built, not yet tested in CI |
| Images | Product photos resized through the Cloudinary helper | Built, not yet tested in CI |
| Icons | Shopper-facing emoji replaced with SVG icons; saree tile uses a saree icon | Built, not yet tested in CI |
| Design | Visual refresh in `src/styles/redesign.css` (CSS only) | Needs a visual check |
| Code structure | `App.tsx` split, step 1 and 2 | Built, not yet tested in CI |

## Website snapshots

<p align="center">
  <img src="docs/screenshots/homepage-desktop.png" alt="Homepage on desktop" width="780" />
</p>

| Phone | Product page | Checkout |
|---|---|---|
| ![Homepage on phone](docs/screenshots/homepage-phone.png) | ![Product page](docs/screenshots/product-page.png) | ![Checkout](docs/screenshots/checkout.png) |

*To add the real snapshots: run `npm run dev`, take screenshots at 390px (phone) and 1280px (desktop), and save them with the names above in `docs/screenshots/`.*

## Changes in detail

**Speed**
- Removed an unused Google Fonts request (Cormorant Garamond, Inter) and a duplicate preconnect.
- Preloaded the homepage hero image.
- Added `loading="lazy"` to 20 images below the fold. The hero, header logo, and top banner stay eager.

**Product photos**
- Cloudinary resizing (`optimizeImageUrl`): cards 480px, quick view 800px, gallery 1000px, cart and host thumbnails 160px. Non-Cloudinary URLs are unchanged.

**Icons and text**
- Shopper-facing emoji replaced with SVG icons: homepage trust row, About section, Ask Mala, offer banner, discount badges, order-confirmed ticks, checkout delivery notes, quick-view WhatsApp button, and share-menu link.
- The saree boutique tile now uses a saree icon.
- The WhatsApp share tile shows the text "WA".
- "Ask about this" translation key no longer contains an emoji. The key and all four translations were updated.
- Host and developer panel headings are plain text.

**Visual refresh** (`src/styles/redesign.css`, loaded last)
- Stronger headings, gold accent under section titles, refined header and buttons.
- Product cards: gold-tinted border and image zoom on hover. Category tiles lift on hover.
- Reduced-motion support. To revert, remove the import in `src/main.tsx`.

**Code structure: `App.tsx` split**
- `src/app/orderSummary.ts`: order summary formatter.
- `src/app/lazyPanels.tsx`: lazy-loaded host and share panels.
- `src/app/hostConsent.ts`: host confirmation prompt.
- `src/app/catalogScroll.ts`: catalog scroll helper.
- A parser scan found no other helpers that are free of component state.

## Checks before merging

```
npm ci
npm run typecheck
npm run build
npm test
npm run check:config
npm run dev
```

Then check on a phone and a desktop: homepage (trust row icons, hero, category tiles), a product page, quick view, the cart, checkout, and an order in the host panel.

## Still to do

1. **Verify this round.** Run the checks above, open a pull request, and merge once CI is green.
2. **Continue the `App.tsx` split.** Remaining code reads component state, so each step passes the state in explicitly. Candidates: checkout address handlers, then the order-action dialogs. One pull request each.
3. **Visual review.** The refresh was built without a browser. Adjust or revert single rules in `redesign.css`.
4. **Host-only emoji (optional).** Admin tab buttons, photo upload buttons, and vote buttons still use emoji. Shoppers don't see them.
5. **Firebase loading (optional).** The catalog needs Firestore on every visit, so moving it out of startup needs a different data design. Skip unless speed becomes a problem.
