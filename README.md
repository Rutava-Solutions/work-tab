<div align="center">

# Rony's New Tab

**An offline-first Chrome New Tab workspace built with React 19, Vite, and Adobe React Spectrum S2.**

Replace Chrome's blank tab with a calm, high-contrast Spectrum workspace featuring dual Personal & Business digital cards, QR & `.vcf` vCard export, unified smart search, Quick Links, a Kanban/List Lead CRM, tasks, scheduled reminders, and notes.

![React](https://img.shields.io/badge/React-19.3-61DAFB?style=flat-square&logo=react&logoColor=black)
![Adobe React Spectrum S2](https://img.shields.io/badge/React%20Spectrum-S2%20v1.8-EB1000?style=flat-square&logo=adobe&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8.4-646CFF?style=flat-square&logo=vite&logoColor=white)
![Manifest V3](https://img.shields.io/badge/Chrome%20Extension-MV3-4285F4?style=flat-square&logo=googlechrome&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-10B981?style=flat-square)

<br />

<img src="./docs/screenshots/home-dark.png" alt="Rony's New Tab — Spectrum Dark Home Workspace" width="100%" />

</div>

---

## Screenshots

| Spectrum Light Workspace | Business Card & vCard Studio |
| :---: | :---: |
| <img src="./docs/screenshots/home-light.png" alt="Spectrum Light Mode" width="100%" /> | <img src="./docs/screenshots/card-studio.png" alt="Business Card and vCard Studio" width="100%" /> |

### Minimal Lead Management CRM (Kanban & List)

<img src="./docs/screenshots/leads-kanban.png" alt="Lead Management Kanban Pipeline" width="100%" />

---

## Highlights

- **Dual Identity & Card Studio**
  - Live **Personal Card** and **Business Card** showcase directly on Home with embedded scannable QR codes and personal phone support.
  - Upload **Square (`1:1`)** or **Rectangle (wide)** business logos with aspect-preserving lossless resizing and adaptive card layout.
  - Interactive 3D flip preview in **Card Studio**, 4 Spectrum card themes, 1-click `.vcf` vCard download/copy, Share Kit blurb copy, and high-DPI (`1050×600`) front/back PNG export.
- **Sticky Dual Workspace Navigation**
  - **Top Navbar:** Left profile pill, centered Smart Search (`/` shortcut — searches saved links, notes, tasks, and leads live, or routes web queries via Google / DuckDuckGo / Chrome's default engine on `Enter`), Quick vCard download, Add Link, theme cycle, and Settings.
  - **Section Tabs (`Home` · `Leads` · `To-Do` · `Reminders` · `Notes`):** Home showcases Workspace Stats (`Pipeline Value`, active counts), large rounded **Quick Add** & **Share** actions, Quick Links, and your top 10 recent items; full CRUD lives cleanly in each dedicated section tab.
- **Minimal Lead Management CRM**
  - Manage prospects across **New**, **Contacted**, **Qualified**, and **Won** stages.
  - Persisted **Kanban Board** (with drag-and-drop and clean custom drag previews) & **List View** toggle.
  - Optional deal **Value** formatted in your chosen currency (`USD`, `INR`, `EUR`, `GBP`, `CAD`, `AUD`, `JPY`), custom **Products & Services** tagging, and clickable lead cards with a timestamped **Comments** thread.
- **Productivity & Notifications**
  - **Clock & Stock S2 Calendar:** Live greeting clock (`12h`/`24h`, optional seconds) and interactive monthly calendar showing due-reminder badges.
  - **To-Do List:** Priority levels (`High` / `Med` / `Low`) cleanly focused on **Active** & **Done** tasks.
  - **Reminders:** Timed alerts powered by Chrome Alarms and optional desktop popup notifications.
  - **Notes & Scratchpad:** Color-tinted notes with pinning and fast snippet copying.
- **Privacy-First & Customizable**
  - Guided 4-step Onboarding wizard (Theme, Profile + Personal Phone, Chrome Permissions, Business Info + Logo).
  - Left-sidebar **Settings Dialog** with Currency & CRM controls, Products & Services catalog, JSON backup export/import, and Spectrum Light / Dark / System Auto theming.
  - 100% client-side persistence via `chrome.storage.local` (with automatic `localStorage` fallback in standalone Vite preview).

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | React 19 (`react`, `react-dom`) |
| **UI & Styling** | Adobe React Spectrum S2 (`@react-spectrum/s2`) + `unplugin-parcel-macros` + `lightningcss` |
| **Dates & Timezones** | `@internationalized/date` |
| **Bundler** | Vite 8 (`vite.config.js`) + `@react-aria/optimize-locales-plugin` |
| **Platform** | Chrome Extensions Manifest V3 (`storage`, `alarms`, `search`, optional `notifications`) |

---

## Getting Started

### Prerequisites

- **Node.js** `20+`
- **pnpm** (`npm install -g pnpm`)

### Development & Build

```bash
# 1. Install dependencies
pnpm install

# 2. Run local dev server
pnpm dev

# 3. Build production Chrome extension into dist/
pnpm build

# 4. Preview production build locally
pnpm preview
```

### Load in Chrome (Unpacked Extension)

1. Run `pnpm build` to generate the `dist/` bundle.
2. Open Chrome and navigate to `chrome://extensions`.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the generated `dist/` folder inside the project directory.
5. Open a new tab (`Ctrl+T` / `Cmd+T`) to launch **Rony's New Tab**.

---

## Permissions Explained

All data stays local on your machine—no analytics, tracking, or external servers.

| Permission | Kind | Purpose |
| :--- | :--- | :--- |
| `storage` | Required | Saves your profile, business info, links, leads, services, tasks, reminders, notes, and settings locally. |
| `alarms` | Required | Schedules background checks in `background.js` so timed reminders trigger reliably. |
| `search` | Required | Routes Smart Search queries through Chrome's default search provider. |
| `notifications` | Optional | Delivers desktop popup notifications when a scheduled reminder comes due. |

---

## Project Structure

```text
ronys-new-tab/
├── index.html                  # Extension New Tab HTML entry
├── LICENSE                     # MIT Open Source License
├── docs/
│   └── screenshots/            # Showcase screenshots for README
├── public/
│   ├── manifest.json           # Chrome Manifest V3 configuration
│   ├── background.js           # Service worker for reminder alarms & notifications
│   └── assets/icons/           # Extension icons (16, 48, 128 px PNG)
├── src/
│   ├── main.jsx                # React root & Spectrum S2 base CSS import
│   ├── App.jsx                 # Sticky dual navigation stack & section/modal routing
│   ├── components/
│   │   ├── Onboarding.jsx      # 4-step first-run setup wizard
│   │   ├── TopbarSearch.jsx    # Smart web + local links/notes/tasks/leads search
│   │   ├── CardFace.jsx        # Shared Personal & Business digital card renderer
│   │   ├── CardStudioModal.jsx # 3D flip preview, card templates, PNG & .vcf export
│   │   ├── BusinessVaultModal.jsx
│   │   ├── AddLinkModal.jsx
│   │   ├── LeadDetailModal.jsx # Deal value editor, stage switcher & comments timeline
│   │   ├── QuickAddModal.jsx   # Fast create dialogs for Leads, To-Dos, Reminders, Notes
│   │   ├── ProfileCardModal.jsx
│   │   ├── SettingsModal.jsx   # Left-sidebar preferences, currency, services & JSON backup
│   │   └── Avatar.jsx
│   ├── widgets/
│   │   ├── HomeDashboard.jsx   # Stats, big rounded Quick Add & Share icons, top-10 feeds
│   │   ├── ClockWidget.jsx
│   │   ├── IdentityCardsWidget.jsx
│   │   ├── CalendarWidget.jsx
│   │   ├── LinksWidget.jsx
│   │   ├── LeadsWidget.jsx     # Persisted Kanban board & List CRM with drag-and-drop
│   │   ├── TodosWidget.jsx
│   │   ├── RemindersWidget.jsx
│   │   └── NotesWidget.jsx
│   ├── utils/
│   │   ├── storage.js          # chrome.storage.local + localStorage state layer
│   │   ├── vcard.js            # vCard 3.0 builder & 1050x600 Canvas PNG card exporter
│   │   ├── qrcode.js           # Zero-dependency SVG/Canvas QR matrix generator
│   │   ├── currency.js         # Multi-currency parser & Intl formatter
│   │   ├── image.js            # Square avatar & lossless aspect-preserving logo resizer
│   │   ├── permissions.js
│   │   └── theme.js
│   └── styles/
│       └── layout.css          # Box sizing, 3D card flip stage & QR plate styling
├── package.json
└── vite.config.js
```

---

## Contributing

Contributions, bug fixes, and UI polish PRs are welcome! Please run `pnpm build` and test loading `dist/` in Chrome (`chrome://extensions`) before opening a pull request.

## License

Released under the [MIT License](./LICENSE).
