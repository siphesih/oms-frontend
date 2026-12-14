// Help answers. Each one describes how this system actually behaves; keep them in step with the
// backend rules if those change.
export interface HelpTopic {
  id: string;
  title: string;
  body: string[];
  adminOnly?: boolean;
}

export const HELP_TOPICS: HelpTopic[] = [
  {
    id: 'ordering',
    title: 'How to order',
    body: [
      'Add products from the Shop, then open your Cart.',
      'Choose whether the order should be delivered, then press Place order. You can only order as many of an item as are in stock.',
    ],
  },
  {
    id: 'delivery',
    title: 'Delivery',
    body: [
      "With \"Deliver this order\" switched on, you're asked for the recipient, street address, city, postal code and a contact number straight after placing the order.",
      'Skipped that step? Open the order from My Orders and choose Add delivery details. Each order has one delivery address.',
    ],
  },
  {
    id: 'no-delivery',
    title: 'Orders without delivery',
    body: [
      "An order placed with delivery switched off has no delivery address, and one can't be added later. Place a new order with delivery switched on instead.",
    ],
  },
  {
    id: 'statuses',
    title: 'Delivery statuses',
    body: [
      'Pending: your delivery details are in, and the order has not been sent out yet.',
      'Out for delivery: the order is on its way.',
      'Delivered: the order was handed over. The time appears on your order.',
      "Failed: the delivery couldn't be completed.",
    ],
  },
  {
    id: 'stock',
    title: 'Stock and prices',
    body: [
      'If someone buys the last items while you are checking out, you will see "Not enough stock" and your cart is updated to what is left.',
      'Your order keeps the price you paid, even if the shop price changes later.',
    ],
  },
  {
    id: 'signing-in',
    title: 'Signing in',
    body: [
      'You stay signed in for up to 24 hours, or until you close the browser tab or log out.',
      'When your session ends, sign in again and you will return to the page you were on.',
    ],
  },
  {
    id: 'admin-deliveries',
    title: 'Managing deliveries',
    adminOnly: true,
    body: [
      'Open Deliveries, pick the next status for a delivery and press Update.',
      'Deliveries only move forward: Pending, then Out for delivery, then Delivered. Delivered and Failed are final.',
    ],
  },
];
