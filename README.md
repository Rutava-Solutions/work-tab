<div align="center">

<img src="./docs/work-tab-logo.webp" alt="Work Tab Logo" width="84" height="84" />

# Work Tab

**An offline-first Chrome New Tab & Side Panel agency workspace built with React 19, Vite, Adobe React Spectrum S2, Material UI (Monokai), and Microsoft Fluent UI v9.**

Replace Chrome's blank tab with a calm, multi-theme productivity command center featuring a full-width tall Clock & Calendar dashboard, dual Personal & Business digital QR cards (with `1:1` avatar cropping & PNG/PDF/vCard export), unified smart search, Kanban/List Lead CRM, **Invoice & Quotation Builders**, **Calendar (Month/Week/List)**, **Prompt Library**, **Taxonomy Catalog**, **Analytics**, **PIN-encrypted Vault**, and optional **Google Drive (`drive.appdata`) Sync**.

![React](https://img.shields.io/badge/React-19.3-61DAFB?style=flat-square&logo=react&logoColor=black)
![Multi-Theme](https://img.shields.io/badge/UI%20Themes-Spectrum%20S2%20%7C%20Material%20%7C%20Fluent-3B63FB?style=flat-square)
![Vite](https://img.shields.io/badge/Vite-8.4-646CFF?style=flat-square&logo=vite&logoColor=white)
![Manifest V3](https://img.shields.io/badge/Chrome%20Extension-MV3-4285F4?style=flat-square&logo=googlechrome&logoColor=white)
![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-D22128?style=flat-square)

<br />

<img src="./docs/screenshots/home-dark.webp" alt="Work Tab — Stock Dark Sticky Sidebar Workspace" width="100%" />

</div>

---

## Feature Showcase — Every Section (WebP)

### Workspace Overview, Multi-Theme & Companion Surfaces

| Fluent Light Workspace (Sticky Sidebar) | Business Card & vCard Studio |
| :---: | :---: |
| <img src="./docs/screenshots/home-light.webp" alt="Fluent Light Mode Home Workspace with Sticky Sidebar" width="100%" /> | <img src="./docs/screenshots/card-studio.webp" alt="Business Card and vCard Studio" width="100%" /> |

| Chrome Side Panel (`sidepanel.html`) | Mobile App Mode & Bottom Navigation |
| :---: | :---: |
| <img src="./docs/screenshots/sidepanel-view.webp" alt="Work Tab Persistent Chrome Side Panel" height="460" /> | <img src="./docs/screenshots/mobile-app-view.webp" alt="Work Tab Mobile App View with Bottom Navigation" height="460" /> |

### Core Productivity, Scheduling & AI Prompts

| To-Do List & Recurring Tasks | Calendar (Month, Week, List & GCal Sync) |
| :---: | :---: |
| <img src="./docs/screenshots/todos-section.webp" alt="To-Do Management with Daily, Weekly and Monthly Recurring Tasks" width="100%" /> | <img src="./docs/screenshots/reminders-gcal.webp" alt="Calendar Month View with Reminders, Meetings and Google Calendar Sync" width="100%" /> |

| Notes & Scratchpad (4-Column Grid) | Prompt Library (3-Column Grid) |
| :---: | :---: |
| <img src="./docs/screenshots/notes-section.webp" alt="Notes and Scratchpad 4-Column Workspace" width="100%" /> | <img src="./docs/screenshots/prompts-library.webp" alt="3-Column Prompt Library with Category Filters" width="100%" /> |

### CRM, Billing, Taxonomy & Operations

| Client Management & Communication Log | Lead Management CRM (Kanban & List) |
| :---: | :---: |
| <img src="./docs/screenshots/clients-crm.webp" alt="Client Management Directory and Communication Logs" width="100%" /> | <img src="./docs/screenshots/leads-kanban.webp" alt="Lead Management Kanban Pipeline" width="100%" /> |

| Quotation Builder (4 Templates + PDF/HTML) | Invoice Builder (Inline Combobox & Scaled A4 Preview) |
| :---: | :---: |
| <img src="./docs/screenshots/quotations-builder.webp" alt="Quotation Builder with Live Preview" width="100%" /> | <img src="./docs/screenshots/invoice-builder.webp" alt="Invoice Builder with Aspect-Ratio Preview and Payment Tracking" width="100%" /> |

| Taxonomy (Products, Services & Categories) | Expense Tracker |
| :---: | :---: |
| <img src="./docs/screenshots/taxonomy-section.webp" alt="Taxonomy Section for Products, Services and Section Categories" width="100%" /> | <img src="./docs/screenshots/expenses-tracker.webp" alt="Categorized Business Expense Tracker" width="100%" /> |

### Outreach, Analytics, Security & Settings

| Email Templates Studio (`{{` Variable Autocomplete) | Business Analytics Dashboard | PIN-Encrypted Credential Vault (`AES-GCM-256`) |
| :---: | :---: | :---: |
| <img src="./docs/screenshots/email-templates.webp" alt="Email Templates Studio with Live Preview and Variable Picker" width="100%" /> | <img src="./docs/screenshots/analytics-dashboard.webp" alt="Business Analytics Dashboard" width="100%" /> | <img src="./docs/screenshots/credential-vault.webp" alt="PIN-Encrypted Password and Credential Vault" width="100%" /> |

| Settings (Pinned Rail, 3-Col Theme Skeletons & Live Preview) | About Work Tab & Rutava Solutions |
| :---: | :---: |
| <img src="./docs/screenshots/settings-dialog.webp" alt="Settings Dialog with Pinned Left Rail and 3-Column Theme Skeleton Previews" width="100%" /> | <img src="./docs/screenshots/about-agency.webp" alt="About Work Tab and Rutava Solutions Dialog" width="100%" /> |

---

## Highlights

- **3 Native Design Systems (Multi-Theme Engine)**
  - Switch dynamically in **Settings → Appearance & Clock** between **Stock** (Adobe React Spectrum S2), **Material** (MUI v9 with a custom **Monokai Obsidian / Light** palette), and **Fluent** (Microsoft Fluent UI v9 with Mica-style surfaces and crisp bevels).
  - Real component adapters (`src/ui/`) and themed icon packs swap components, dialogs, inputs, and badges natively in both light and dark modes.
- **Horizontal Menu & Sticky Sidebar Modes + Chrome Side Panel**
  - **2 Desktop Navigation Modes:** Toggle between the classic sticky **Horizontal Menu** tab bar or a full-height **Sticky Sidebar Mode** that docks seamlessly under the header across tall scrollable sections.
  - **Top Header Bar:** Brand mark, horizontal mini profile pill (`1:1` Avatar Cropper on photo upload), centered **Smart Search** (`/` shortcut across links, notes, tasks, leads, prompts, quotations, invoices, or web search), Quick `.vcf` export, Dark/Light/System toggle, Google Drive sync indicator, and Settings.
  - **14 Workspace Sections:** `Home` · `To-Do` · `Calendar` · `Notes` · `Clients` · `Leads` · `Quotations` · `Invoices` · `Expenses` · `Emails` · `Prompts` · `Taxonomy` · `Analytics` · `Vault`.
  - **Persistent Chrome Side Panel (`sidepanel.html`):** Open **Work Tab** alongside any website for 1-click **Quick Actions**, **Section Shortcuts**, and synced live Tasks & Reminders.
- **Home Command Center & Dual Identity Studio**
  - Edge-to-edge tall condensed **Clock** (`12h`/`24h`, optional seconds) and full-width **Calendar** card paired with live **Personal** and **Business** QR cards (`1050×600` PNG image & PDF export, `.vcf` vCard export, Square or Rectangle logos, and 3D flip **Card Studio**).
- **Invoice & Quotation Builders + Inline Service Combobox**
  - **Exposed Line-Item Combobox:** Click a row's service field to pick from saved **Products & Services**, type manually, or create a brand-new Service/Product inline into your catalog when no match exists.
  - **4 Exportable Document Templates (`Simple`, `Corporate`, `Creative`, `Modern`)** with aspect-ratio-accurate `A4`, `A5`, `Letter`, and `Legal` live previews, partial/full **Payment Tracking**, client/lead prefill, standalone HTML export, and Print/PDF.
- **Dedicated Taxonomy Section**
  - Manage **Products & Services** (with pricing & type filters) plus customizable category lists across **Prompt Library**, **Expenses**, **Email Templates**, and **Quick Links**—all in one organized top-level tab.
- **Calendar (Month, Week, List) & Recurring Tasks**
  - Interactive Google Calendar-inspired **Month**, **Week** (hourly grid + current-time line), and **List** views, clickable day-events inspector dialog, **Chrome Alarms** + Desktop Notifications, `.ics` export/sync, and **Daily / Weekly / Monthly Recurring Tasks**.
- **Notes, Prompt Library, Client CRM, Expenses, Analytics & Vault**
  - **Notes & Prompts:** Color-tinted **4-column Notes** grid (direct color tint circles) and **3-column Prompt Library** with custom categories, `{{variable}}` highlights, favorites, and copy counters.
  - **Client CRM & Email Templates:** Dialog-driven client management, timestamped communication logs, Kanban/List Leads, reusable Email Templates with `{{` variable autocomplete (`mailto:` & Gmail launch), **Analytics** dashboard, and **PIN-Encrypted Credential Vault** (`PBKDF2-SHA256 + AES-GCM-256`).
- **Streamlined Settings, Privacy-First Local Storage & Optional Google Drive Sync**
  - Independent right-pane scrolling (left navigation stays pinned), **3-column UI Skeleton Theme Previews**, **Live Business Card** theme preview, icon-badged Chrome **Permissions**, and split **Cloud Sync** (`drive.appdata` single hidden `work-tab-sync.json` file with AES-GCM ciphertext preservation) & **Backup & Restore** (`JSON` export/import).
- **Companion Browser Toolbar & Tab Themes (`browser-theme/` & `browser-theme-light/`)**
  - Matching static Chrome MV3 Theme packages for **Spectrum Dark** and **Spectrum Light**. *(Chrome requires static `"theme"` packages to be loaded separately from functional extensions.)*

---

## Download & Add as a Chrome Extension (User Guide)

Follow these steps to download **Work Tab** and install it in Google Chrome (or any Chromium browser such as Brave, Edge, or Arc):

### Step 1: Download & Build the Extension

1. **Download the code:**
   - Click the green **`<> Code`** button at the top of this repository and select **`Download ZIP`**, then **extract** the ZIP folder (for example, to `Desktop/work-tab`), **or** clone it using Git:
     ```bash
     git clone https://github.com/Rutava-Solutions/work-tab.git
     cd work-tab
     ```
2. **Ensure [Node.js 20+](https://nodejs.org/) is installed**, then install dependencies and build the extension folder (`dist/`):
   ```bash
   npm install -g pnpm
   pnpm install
   pnpm build
   ```
   *(If you downloaded a pre-built release archive that already includes the `dist/` folder, you can skip the build step and load `dist/` directly.)*

### Step 2: Add to Chrome (`Load unpacked`)

1. Open Google Chrome and go to **`chrome://extensions`** in the address bar.
2. Turn **ON** the **Developer mode** toggle in the top-right corner.
3. Click the **Load unpacked** button (top-left).
4. Browse to your extracted project folder and select the **`dist`** folder (`work-tab/dist`).
5. Open a **New Tab** (`Ctrl+T` on Windows/Linux or `Cmd+T` on macOS). Chrome may ask *"Change back to Google? / Keep it"* — click **Keep it** to set **Work Tab** as your active New Tab workspace.
6. *(Optional — Match Browser Toolbar & Tab Colors)* On `chrome://extensions`, click **Load unpacked** and select `work-tab/browser-theme` (Spectrum Dark) or `work-tab/browser-theme-light` (Spectrum Light) to theme Chrome's top toolbar, active/inactive tabs, and omnibox to match **Work Tab**.
7. Click the pinned **Work Tab** icon in Chrome's toolbar anytime on any site to toggle the **Side Panel**.

### Development Commands

```bash
pnpm install   # Install dependencies
pnpm dev       # Start local dev server with hot reload
pnpm build     # Build Chrome MV3 extension bundle into dist/
pnpm preview   # Preview built bundle locally
```

---

## Permissions Explained

All workspace data stays local on your machine by default—zero tracking, ads, or analytics servers.

| Permission | Kind | Purpose |
| :--- | :--- | :--- |
| `storage` | Required | Saves your profile, business info, links, CRM, quotations, invoices, taxonomy, tasks, calendar events, notes, prompts, and settings locally. |
| `alarms` | Required | Schedules background checks in `background.js` so timed reminders trigger reliably. |
| `search` | Required | Routes Smart Search queries through Chrome's default search provider. |
| `sidePanel` | Required | Powers the Chrome Side Panel (`sidepanel.html`) with Quick Actions, Section Shortcuts, and live Tasks/Reminders on any site. |
| `notifications` | Optional | Delivers desktop popup notifications when a scheduled reminder comes due. |
| `identity` | Optional | Enables one-tap Google OAuth for optional backup/sync via hidden Google Drive `drive.appdata` (`work-tab-sync.json`). |

---

## Project Structure

```text
work-tab/
├── index.html                  # Extension New Tab HTML entry
├── sidepanel.html              # Chrome Side Panel HTML entry
├── website/
│   └── index.html              # Public landing page (deployed to worktab.rutava.solutions)
├── LICENSE                     # Apache License 2.0
├── browser-theme/              # Companion Chrome Spectrum Dark frame/toolbar theme
├── browser-theme-light/        # Companion Chrome Spectrum Light frame/toolbar theme
├── docs/
│   ├── work-tab-logo.webp      # Work Tab square mark for README branding
│   └── screenshots/            # 19 WebP feature & section screenshots
├── public/
│   ├── manifest.json           # Chrome Manifest V3 configuration
│   ├── background.js           # Service worker for alarms, notifications & Side Panel
│   ├── favicon.svg             # Vector favicon
│   ├── favicon.ico             # Multi-size browser favicon
│   ├── favicon-32x32.png       # 32x32 PNG favicon
│   ├── privacy_policy/         # Static Privacy Policy route HTML
│   ├── terms_of_service/       # Static Terms of Service route HTML
│   └── assets/
│       ├── work-tab-logo.webp  # Extension navbar & Side Panel brand mark
│       └── icons/              # Extension icons (16, 32, 48, 128 px)
├── src/
│   ├── main.jsx                # React root & Spectrum S2 base CSS import
│   ├── App.jsx                 # Sticky topbar, Horizontal / Sticky Sidebar navigation & routing
│   ├── sidepanel.jsx           # Chrome Side Panel React entry
│   ├── ui/                     # Multi-theme component & icon adapters (Spectrum S2, Material MUI, Fluent UI)
│   │   ├── ThemeContext.jsx
│   │   ├── controls.jsx
│   │   ├── dialogs.jsx
│   │   ├── icons.jsx
│   │   ├── inputs.jsx
│   │   └── kit.jsx
│   ├── components/
│   │   ├── SidePanelApp.jsx    # Side Panel quick actions, section shortcuts & Up Next feed
│   │   ├── Onboarding.jsx      # 4-step first-run setup wizard
│   │   ├── TopbarSearch.jsx    # Smart web + local links/notes/tasks/leads/prompts search
│   │   ├── CardFace.jsx        # Shared Personal & Business digital card renderer
│   │   ├── CardStudioModal.jsx # 3D flip preview, card templates & .vcf/card export
│   │   ├── AvatarCropperModal.jsx # 1:1 interactive square avatar cropper
│   │   ├── NoteTintCircles.jsx # Direct circle color swatch selector for Notes
│   │   ├── BulkActionBar.jsx   # Shared bulk selection, JSON/CSV export & batch delete bar
│   │   ├── ConfirmDeleteDialog.jsx # Shared confirmation dialog for all delete actions
│   │   ├── MobileBottomNav.jsx # Fixed mobile app bottom navigation & More sheet
│   │   ├── SettingsModal.jsx   # Pinned-rail settings: Themes, Menu Mode, Live Card Preview, Sync & Backup
│   │   ├── PrivacyPolicyPage.jsx
│   │   ├── TermsOfServicePage.jsx
│   │   └── ...
│   ├── widgets/
│   │   ├── HomeDashboard.jsx   # Stats, quick actions, and live feeds
│   │   ├── ClockWidget.jsx     # Full-width tall condensed clock (12h/24h + seconds)
│   │   ├── IdentityCardsWidget.jsx # Dual cards + Download Image & Download PDF
│   │   ├── CalendarWidget.jsx  # Full-width mini calendar + Google Calendar .ics sync
│   │   ├── TaxonomyWidget.jsx  # Products & Services catalog + Prompt/Expense/Email/Link categories
│   │   ├── ClientsWidget.jsx   # Dialog-driven Client CRM & Communication Log
│   │   ├── LeadsWidget.jsx     # Kanban & List CRM with drag-and-drop
│   │   ├── BillingWidget.jsx   # Invoice & Quotation Builders, inline Service Combobox & Payments
│   │   ├── ExpensesWidget.jsx  # Dialog-driven categorized Expense Tracker
│   │   ├── EmailTemplatesWidget.jsx # Email studio with `{{` variable autocomplete
│   │   ├── PromptsWidget.jsx   # 3-column Prompt Library with custom categories & variables
│   │   ├── AnalyticsWidget.jsx # Revenue, Expenses, Net Profit & Monthly Performance
│   │   ├── VaultWidget.jsx     # Dialog-driven PIN-encrypted Credential Vault
│   │   ├── TodosWidget.jsx     # To-Do List + Daily/Weekly/Monthly Recurring Tasks
│   │   ├── RemindersWidget.jsx # Month/Week/List Calendar, day-events dialog & Chrome Alarms
│   │   └── NotesWidget.jsx     # 4-column Notes grid with circle tint picker
│   ├── utils/
│   │   ├── storage.js          # chrome.storage.local + localStorage state layer
│   │   ├── googleDriveSync.js  # Google Drive appDataFolder sync with tombstone merge
│   │   ├── vaultCrypto.js      # PBKDF2-SHA256 + AES-GCM-256 browser encryption
│   │   ├── recurring.js        # Daily/Weekly/Monthly recurring task generator
│   │   ├── calendarSync.js     # RFC 5545 .ics exporter/parser & GCal URL builder
│   │   ├── billing.js          # Invoice/Quotation calculators, payments & 4 HTML/PDF templates
│   │   ├── export.js           # JSON & CSV bulk export helpers
│   │   ├── vcard.js            # vCard 3.0 builder & 1050x600 Canvas card exporter
│   │   ├── qrcode.js           # Zero-dependency SVG/Canvas QR matrix generator
│   │   ├── currency.js         # Multi-currency parser & Intl formatter
│   │   ├── image.js            # Square avatar & lossless aspect-preserving logo resizer
│   │   ├── permissions.js
│   │   └── theme.js
│   └── styles/
│       ├── layout.css          # Sticky sidebar, 4-col notes, GCal grids, settings layout & responsive shell
│       └── themes.css          # Stock Spectrum S2, Material Monokai & Fluent UI theme rules
├── package.json
└── vite.config.js
```

---

## Contributing

Contributions, bug fixes, and UI polish PRs are welcome! Please run `pnpm build` and test loading `dist/` in Chrome (`chrome://extensions`) before opening a pull request.

---

<div align="center">

<!-- Minimal Light-Theme Hire Us Card -->
<table width="100%" bgcolor="#f8fafc" cellpadding="28" cellspacing="0" border="0">
  <tr>
    <td align="center" bgcolor="#f8fafc">
      <table width="560" bgcolor="#ffffff" cellpadding="24" cellspacing="0" border="1">
        <tr>
          <td align="center" bgcolor="#ffffff">
            <a href="https://rutava.solutions">
              <img src="https://rutava.solutions/_astro/logo-dark.CGGyetuD.webp" alt="Rutava Solutions Logo" height="40" />
            </a>
            <br /><br />
            <h3><font color="#0f172a">Hire Us — Rutava Solutions</font></h3>
            <p><font color="#475569">Made with love by <strong>Rutava Solutions</strong>.<br />Looking to build a custom Chrome extension, SaaS product, or design-engineered web app? Let's work together.</font></p>
            <p>
              <strong><font color="#0f172a">Website:</font></strong> <a href="https://rutava.solutions">rutava.solutions</a> &nbsp;&middot;&nbsp;
              <strong><font color="#0f172a">Email:</font></strong> <a href="mailto:info@rutava.solutions">info@rutava.solutions</a><br />
              <strong><font color="#0f172a">Phone:</font></strong> <a href="tel:+918018801808">(Ronak Thakkar) +918018801808</a> &nbsp;&middot;&nbsp;
              <strong><font color="#0f172a">GitHub:</font></strong> <a href="https://github.com/Rutava-Solutions/work-tab">Rutava-Solutions/work-tab</a>
            </p>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>

</div>

## License

Released under the [Apache License 2.0](./LICENSE).
