# Beehive payments

New PIX and credit card charges use Beehive when `PAYMENT_PROVIDER=beehive`.
Configure `BEEHIVE_SECRET_KEY` (server only) and `BEEHIVE_PUBLIC_KEY` in Vercel.
Orders use the existing private Blob store in the `beehive` namespace.
Previous provider status URLs remain available for older orders.

The server calculates item and freight totals from the catalog. PIX discounts
apply only to PIX; cards use full prices and 1–6 installments. Card PAN and CVV
are tokenized by the official production SDK and never sent to this backend.
3DS runs when the SDK reports it available.

Status and QR links use authenticated opaque tokens. Each transaction receives
an order-specific callback URL. A callback only triggers an authenticated GET
to Beehive; identity, amount, reference and method must match before updating
the order. Only `paid` releases fulfillment and sends Purchase. Duplicate
requests and callbacks reuse the order; uncertain creation responses are
blocked from creating another charge until reconciled by support.

Validation: `node --test beehive.test.mjs pinpay-direct.test.mjs vaultic.test.mjs`.
Docs: https://docs.beehivehub.io/authentication, /quickstart,
/api-reference/transactions/create-transaction, /webhook, /3DS-Beehive.
