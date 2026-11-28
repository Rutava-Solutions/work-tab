<div align="center">

<img src="./docs/work-tab-logo.webp" alt="Work Tab Logo" width="84" height="84" />

# Work Tab

**An offline-first Chrome New Tab workspace built with React 19, Vite, and Adobe React Spectrum S2.**

Replace Chrome's blank tab with a calm, high-contrast Spectrum workspace featuring dual Personal & Business digital cards, QR & `.vcf` vCard export, unified smart search, Quick Links, a Kanban/List Lead CRM, **Invoice & Quotation Builders**, tasks, scheduled reminders, and notes.

![React](https://img.shields.io/badge/React-19.3-61DAFB?style=flat-square&logo=react&logoColor=black)
![Adobe React Spectrum S2](https://img.shields.io/badge/React%20Spectrum-S2%20v1.8-EB1000?style=flat-square&logo=adobe&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8.4-646CFF?style=flat-square&logo=vite&logoColor=white)
![Manifest V3](https://img.shields.io/badge/Chrome%20Extension-MV3-4285F4?style=flat-square&logo=googlechrome&logoColor=white)
![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-D22128?style=flat-square)

<br />

<img src="./docs/screenshots/home-dark.webp" alt="Work Tab — Spectrum Dark Home Workspace" width="100%" />

</div>

---

## Feature Showcase (WebP)

| Spectrum Light Workspace | Business Card & vCard Studio |
| :---: | :---: |
| <img src="./docs/screenshots/home-light.webp" alt="Spectrum Light Mode Home Workspace" width="100%" /> | <img src="./docs/screenshots/card-studio.webp" alt="Business Card and vCard Studio" width="100%" /> |

| Lead Management CRM (Kanban & List) | Invoice & Quotation Builder (4 Templates + HTML/PDF) |
| :---: | :---: |
| <img src="./docs/screenshots/leads-kanban.webp" alt="Lead Management Kanban Pipeline" width="100%" /> | <img src="./docs/screenshots/invoice-builder.webp" alt="Invoice and Quotation Builder with Live Preview" width="100%" /> |

### Left-Sidebar Settings & Preferences

<img src="./docs/screenshots/settings-dialog.webp" alt="Settings Dialog with Left-Sidebar Navigation" width="100%" />

---

## Highlights

- **Dual Identity & Card Studio**
  - Live **Personal Card** and **Business Card** showcase on Home with embedded scannable QR codes and personal phone support.
  - Upload **Square (`1:1`)** or **Rectangle (wide)** business logos with aspect-preserving lossless resizing and adaptive card layout.
  - Interactive 3D flip preview in **Card Studio**, 4 Spectrum card themes, 1-click `.vcf` vCard download/copy, Share Kit blurb copy, and high-DPI (`1050×600`) front/back card export.
- **Sticky Dual Workspace Navigation & Chrome Side Panel**
  - **Top Navbar:** Left profile pill, centered Smart Search (`/` shortcut — searches saved links, notes, tasks, leads, quotations, and invoices live, or routes web queries via Google / DuckDuckGo / Chrome's default engine on `Enter`), Quick vCard download, Add Link, theme cycle, and Settings.
  - **Ordered Section Tabs (`Home` · `To-Do` · `Reminders` · `Notes` · `Leads` · `Quotations` · `Invoices`):** Spectrum S2 compact tabs with clean count pills; Home surfaces Workspace Stats (`Pipeline Value`, active counts), large rounded **Quick Add** & **Share** actions, Quick Links, and recent items, plus a floating bottom-right Info button (`Rutava Solutions`).
  - **Persistent Chrome Side Panel (`sidepanel.html`):** Click the **Work Tab** toolbar icon on any website to open the Side Panel with 1-click **Quick Actions** (`Lead`, `To-Do`, `Reminder`, `Note`, `Link`, `Quote`, `Invoice`, `.vcf` / Share Kit), direct **Section Shortcuts**, and live checkable Tasks & Reminders synced via `chrome.storage.local`.
- **Companion Browser Toolbar & Tab Themes (`browser-theme/` & `browser-theme-light/`)**
  - Matching static Chrome MV3 Theme packages for **Spectrum Dark** and **Spectrum Light** that color Chrome's tab strip, toolbar, omnibox, and bookmark bar to match **Work Tab**. *(Chrome requires static `"theme"` packages to be loaded separately from functional extensions.)*
- **Invoice & Quotation Builders**
  - Dedicated **Quotations** and **Invoices** tabs with **4 exportable document designs**: `Simple`, `Corporate`, `Creative`, and `Modern`.
  - Pre-fill clients directly from saved **Leads**, insert line items from your **Products & Services** catalog, configure tax/discount/currency, preview live, and **Export as standalone HTML or Print/PDF**.
- **Minimal Lead Management CRM & Bulk Actions**
  - Manage prospects across **New**, **Contacted**, **Qualified**, and **Won** stages with a persisted **Kanban Board** (drag-and-drop) & **List View** toggle, optional deal values, and timestamped **Comments**.
  - **Bulk Selection, JSON/CSV Export & Batch Deletion** across Leads, Quotations, Invoices, To-Dos, Reminders, Notes, and Quick Links.
- **Productivity & Notifications**
  - **Clock & Stock S2 Calendar:** Live greeting clock (`12h`/`24h`, optional seconds) and interactive monthly calendar showing due-reminder badges.
  - **To-Do List, Chrome Alarm Reminders & Notes:** Priority levels, Chrome Alarms background notifications, and color-tinted pinned notes.
- **Privacy-First & Customizable**
  - Guided 4-step Onboarding wizard, left-sidebar **Settings Dialog**, JSON backup export/import, and 100% local `chrome.storage.local` persistence (with automatic `localStorage` fallback in standalone Vite preview).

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
6. *(Optional — Match Browser Toolbar & Tab Colors)* On `chrome://extensions`, click **Load unpacked** and select `work-tab/browser-theme` (Spectrum Dark) or `work-tab/browser-theme-light` (Spectrum Light) to theme Chrome's top toolbar, active/inactive tabs, and omnibox to match **Work Tab**. *(Because Chrome forbids combining `"theme"` and extension scripts in one manifest, the browser frame theme is provided as a companion package.)*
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

All data stays local on your machine—no analytics, tracking, or external servers.

| Permission | Kind | Purpose |
| :--- | :--- | :--- |
| `storage` | Required | Saves your profile, business info, links, leads, quotations, invoices, services, tasks, reminders, notes, and settings locally. |
| `alarms` | Required | Schedules background checks in `background.js` so timed reminders trigger reliably. |
| `search` | Required | Routes Smart Search queries through Chrome's default search provider. |
| `sidePanel` | Required | Powers the Chrome Side Panel (`sidepanel.html`) with Quick Actions, Section Shortcuts, and live Tasks/Reminders on any site. |
| `notifications` | Optional | Delivers desktop popup notifications when a scheduled reminder comes due. |

---

## Project Structure

```text
work-tab/
├── index.html                  # Extension New Tab HTML entry
├── sidepanel.html              # Chrome Side Panel HTML entry
├── LICENSE                     # Apache License 2.0
├── browser-theme/              # Companion Chrome Spectrum Dark frame/toolbar theme
├── browser-theme-light/        # Companion Chrome Spectrum Light frame/toolbar theme
├── docs/
│   ├── work-tab-logo.webp      # Work Tab square mark for README branding
│   └── screenshots/            # WebP feature screenshots for README
│       ├── home-dark.webp
│       ├── home-light.webp
│       ├── card-studio.webp
│       ├── leads-kanban.webp
│       ├── invoice-builder.webp
│       └── settings-dialog.webp
├── public/
│   ├── manifest.json           # Chrome Manifest V3 configuration
│   ├── background.js           # Service worker for alarms, notifications & Side Panel
│   ├── favicon.svg             # Vector favicon
│   ├── favicon.ico             # Multi-size browser favicon
│   ├── favicon-32x32.png       # 32x32 PNG favicon
│   └── assets/
│       ├── work-tab-logo.webp  # Extension navbar & Side Panel brand mark
│       └── icons/              # Extension icons (16, 32, 48, 128 px)
├── src/
│   ├── main.jsx                # React root & Spectrum S2 base CSS import
│   ├── App.jsx                 # Sticky dual navigation stack, tabs & modal/agency routing
│   ├── sidepanel.jsx           # Chrome Side Panel React entry
│   ├── components/
│   │   ├── SidePanelApp.jsx    # Side Panel quick actions, section shortcuts & Up Next feed
│   │   ├── Onboarding.jsx      # 4-step first-run setup wizard
│   │   ├── TopbarSearch.jsx    # Smart web + local links/notes/tasks/leads search
│   │   ├── CardFace.jsx        # Shared Personal & Business digital card renderer
│   │   ├── CardStudioModal.jsx # 3D flip preview, card templates & .vcf/card export
│   │   ├── BulkActionBar.jsx   # Shared bulk selection, JSON/CSV export & batch delete bar
│   │   ├── BusinessVaultModal.jsx
│   │   ├── AddLinkModal.jsx
│   │   ├── LeadDetailModal.jsx # Deal value editor, stage switcher & comments timeline
│   │   ├── QuickAddModal.jsx   # Fast create dialogs for Leads, To-Dos, Reminders, Notes
│   │   ├── ProfileCardModal.jsx
│   │   ├── SettingsModal.jsx   # Left-sidebar preferences, currency, services & JSON backup
│   │   ├── AboutAgencyModal.jsx# Floating Info dialog ("Made with love by Rutava Solutions")
│   │   └── Avatar.jsx
│   ├── widgets/
│   │   ├── HomeDashboard.jsx   # Stats, big rounded Quick Add & Share icons, top-10 feeds
│   │   ├── ClockWidget.jsx
│   │   ├── IdentityCardsWidget.jsx
│   │   ├── CalendarWidget.jsx
│   │   ├── LinksWidget.jsx
│   │   ├── LeadsWidget.jsx     # Persisted Kanban board & List CRM with drag-and-drop
│   │   ├── BillingWidget.jsx   # Invoice & Quotation Builders (4 designs, HTML & PDF)
│   │   ├── TodosWidget.jsx
│   │   ├── RemindersWidget.jsx
│   │   └── NotesWidget.jsx
│   ├── utils/
│   │   ├── storage.js          # chrome.storage.local + localStorage state layer
│   │   ├── billing.js          # Invoice/Quotation calculators & 4 HTML/Print-PDF templates
│   │   ├── export.js           # JSON & CSV bulk export helpers
│   │   ├── vcard.js            # vCard 3.0 builder & 1050x600 Canvas card exporter
│   │   ├── qrcode.js           # Zero-dependency SVG/Canvas QR matrix generator
│   │   ├── currency.js         # Multi-currency parser & Intl formatter
│   │   ├── image.js            # Square avatar & lossless aspect-preserving logo resizer
│   │   ├── permissions.js
│   │   └── theme.js
│   └── styles/
│       └── layout.css          # Box sizing, compact S2 tabs, 3D flip stage & QR plates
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
