# Local portfolio project assistant

## Deployment and boundaries

This is a static, WhatsApp-inspired widget using HTML, CSS, JSON and vanilla JavaScript. It runs directly on GitHub Pages. No build step, API keys, server, AI service, WhatsApp Business API, paid dependency, tracking, or external chat library is used.

The **only change to existing production files is three deferred script references in `index.html`**. All pre-existing portfolio body markup, sections, content, contact details, images, responsive grids and motion files remain unchanged. The widget mounts at runtime in a Shadow DOM, so its styles cannot restyle existing sections. The closed launcher sits above the existing bottom-right back-to-top control rather than covering it.

The assistant is explicitly identified as an **AI-style local guide**, not a generative AI model or a monitored human inbox. The green dot means the local assistant is ready, not that Muhammad Dilawar is currently online. Replies are deterministic matches against 240 local offerings in 15 industries.

## Configuration: contact number and prices

Edit **`assets/chatbot/config.js`**:

```js
WHATSAPP_NUMBER: '923040010809' // international digits only; no + or spaces
CURRENCY: 'USD'
```

`PRICING` in the same config object defines three tiers for each scope family (`brochure`, `commerce`, `application`). Update `price`, `delivery`, and `scope` there to change all relevant offerings consistently. `PRICE_NOTE` is displayed with estimates.

**Important:** The initial USD amounts and delivery ranges are provisional planning examples, not owner-approved published prices, contracts, or agreed rates. Review and set your actual rates before using the assistant commercially. All replies clearly qualify this. Hosting/domains, paid services, taxes, regulated-industry compliance and complex integrations are excluded unless separately agreed. Healthcare, finance, payment and data-collection projects require additional scoping; their presence in the catalog is not a compliance or capability guarantee.

## Files

- `config.js`: WhatsApp number, currency, pricing tiers, delivery ranges, scope disclaimers.
- `knowledge.json`: 240 explicit records, with unique IDs, names, category, aliases, suggested pages, feature lists, scope notes and a `pricingProfile` reference.
- `core.js`: pure matching, intent detection, response formatting, order summaries and URL encoding. Also usable from Node for tests.
- `widget.js`: isolated UI, lazy catalog loading, conversation, native dialog behavior, quote form and WhatsApp links.
- `widget.css`: shadow-scoped styles only.

To add an offering, copy a record in `knowledge.json`, assign a unique ID, update its fields and choose one of the configured pricing profiles. The quote-form searchable native datalist is built from this same catalog (all types plus `Custom`). Category labels are included in the datalist suggestions. No duplicated hardcoded dropdown inventory is needed.

## Conversation and matching

- Exact names and aliases are favored; generic words such as “website” alone do not result in guessed quotes.
- Every matched answer includes suggested page/screen names and count, key features, all three starting-price tiers, scoped inclusions, delivery ranges, and the provisional estimate disclaimer. This handles a question about price and pages in one structured response.
- Brief price/features/delivery follow-ups can reuse the last matched type. Questions naming an unknown subject do not inherit a potentially misleading prior answer.
- Multiple confidently matched offerings can be answered in the same turn; broad/ambiguous matches offer choices and a human handoff.
- Unknown questions and explicit human/representative/developer requests offer **Chat on WhatsApp** with the user's question encoded in the pre-filled message.
- Order/buy/hire/book/quote intent switches to the in-chat project form. This is not an accepted order or confirmed rate.

As a local rules-based assistant, this is not universal natural-language understanding. For unusual phrasing, add an alias or let the client use the visible WhatsApp handoff.

## Quote form and attachments

The form includes full name, WhatsApp number, searchable type/category, page and feature checkboxes, budget/currency text, custom requirements, and an optional document/image selector. Fields have length limits, required validation, recognized-type-or-Custom validation and basic phone validation (not number ownership verification).

Allowed files: `.doc`, `.docx`, `.pdf`, `.txt`, `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.avif`, `.heic`, up to 10 MB. This is a **local file selection**, not a file transfer. The app does not read file bytes, upload the file, or inspect its contents. Extension/size validation is a convenience, not malware scanning.

On submit, the client reviews a complete summary in the chat. The **Send Order via WhatsApp** link contains all form fields plus the selected filename. When a file is selected, immediately above this button is:

> Please attach your selected file ([filename]) directly in the WhatsApp chat after it opens.

WhatsApp links open a new tab with `noopener noreferrer`. They do not send anything automatically. The client must review/send the message and attach the actual file in WhatsApp. Encoding preserves spaces, newlines, punctuation and Unicode. Receiving a message or an attachment cannot be verified by this frontend.

## Privacy, accessibility, resilience

- Conversation/form details stay in memory in the current tab; there is no localStorage, cookie, analytics, server submission or background transmission. A reload resets the conversation. Opening WhatsApp deliberately places the summary in that external URL; avoid sensitive medical, financial or identity documents in requirements.
- User-entered text and filenames render as text, not HTML. No `eval` or dynamic execution of message content is used.
- The 200 KB JSON catalog is fetched once on first opening, not on initial page load. Fetch has a timeout, visible failure message, retry and a direct human handoff.
- Conversation DOM is capped at 60 messages. No continuous animation frame loop is added. Decorative motion respects reduced-motion preferences.
- Native dialog: non-modal compact desktop window, modal full-height mobile drawer with focus containment; Escape/close returns focus to the launcher. Orientation/breakpoint changes keep the right modality.
- Controls are labelled, messages use a polite log, typing has status feedback, and the searchable type list uses native browser behavior. On mobile, inputs use 16px type to avoid automatic input zoom. Existing portfolio links/content work without JavaScript; no nonfunctional widget is left behind.

## Validation

```sh
python -m http.server 8000 --bind 0.0.0.0
# Another shell:
python tests/check-preservation.py
node tests/chatbot.unit.cjs
```

Optional development-only Chromium tests (no production dependency):

```sh
npm install --prefix .cache/browser --no-save --no-package-lock playwright-core
BROWSER_EXECUTABLE_PATH=/path/to/chromium node tests/chatbot.browser.cjs
BROWSER_EXECUTABLE_PATH=/path/to/chromium node tests/motion.browser.cjs
```

`TEST_URL` can override `http://127.0.0.1:8000/`. `BROWSER_ARGS` can supply environment-specific flags. Unit tests resolve and search every catalog record and validate tiers, multi-type questions, follow-ups, intent routing, summaries and WhatsApp encoding. Browser tests cover lazy loading, unchanged desktop photo/layout, structured replies, safe user text, human fallback, auto-opening form, type/phone/file validation, attachment reminder placement, complete summaries, no-file submission, keyboard focus, full-height mobile sizing, reduced motion, failed-fetch retry and absence of third-party API/upload requests. Existing motion/responsiveness regression tests also remain applicable.

Manual checks on physical iOS/Android devices are still recommended for native datalist behavior, virtual keyboard sizing and the final WhatsApp app handoff.
