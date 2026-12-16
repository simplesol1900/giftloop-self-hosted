import type { GlobalConfig } from 'payload'

export const PaymentSettings: GlobalConfig = {
  slug: 'payment-settings',
  label: 'Payment settings',
  admin: {
    group: 'Reward programme',
    description:
      'Controls Paystack settlement. New payments use Naira at the Giftloop package price.',
  },
  access: {
    read: () => true,
    update: ({ req }) => req.user?.collection === 'admins',
  },
  fields: [
    {
      name: 'usdToGhsRate',
      label: 'Legacy GHS payout settlement rate',
      type: 'number',
      min: 0.01,
      admin: {
        description:
          'Only used for payout requests created before the switch to Naira.',
      },
    },
    {
      name: 'paymentsEnabled',
      type: 'checkbox',
      required: true,
      defaultValue: false,
      admin: {
        description: 'Enable only after testing Paystack and completing compliance review.',
      },
    },
    {
      name: 'payoutsEnabled',
      type: 'checkbox',
      required: true,
      defaultValue: false,
      admin: {
        description: 'Enable only after transfer recipients and approval procedures are tested.',
      },
    },
  ],
}
