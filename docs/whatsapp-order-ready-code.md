# WhatsApp: order-ready number

## What changes

When the restaurant marks an order **Ready**, the server makes a 4-digit number and sends it to whoever will collect. They show it at the counter. Staff type it into the portal (Transactions, Ready tab, Mark Completed). A right number closes the order. The portal never shows it.

## Why it is not in a template

Meta forces any template that carries a short number onto the **Authentication** category. Authentication templates only allow fixed wording, no header image and no custom text, and Meta refuses to leave them as Utility or Marketing. So the number is sent as a normal chat message instead.

## Message 1: Order ready (template, Utility)

- Name: `order_ready_collection`
- Category: **Utility**. Choose it yourself. Do not accept a suggestion to switch.
- Language: English (South Africa)
- Header: image, "Your order is ready"
- Body:

```
Order #{{1}}
{{2}} has your order packed and ready!

The address: {{3}}

Head over when you're ready, they're waiting for you. 🧡
```

- Button: "Get help"
- Samples: `47hd84jd`, `Pizza Perfect`, `Blu Valley Mall, Bothril Ave, The Reeds, Centurion, 0061`
- No variable at the start or end of the body, and no number in it.

## Message 2: The number (normal chat message, sent straight after)

No template and no approval. Allowed because the customer messaged in the last 24 hours while ordering, which keeps the chat window open.

```
Your collection number is *{{number}}*. Show it at the counter.
```

Send it after message 1, so the customer sees the ready card first.

## Delivery (later)

Not needed yet, only collection works today. For delivery the driver presents the number, so how the driver receives it (WhatsApp or a driver app) is still open. The portal already asks for the driver's number on delivery orders.

## Portal and server notes

- `POST /orders/{id}/ready` makes the number and sends both messages.
- `POST /orders/{id}/complete` with `{ code }` returns 422 `code_wrong` on a mismatch. Without one it is the manual fallback and is audited as manual.
- Rate limit wrong attempts per order on the server. Four digits is guessable.
- Audit entries: `MARK_COMPLETED_CODE` and `MARK_COMPLETED_MANUAL`.
