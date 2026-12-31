# Server-side orders: set-up guide (owner only)

Until this is done the website still places orders the older way, so nothing breaks. Do the steps IN ORDER.

## 1. Create the key (Firebase console, 2 minutes)
1. Open Firebase console > your project `mala-royale` > the gear icon > **Project settings** > **Service accounts**.
2. Press **Generate new private key** and confirm. A `.json` file downloads.
3. Treat this file like a bank password: never upload it to GitHub, never paste it in a chat or email.

## 2. Put the key in Cloudflare
1. Cloudflare dashboard > Workers & Pages > your Worker `mala-royale` > **Settings** > **Variables and Secrets**.
2. **Add** > type **Secret** > name exactly `FIREBASE_SERVICE_ACCOUNT` > paste the WHOLE content of the `.json` file > **Deploy**.
3. Delete the downloaded `.json` file from your computer (and the Downloads bin).

## 3. Upload the new code and test (rules unchanged for now)
1. Upload the update zip contents to GitHub and wait for the Cloudflare build to succeed.
2. Place 2 or 3 test orders as a customer (use a small real item): single saree, saree with Kuchu, two sarees, and an order with an offer.
3. For each, check in the Host view: the total is right, stock went down by the right amount, the courier rule (A/B/C) is right, the customer sees the order in My orders.
4. Try a second order with the same UTR: it must be refused.

## 4. Lock the door (only after step 3 works)
> Done. `firestore.rules` in the project is now the server-orders version, which is the one that is live. The previous rules are kept in `firestore.rules.before-server-orders` for rollback only. Do not publish the older file.

1. Firebase console > Firestore Database > **Rules**.
2. Copy the old rules somewhere safe (to go back if needed).
3. Paste the full content of `firestore.rules.server-orders` and press **Publish**.
4. Place one more test order. It must still work. If checkout fails, paste the OLD rules back and tell me the message shown.

## If something goes wrong
- "Server orders are not set up yet": the secret in step 2 is missing or misspelt, the website then uses the old way.
- "Server sign-in to the database failed": the pasted key is incomplete; paste the whole file again.
- To replace a leaked or lost key: Firebase > Service accounts > generate a new key, update the Cloudflare secret, then delete the old key in Google Cloud > IAM > Service accounts > Keys.

## What changes for customers
Nothing visible. Price, offer, Kuchu, stock and courier rules are now decided on the server; the browser can no longer set them.
