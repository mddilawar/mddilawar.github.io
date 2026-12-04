# Local portfolio project assistant

## Deployment and boundaries

This is a static, WhatsApp-inspired widget using HTML, CSS, JSON and vanilla JavaScript. It runs directly on GitHub Pages. No build step, API keys, server, AI service, WhatsApp Business API, paid dependency, tracking, or external chat library is used.

The **only change to existing production files is three deferred script references in `index.html`**. All pre-existing portfolio body markup, sections, content, contact details, images, responsive grids and motion files remain unchanged. The widget mounts at runtime in a Shadow DOM, so its styles cannot restyle existing sections. The closed launcher sits above the existing bottom-right back-to-top control rather than covering it.

The assistant is explicitly identified as an **AI-style local guide**, not a generative AI model or a monitored human inbox. The green dot means the local assistant is ready, not that Muhammad Dilawar is currently online. Replies are deterministic matches against the local catalog of **16 main categories and 208 subcategories**, stored strictly as Main Category -> Subcategory.

## Configuration: contact number and prices

Edit **`assets/chatbot/config.js`**:

```js
WHATSAPP_NUMBER: '923040010809' // international digits only; no + or spaces
CURRENCY: 'USD'
```

`PRICING` in the same config object defines three tiers for each scope family (`brochure`, `commerce`, `application`) used by catalog answers in the chat. `PRICE_NOTE` is displayed with estimates.

### Live quote engine (`PRICING_CONFIG`)

The order form computes a **real-time estimate** while requirements change:

```
Total_Build_Cost = Math.round((B + P_extra + F_add + API_add) * M)
Ongoing_Cost     = Maint_Cost + Domain_Cost + Hosting_Cost
Grand_Total_Now  = Total_Build_Cost + Ongoing_Cost
```

- **B (base)** resolves per subcategory (`basePrice` in `knowledge.json`) → `PRICING_CONFIG.CATEGORY_BASE` → `FALLBACK_BASE`.
- **P_extra**: `max(0, selected pages + extra custom pages − INCLUDED_PAGES) × PER_EXTRA_PAGE`.
- **F_add**: priced feature checkboxes (core list + expandable "More features" group) from `FEATURE_PRICES`.
- **API_add**: expandable third-party integration charges (`API_PRICES`); provider usage fees are noted separately.
- **M**: `COMPLEXITY_MULTIPLIER` by subcategory complexity (standard / booking-custom / e-commerce / web-app) × optional `RUSH_MULTIPLIER`.
- **Ongoing**: maintenance (none / monthly / yearly / lifetime with scope note), domain and hosting reference tiers (`DOMAINS` / `HOSTING`, based on publicly listed Namecheap / Hostinger rates, marked configurable and subject to change).
- **Currency toggle**: live USD ⇄ PKR via `USD_TO_PKR_RATE`; the summary carries both. **Apni Marzi ki Price**: the customer's own budget field appears alongside the auto estimate in the UI and the summary.

All rates here are provisional planning values — edit them in one place. The pure formula lives in `core.calculateQuote` and is unit-tested against hand-computed cases.

**Important:** The initial USD amounts and delivery ranges are provisional planning examples, not owner-approved published prices, contracts, or agreed rates. Review and set your actual rates before using the assistant commercially. All replies clearly qualify this. Hosting/domains, paid services, taxes, regulated-industry compliance and complex integrations are excluded unless separately agreed. Healthcare, finance, payment and data-collection projects require additional scoping; their presence in the catalog is not a compliance or capability guarantee.

## Files

- `config.js`: WhatsApp number, currency, tier tables, and the centralized `PRICING_CONFIG` (base/fallback prices, page & feature & API add-ons, multipliers, maintenance/domain/hosting options, `USD_TO_PKR_RATE`, uploads path, optional upload webhook URL).
- `knowledge.json`: hierarchical catalog — 16 main categories whose 208 subcategory entries each carry a unique ID, exact name, aliases, suggested pages, feature list, scope note, a `pricingProfile` reference, plus `basePrice` and `complexity` for the live quote engine. `tests/fixtures/chatbot-taxonomy.json` is the authoritative name list; unit tests verify the catalog matches it exactly, in order.
- `core.js`: pure matching, intent detection, response formatting, order summaries and URL encoding. Also usable from Node for tests.
- `widget.js`: isolated UI, lazy catalog loading, conversation, native dialog behavior, quote form and WhatsApp links.
- `widget.css`: shadow-scoped styles only.

To add an offering, add a subcategory record under its main category in `knowledge.json` (unique ID and name required). To rename or extend the category structure, update `tests/fixtures/chatbot-taxonomy.json` too, otherwise the unit tests will flag the drift. The quote form's dropdowns are built from this same hierarchy: the **Main Category select (16 entries + Custom) dynamically filters the Subcategory select (that category's subcategories + Custom)**; choosing `Custom` as the main category locks the subcategory to `Custom`.

## Conversation and matching

- Exact names and aliases are favored; generic words such as “website” alone do not result in guessed quotes.
- Every matched answer includes suggested page/screen names and count, key features, all three starting-price tiers, scoped inclusions, delivery ranges, and the provisional estimate disclaimer. This handles a question about price and pages in one structured response.
- Brief price/features/delivery follow-ups can reuse the last matched type. Questions naming an unknown subject do not inherit a potentially misleading prior answer.
- Multiple confidently matched offerings can be answered in the same turn; broad/ambiguous matches offer choices and a human handoff.
- Unknown questions and explicit human/representative/developer requests offer **Chat on WhatsApp** with the user's question encoded in the pre-filled message.
- Order/buy/hire/book/quote intent switches to the in-chat project form. This is not an accepted order or confirmed rate.
- Matched answers show **separate, distinct "Main category" and "Subcategory" chips**: the main-category chip lists that category's subcategories; the subcategory chip re-answers that type; a third chip opens the live-estimate form preselected.

