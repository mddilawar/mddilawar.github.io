/* Edit contact number (international digits, no +), currency, and provisional prices here. */
window.PortfolioChatConfig = Object.freeze({
  WHATSAPP_NUMBER: '923040010809',
  CURRENCY: 'USD',
  PRICE_NOTE: 'Provisional planning estimates, not published or agreed rates. Final scope, price and delivery require developer confirmation. Hosting, domains, paid services, taxes and regulated-industry compliance are not included.',
  PRICING: {
    brochure: [
      { name: 'Starter', price: 150, delivery: '5–7 working days', scope: 'Up to 5 public pages, responsive layout, contact form and basic SEO' },
      { name: 'Business', price: 350, delivery: '10–15 working days', scope: 'Up to 10 public pages, content admin, enquiry workflow and analytics setup' },
      { name: 'Custom', price: 700, delivery: '20–30 working days', scope: 'Up to 15 public pages, custom dashboard and one scoped integration' }
    ],
    commerce: [
      { name: 'Starter', price: 350, delivery: '10–15 working days', scope: 'Up to 6 page templates, catalog, cart and manual order workflow' },
      { name: 'Business', price: 750, delivery: '20–30 working days', scope: 'Up to 10 page templates, inventory admin and one supported payment gateway' },
      { name: 'Custom', price: 1500, delivery: '35–50 working days', scope: 'Up to 15 page templates, advanced roles and custom commerce workflows' }
    ],
    application: [
      { name: 'Starter', price: 500, delivery: '15–20 working days', scope: 'Up to 6 screen templates, one user role and one core workflow MVP' },
      { name: 'Business', price: 1200, delivery: '30–45 working days', scope: 'Up to 12 screen templates, role-based dashboard and one scoped integration' },
      { name: 'Custom', price: 2500, delivery: '50–75 working days', scope: 'Up to 20 screen templates, multiple roles and tailored automation workflows' }
    ]
  }
});
