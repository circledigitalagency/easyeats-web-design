# WhatsApp: order-ready code

Submit these to Meta now. Template approval can take from a few minutes to a couple of days, and a rejection means another round.

## What changes

When the restaurant marks an order **Ready**, the server makes a 4-digit code and sends it in the "Your order is ready" message. The person collecting shows the code at the counter. Staff type it into the portal (Transactions, Ready tab, Mark Completed). A right code closes the order. The portal never shows the code.

## Template 1: Order ready, collection (changes the existing "Your order is ready")

- Name: `order_ready_collection_code`
- Category: **Utility** (it relates to an order the customer already placed. Authentication is for login codes only)
- Language: English (South Africa)
- Header: image, unchanged ("Your order is ready")
- Body:

```
Order #{{1}}
{{2}} has your order packed and ready!

Show this code at the counter: *{{3}}*

Head over when you're ready, they're waiting for you. 🧡
```

- Footer: none
- Button: Quick reply or URL, "Get help" (unchanged)
- Sample values: `47hd84jd`, `Pizza Perfect`, `3817`

## Template 2: Order ready, delivery handover (later)

Not needed yet. Only collection works today, so submit Template 1 alone. The portal already handles delivery orders (it asks for the driver's code), so nothing changes there when delivery goes live.

Open question: who receives the code for delivery. The restaurant hands the food to a driver, so the driver is the person who presents it. If drivers get messages on WhatsApp, use the template below. If they use a driver app, the same code goes through that instead and this template is not needed. The customer's "on its way" message stays as it is.

- Name: `order_ready_driver_code`
- Category: Utility
- Body:

```
Pickup for order #{{1}} at {{2}}.

Show this code to the restaurant: *{{3}}*
```

- Sample values: `47hd84jd`, `Pizza Perfect`, `3817`

## Meta rules these follow

- Variables are numbered in order and are not first or last in the body.
- Every variable has a sample value.
- No promotional wording, so it stays Utility.

## Portal and server notes

- `POST /orders/{id}/ready` makes the code and sends the message.
- `POST /orders/{id}/complete` with `{ code }` returns 422 `code_wrong` on a mismatch. Without a code it is the manual fallback and is audited as manual.
- Rate limit wrong attempts per order on the server. Four digits is guessable.
- Audit entries: `MARK_COMPLETED_CODE` and `MARK_COMPLETED_MANUAL`.
