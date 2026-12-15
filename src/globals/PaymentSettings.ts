import type { GlobalConfig } from 'payload'

export const PaymentSettings: GlobalConfig = {
  slug: 'payment-settings',
  label: 'Payment settings',
  admin: {
    group: 'Reward programme',
    description:
      'Controls Paystack settlement. Set the reviewed USD-to-GHS rate before enabling payments.',
  },
  access: {
    read: () => true,
    update: ({ req }) => req.user?.collection === 'admins',
  },
  fields: [
    {
      name: 'usdToGhsRate',
      label: 'USD to GHS settlement rate',
      type: 'number',
      min: 0.01,
      admin: {
        description:
          'No payment or transfer will start until this value is set. Review it regularly.',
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