As a local rules-based assistant, this is not universal natural-language understanding. For unusual phrasing, add an alias or let the client use the visible WhatsApp handoff.

## Quote form and attachments

The form includes full name, WhatsApp number, **dependent Main Category -> Subcategory dropdowns** (all 16 categories / 208 subcategories + `Custom`), a **sticky live-estimate panel with USD ⇄ PKR toggle**, page checkboxes plus an extra-custom-pages count, core feature checkboxes, expandable **More features** and **Third-party API integrations** groups, a rush toggle, maintenance/domain/hosting selectors, **Apni Marzi ki Price (client budget)**, custom requirements, and the document/image selector with a **File Pass** field. Fields have length limits, required validation, category/subcategory pair validation and basic phone validation (not number ownership verification).

Allowed files: `.doc`, `.docx`, `.pdf`, `.txt`, `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.avif`, `.heic`, up to 10 MB. This is a **local file selection**, not a file transfer. The app does not read file bytes, upload the file, or inspect its contents. Extension/size validation is a convenience, not malware scanning.

On submit, the client reviews a complete summary in the chat containing **Name, Category, Subcategory**, pages (+ extra custom pages), features, API integrations, rush flag, maintenance/domain/hosting selections, the **auto estimate** (USD and approx PKR at the reference rate), **Apni Marzi ki Price**, notes and the file block (`File Name`, `Locked Status: Yes (File Pass Protected)`, `File Pass`, `Upload Reference: UP-YYYYMMDD-XXXXXXXX`, `Target Path / Reference: assets/chatbot/uploads/<ref>-<filename>`). The **Send Order via WhatsApp** link contains all of it, pre-filled. Without a file the summary shows `File Name: None` / `Locked Status: No file selected`. When a file is selected, immediately above this button is:

> Please attach your selected file ([filename]) directly in the WhatsApp chat after it opens.

**File Pass & upload architecture (safe by default):** static GitHub Pages cannot safely store a write token in client code, so `UPLOAD_WEBHOOK_URL` in `config.js` is **empty by default**: no upload happens and no network call is made — the file is attached manually in WhatsApp and matched via the File Pass/reference. If the operator later runs their own authenticated commit endpoint (e.g. a GitHub Action backend), setting the URL makes the browser POST the file plus `uploadRef`/`filePass`/`targetPath` there. **Never put a GitHub token or any secret in this frontend file**; the endpoint must authenticate itself.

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

`TEST_URL` can override `http://127.0.0.1:8000/`. `BROWSER_ARGS` can supply environment-specific flags. Unit tests resolve and search every catalog record and validate tiers, multi-type questions, follow-ups, intent routing, summaries and WhatsApp encoding. Browser tests cover lazy loading, unchanged desktop photo/layout, structured replies, safe user text, human fallback, auto-opening form, type/phone/file-pass validation, attachment reminder placement, complete summaries, no-file submission, keyboard focus, full-height mobile sizing, reduced motion, failed-fetch retry and absence of third-party API/upload requests. Existing motion/responsiveness regression tests also remain applicable.

Manual checks on physical iOS/Android devices are still recommended for native select behavior, virtual keyboard sizing and the final WhatsApp app handoff.

## Contact-link auto-open (5000 ms)

Any existing "Contact", "Contact Me" or "Hire Me" link/button anywhere in the page starts (or restarts) a **5000 ms timer**; when it fires, the widget opens automatically with a welcome message and a "Get a custom quote" shortcut. Implementation notes:

- Delegated capture-phase listener on `document`, matching the visible/aria label exactly (`contact`, `contact me`, `hire me`). Widget-internal controls are excluded, so nothing inside the chat is hijacked.
- **Non-blocking**: the original link action (e.g. the nav `Contact` anchor scrolling to `#contact`) still runs; nothing is prevented.
- Clicking such a link again inside the window restarts the timer; if the widget is already open, no duplicate welcome is queued.
- If the catalog is still loading when the timer fires, the welcome is queued and shown as soon as it loads (or the failure/retry message appears).

## Catalog structure

`knowledge.json` uses schema 2: `{ schema: 2, categories: [{ name, subcategories: [{ id, name, aliases, pages, features, pricingProfile, scopeNote }] }] }`. `core.flattenCatalog` validates the whole hierarchy (counts, sizes, duplicate names/IDs) and flattens it into the searchable type list used by matching, descriptions and the form. Category-level queries (e.g. "real estate", "healthcare") surface that category's subcategories as choice chips; partial category words yield to specific aliases.

## Live pricing upgrade (this revision)

- Formula implemented exactly as specified, centralized in `PRICING_CONFIG` (config.js) with the pure calculation in `core.calculateQuote`; the widget recomputes **immediately** on every form `input`/`change` event (no animation-frame deferral, no layout thrash — a sticky panel, no continuous loops).
- `knowledge.json` gained `basePrice` (150–800 USD band; subcategory overrides over category defaults) and `complexity` (`standard`, `bookingCustom`, `commerce`, `application`) for all 208 subcategories; `flattenCatalog` validates and carries both fields, with `CATEGORY_BASE` → `FALLBACK_BASE` as the documented fallback chain.
- Lifetime maintenance shows what it covers (fixes/updates to delivered modules) vs. what stays separate (new modules, redesigns, third-party fees). Domain/hosting reference tiers are marked as based on publicly listed Namecheap/Hostinger rates, configurable and subject to change.
