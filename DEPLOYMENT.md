# Namecheap deployment

Namecheap staging (`https://staging.loopexpress.live/`) is deployed manually via SSH or cPanel Terminal, then restarted in **cPanel → Setup Node.js App**. There is no automated deploy hook. Keep the existing Node.js app startup file and environment settings.

**Payment routing:** All enrollment and upgrade payments go to Giftloop’s admin-controlled Paystack merchant account, never to a sponsor or member. Checkout does not send a subaccount or split instruction. Before enabling checkout, confirm in Paystack that the configured merchant settles to the admin-controlled bank account and that no provider-side split is active.

Cashback is a separate outgoing payment. Cycle approval can queue a pending request, but it does not send money. Staff must verify a separate company budget reservation and approve the payout separately. Keep transfers disabled if the company funds cannot be kept separate from enrollment collections.

1. Activate the Node.js environment shown in **Setup Node.js App** and change into that app's root. Confirm `node --version` and `pnpm --version` satisfy `package.json`.
2. Confirm the working tree is clean, record the currently deployed commit for rollback, and fast-forward the intended deployment branch (`deploy/namecheap-staging` for staging). Before building, confirm that branch contains the `build:namecheap` script. Do not deploy the staging branch to the main domain.
3. From the app root, with the hosting environment configured, run:

   ```sh
   pnpm install --frozen-lockfile && pnpm build:namecheap
   ```

   The Namecheap build uses webpack to avoid the Turbopack `GLIBC_2.29` error seen on this host and limits prerendering to one worker. The 1536 MiB setting caps Node's V8 old-space heap, not total process memory. This command builds only; it does not restart or publish the app. Figma Make continues to use `pnpm build`.
4. Restart the app in cPanel only after a successful build. Open `/` and `/matrix-studio` on the target domain and exercise navigation, simulated checkout, and settlement. Confirm that the homepage is the one intended for that environment. Matrix Studio should not move money or create real accounts.
5. Before rolling out to the main domain, repeat the build on staging with this script and verify the production cPanel app's branch and environment separately. If a release fails after restart, rebuild the previous known-good release and restart again using the same cPanel setup.

## First production package seed

After applying the Payload migrations to the production database, run `pnpm seed:packages` once, before building and while no other process is editing the package collection. The command uses the configured database, inserts five active levels only if `reward-packages` is empty, and leaves active and inactive records untouched on future runs. Review the database target before running it.

Checkout totals include the 25% fee: ₦25,000, ₦50,000, ₦100,000, ₦200,000, and ₦400,000. Each cycle requires four qualifying positions; all seeded payout amounts are zero. This does not automate sponsor payments. Do not enable sponsor allocations until qualifying downline obligations can be independently verified under the approved compensation rules. Rebuild after seeding so the homepage includes the new levels.
