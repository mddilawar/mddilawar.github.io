/* Edit contact number (international digits, no +), currency, and provisional prices here. */
window.PortfolioChatConfig = Object.freeze({
  WHATSAPP_NUMBER: '923040010809',
  CURRENCY: 'USD',
  PRICE_NOTE: 'Provisional planning estimates, not published or agreed rates. Final scope, price and delivery require developer confirmation. Hosting, domains, paid services, taxes and regulated-industry compliance are not included.',
  /* Tier tables used by catalog answers in the chat (kept separate from the live quote engine). */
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
  },

  /* ---- LIVE QUOTE ENGINE -------------------------------------------------
     Total_Build_Cost = Math.round((B + P_extra + F_add + API_add) * M)
     Ongoing_Cost     = Maint_Cost + Domain_Cost + Hosting_Cost
     Grand_Total_Now  = Total_Build_Cost + Ongoing_Cost
     B (base) resolves as: knowledge.json subcategory basePrice
                           -> CATEGORY_BASE here -> FALLBACK_BASE here.
     All figures are provisional USD planning values; edit them here. ---- */
  PRICING_CONFIG: Object.freeze({
    FALLBACK_BASE: 150,          // USD base when neither subcategory nor category defines one
    INCLUDED_PAGES: 4,           // pages included in the base before extra-page charges
    PER_EXTRA_PAGE: 25,          // USD per extra selected page beyond INCLUDED_PAGES
    USD_TO_PKR_RATE: 278,        // editable reference rate for the live currency toggle
    RUSH_MULTIPLIER: 1.25,       // optional rush/urgency toggle
    COMPLEXITY_MULTIPLIER: Object.freeze({ standard: 1, bookingCustom: 1.15, commerce: 1.25, application: 1.35 }),
    COMPLEXITY_LABELS: Object.freeze({ standard: 'standard', bookingCustom: 'booking / custom', commerce: 'e-commerce', application: 'web app / dashboard / automation / AI' }),
    /* Category default base (USD) — used when a subcategory has no basePrice. */
    CATEGORY_BASE: Object.freeze({
      'E-Commerce & Retail': 300,
      'Business & Corporate': 180,
      'Healthcare & Medical': 220,
      'Real Estate & Construction': 220,
      'Education & E-Learning': 220,
      'Hospitality, Food & Travel': 200,
      'Personal, Creative & Media': 150,
      'Services & Local Booking': 180,
      'Web Apps, SaaS & Automation': 450,
      'Automotive & Mobility': 200,
      'Agriculture, Pets & Environment': 180,
      'Entertainment, Gaming & Sports': 220,
      'Finance, Crypto & Fintech': 350,
      'Community, Civic & Matrimonial': 200,
      'B2B, Tech & Marketplaces': 280,
      'Niche, Lifestyle & Personal Services': 150
    }),
    /* First 8 appear directly in the form; FEATURE_EXTRA collapses into an expandable group. */
    FEATURE_CORE: Object.freeze(['Responsive design', 'Payment gateway', 'WhatsApp integration', 'SEO', 'User accounts', 'Dashboard', 'Automation', 'AI integration']),
    FEATURE_EXTRA: Object.freeze(['Multi-language support', 'Analytics & reporting', 'Custom forms/data collection', 'Role-based access', 'Speed/SEO setup', 'Security/backups']),
    FEATURE_PRICES: Object.freeze({
      'Responsive design': 0,
      'Payment gateway': 60,
      'WhatsApp integration': 40,
      'SEO': 40,
      'User accounts': 70,
      'Dashboard': 90,
      'Automation': 80,
      'AI integration': 100,
      'Multi-language support': 60,
      'Analytics & reporting': 45,
      'Custom forms/data collection': 35,
      'Role-based access': 70,
      'Speed/SEO setup': 40,
      'Security/backups': 45
    }),
    API_OPTIONS: Object.freeze(['Maps / Geolocation', 'SMS / OTP', 'Email / SMTP', 'Social OAuth', 'Courier / Shipping tracking', 'CRM / ERP sync', 'Custom API']),
    API_PRICES: Object.freeze({
      'Maps / Geolocation': 60,
      'SMS / OTP': 50,
      'Email / SMTP': 30,
      'Social OAuth': 50,
      'Courier / Shipping tracking': 70,
      'CRM / ERP sync': 120,
      'Custom API': 150
    }),
    API_NOTE: 'Third-party providers (maps, SMS, email, OAuth, shipping, CRM) bill their own usage fees separately from this build estimate.',
    MAINTENANCE: Object.freeze({
      none: Object.freeze({ label: 'No ongoing maintenance (handover)', price: 0, per: '', note: 'Project handed over; future changes are quoted separately.' }),
      monthly: Object.freeze({ label: 'Monthly maintenance', price: 30, per: 'month', note: 'Covers updates, minor content changes and uptime checks.' }),
      yearly: Object.freeze({ label: 'Yearly maintenance', price: 300, per: 'year', note: 'Covers updates, minor content changes and uptime checks for one year.' }),
      lifetime: Object.freeze({ label: 'Lifetime Maintenance & Support', price: 499, per: 'one-time', note: 'Covers fixes and updates to delivered modules. New modules, redesigns and third-party fees are quoted separately.' })
    }),
    /* Reference rates based on publicly listed Namecheap / Hostinger tiers — configurable and subject to change. */
    DOMAINS: Object.freeze({
      skip: Object.freeze({ label: 'Already have / Skip', price: 0, per: '', note: '' }),
      com1y: Object.freeze({ label: '.com — 1 year (Namecheap reference)', price: 12, per: 'first year', note: 'Renews around USD 16/year at then-current rates.' }),
      com2y: Object.freeze({ label: '.com — 2 years (Namecheap reference)', price: 24, per: 'first 2 years', note: 'Multi-year promo rate; renewal billed at then-current rates.' })
    }),
    HOSTING: Object.freeze({
      skip: Object.freeze({ label: 'Already have / Skip', price: 0, per: '', note: '' }),
      h1m: Object.freeze({ label: 'Shared starter — 1 month (Hostinger reference)', price: 9, per: 'first month', note: 'Month-to-month; renews monthly.' }),
      h1y: Object.freeze({ label: 'Shared starter — 1 year (Hostinger reference)', price: 42, per: 'first year', note: 'Promo rate; renews at the standard rate.' }),
      h2y: Object.freeze({ label: 'Shared starter — 2 years (Hostinger reference)', price: 72, per: 'first 2 years', note: 'Promo multi-year rate; renews at the standard rate.' })
    }),
    RATES_NOTE: 'Domain, hosting and maintenance figures are configurable reference rates based on publicly listed Namecheap and Hostinger tiers and are subject to change.',
    /* Reference-only repo path convention for manual/ops handoff of requirement files. */
    UPLOADS_PATH: 'assets/chatbot/uploads/',
    /* Optional: operator-owned endpoint that performs authenticated repo commits
       (e.g. a GitHub Action backend). Empty by default = no upload, no network call.
       NEVER put a GitHub token or any secret here — this file ships to the browser. */
    UPLOAD_WEBHOOK_URL: ''
  })
});
