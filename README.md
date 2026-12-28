# Folio

![Folio — quiet, editorial instant dictionary and Anki companion](doc/folio-banner.png)

> Instant dictionary, auto-translator, and live Anki card studio for the web.

A fast, Manifest V3 Chrome/Edge extension (**v1.1.0**) built with **Preact + TypeScript + Vite**.

## Features

- **Shadow DOM Lookup Popup**
  - Single self-contained content script (`fg/js/frontend.js`) with isolated Shadow DOM styling and HTML sanitization.
  - Draggable header, pin toggle, quick dictionary switcher, icon-only audio buttons, loading/empty/error+retry states, and collapsible plain-text context editor (strips `<b>` while editing and re-wraps matched terms on export).
  - Mirrors your active **Card Studio** theme, surface style, font, radius, and blur settings directly on the webpage.

- **Auto-Translation (Definitions, Examples & Context)**
  - Powered by Google Translate (`client=gtx`) with automatic [MyMemory](https://mymemory.translated.net/) fallback — no API key required.
  - Supports **10 target languages** (default: **Vietnamese `vi`**; also `zh-CN`, `zh-TW`, `ja`, `ko`, `fr`, `de`, `es`, `ru`, `th`).
  - Master toggle in both the **Quick Menu** and Options dashboard, plus granular per-part toggles (**Definitions**, **Examples**, **Context sentence** — all on by default).

- **Card Studio & Live Card Preview**
  - Side-by-side **Card Studio** and sticky **Card Preview** (Shadow DOM Mustache renderer with `Front` / `Back` toggle and `.replay-button` audio icon).
  - **Presets & Colors:** `Auto`, `Charcoal`, `Midnight`, `Nord`, `Forest`, `Paper`, `Sepia`, `Snow`, and `Custom` with 6 live color pickers (default: **`Classic` · `Soft` · `Paper`**).
  - **Layouts:** `Classic`, `Inline`, `Context first`, and `Minimal`, plus `↑/↓` block reordering, `Center`/`Left` front alignment, and per-block visibility (`ExtraInfo` and `URL` are hidden by default).
  - **Surface Styles:** 5 distinct CSS treatments — `Carded`, `Editorial`, `Crisp`, `Soft`, and `Terminal`.
  - **Typography & Extras:** `Sans`/`Serif`, optional monospace `IPA`, font size / line height / radius sliders, `Blur translation`, `Custom CSS`, `Copy CSS`, `Restore backup`, `Update layout`, and 1-click **`Apply to Anki`** with readback verification.
  - Shared `var(--folio-*, fallback)` CSS variables keep cards consistent across **Card Preview**, **Anki Desktop**, **AnkiDroid**, and the webpage popup.

- **Zero-Setup Anki Integration**
  - Built-in **`Folio Basic`** note type (`Word`, `IPA`, `Sound`, `Definition`, `Sentence(s)`, `Extra`, `URL`) with 1-click creation via AnkiConnect.
  - Automatic field inference (`inferFieldMapping()`) when switching between note types (`Folio Basic`, `Basic`, custom models).
  - Default note tag is `Folio`, with batched AnkiConnect `multi` metadata loading and stale-field protection.

- **Editorial Options Dashboard & Rounded Quick Menu**
  - Full-tab Options app with sticky editorial masthead, horizontal tab rail (`General`, `Dictionaries & Scripts`, `Anki Export`, `Appearance`, `Help & Legal`), live status ledger bar, and instant serialized auto-save.
  - Compact rounded Quick Menu for toggling extension/mouse lookup, switching dictionaries, toggling/selecting translation language, picking Anki deck & tags, and toggling theme (`System` / `Light` / `Dark`).
  - Localized in `en`, `zh_CN`, and `zh_TW`.

- **Fast MV3 Architecture**
  - ES module service worker (no keep-alive hack), `AbortController` request cancellation, `chrome.storage.session` LRU cache with 60s negative-hit TTL, and lazy offscreen document strictly for `DOMParser` & audio playback.
  - No `eval()` and no sandbox page.

## Built-in Dictionaries

| ID | Description |
| --- | --- |
| `enen_Oxford` | **Default** — EN→EN via Oxford Learner's (shows UK & US IPA when different) |
| `envn_TraCau` | EN→VN lookup with bilingual example sentences |
| `envn_GoogleTranslate` | Standalone EN→target-language translation |
| `enen_FreeDict` | EN→EN via Free Dictionary API |
| `enen_Longman` | EN→EN via Longman Dictionary |
| `enen_UrbanDict` | Urban Dictionary slang lookup (JSON v0 API) |
| `general_Makenotes` | Built-in manual note card template |

## Install Unpacked

1. Clone and build:
   ```bash
   git clone https://github.com/tungbach12/folio.git
   cd folio
   npm ci
   npm run build
   ```
2. Open `chrome://extensions` (or `edge://extensions`) and enable **Developer mode**.
3. Click **Load unpacked** and select `dist/`.
4. Toggle Folio anytime with **`Alt+Q`**.

### AnkiConnect Setup
1. Install [AnkiConnect](https://ankiweb.net/shared/info/2055492159) (`2055492159`) in Anki Desktop.
2. Add your extension origin (`chrome-extension://<your-extension-id>`) to `webCorsOriginList` in AnkiConnect's add-on config and restart Anki.
3. In Folio **Options → Anki Export**, connect to `http://127.0.0.1:8765`, pick a deck (or click **`Use Folio Basic`** for 1-click note type setup), and click **`Apply to Anki`** whenever you change your card theme or layout.

## Development

Requires **Node `24.x`**, **npm `11.x`**, and **Chrome/Edge `110+`**.

```bash
npm ci
npm run build           # Build MV3 extension into dist/ (app, service worker, content script)
npm run typecheck       # tsc --noEmit
npm run lint            # eslint . --max-warnings=0
npm run test:contracts  # JSON & manifest/locale/bundle contract checks
npm run test:unit       # Vitest unit & UI suites
npm test                # Run all contract checks and Vitest suites
```

## Project Structure

```text
src/
├── _locales/   # en, zh_CN, zh_TW message catalogs
├── bg/         # MV3 service worker, dict adapters, translation, AnkiConnect, cache
├── fg/         # Shadow DOM lookup popup, context editor, card-theme sync
├── options/    # Full-tab Options dashboard, Card Studio & live Card Preview
├── pages/      # Guide, legal, and update pages
├── popup/      # Rounded toolbar Quick Menu
└── shared/     # Design tokens, card theme engine, Anki presets, messaging, icons
scripts/        # Vite multi-target build script (build.mjs)
tests/          # Contract checks (JSON, manifest, locale symmetry, bundle)
```

## Credits & License

Licensed under **GPL-3.0-or-later**.

Credits to [Online Dictionary Helper (ODH)](https://github.com/ninja33/ODH) © 2018 Ninja Huang for the original GPLv3 project.

Repository: [github.com/tungbach12/folio](https://github.com/tungbach12/folio)
