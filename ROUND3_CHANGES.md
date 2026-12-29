# Mala Royale: Round 3 updates

## Changes in this round
- Removed an unused Google Fonts request (Cormorant Garamond, Inter) and a duplicate preconnect.
- Preloaded the homepage hero image.
- Replaced all shopper-facing decorative emoji with SVG icons: homepage, About section, Ask Mala button, offer banner, discount badges, order-confirmed ticks, checkout delivery notes, quick-view WhatsApp button, and share-menu link icon. The WhatsApp share tile now shows the text "WA". The "Ask about this" translation key no longer contains an emoji: the key and all four translations were updated and the icon moved into the button. Host and developer panel headings are now plain text.
- Added `loading="lazy"` to images below the fold. The hero image, header logo, and top promotional banner stay eager.
- Product photos now use the existing Cloudinary helper (`optimizeImageUrl`): 480px on cards, 800px in quick view, 1000px in the gallery, 160px in cart, assistant, and host thumbnails. Non-Cloudinary URLs are unchanged.

- Visual refresh in `src/styles/redesign.css`, loaded last from `src/main.tsx`. CSS only, no markup changes: stronger headings, gold accent under section titles, refined header and buttons, product-card border and image zoom on hover, smoother category tiles, and reduced-motion support. To revert, remove the import line in `src/main.tsx`.

## Status
- Syntax-checked with the TypeScript parser. Not yet built, typechecked, or tested in CI.
- Run: `npm ci`, `npm run typecheck`, `npm run build`, `npm test`, `npm run check:config`, then `npm run dev` and check the homepage, a product page, cart, and checkout.

## Still to do
1. **Verify round 3.** Run the checks above, then open a pull request and merge once CI is green.
2. **Split `App.tsx`.** The file is about 3,575 lines with 122 state hooks and 67 handlers. Most of its helper functions read component state, so moving them needs the state moved with them. Do it in small pull requests, each checked by the build and tests before the next one starts.
3. **Host-only emoji (optional).** A few admin-only labels still use emoji: the developer and host tab buttons, the photo upload buttons, and the vote buttons in host analytics. They don't appear to shoppers, so they can stay.
4. **Visual review.** The refresh was built without a browser, so check it on a phone and a desktop. Adjust or revert single rules in `redesign.css` as needed. A fuller editorial layout and shared-element transitions are still possible later.
5. **Firebase loading (optional).** The catalog needs Firestore on every visit, so moving it out of the startup path needs a different data-loading design. Skip unless speed becomes a problem.
