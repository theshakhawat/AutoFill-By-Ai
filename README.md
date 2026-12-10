<p align="center">
  <img src="icons/icon128.png" width="96" height="96" alt="AutoFill By AI logo" />
</p>

<h1 align="center">AutoFill By AI</h1>

<p align="center">
  Fill any web form in one click with realistic data: names, emails, phone numbers and addresses.<br/>
  Works with <b>12 AI providers</b>, many of them free (Gemini, OpenRouter, Groq, Cerebras, NVIDIA and others), and still works with no key at all.
</p>

<p align="center">
  <img alt="Manifest V3" src="https://img.shields.io/badge/Chrome-Manifest%20V3-4f46e5?logo=googlechrome&logoColor=white" />
  <img alt="Vanilla JS" src="https://img.shields.io/badge/JavaScript-no%20build%20step-f7df1e?logo=javascript&logoColor=black" />
  <img alt="Version" src="https://img.shields.io/badge/version-1.3.0-7c3aed" />
  <a href="https://github.com/theshakhawat/AutoFill-By-Ai/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/theshakhawat/AutoFill-By-Ai/actions/workflows/ci.yml/badge.svg" /></a>
  <img alt="Privacy" src="https://img.shields.io/badge/tracking-none-16a34a" />
</p>

---

## ✨ Features

- **One-click fill**: click the toolbar icon and every empty field on the page gets filled. You can also right-click any page and choose **Fill all inputs**, or press <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>F</kbd>.
- **Clear feedback**: the icon shows a spinner while the fill runs. When it's done, a notification appears at the bottom-right of the page with a short sound, and it has an **Undo** button.
- **Quick access**: right-click the toolbar icon for **Settings** and **Undo last fill**.
- **Reads each field**: works out what a field wants from its label, placeholder, helper text, `name`, `autocomplete` and ARIA attributes.
- **One consistent person**: the same name in every name field, an email built from that name (`rahim.uddin92@gmail.com`), and a city, state and postal code that belong together.
- **Country-aware**: detects the country from the page (a `+880` placeholder, a country drop-down, the page language, the domain or your time zone) and uses that country's phone and address formats. For example, Bangladeshi mobile numbers are always 11 digits (`01XXXXXXXXX`). 35 countries are built in.
- **Follows field rules**: `maxlength`, `pattern`, `min`/`max`, date and time formats, and the real options of drop-downs and radio groups.
- **Works with frameworks**: React, Vue and Angular forms see the new values, as do custom radio buttons, checkboxes and `contenteditable` editors.
- **Choose your AI**: pick a provider, paste a key and click **Load models**. The list shows only **fast text models**; image, audio, embedding, vision and slow reasoning models are hidden. A checkbox shows every text model if you want them.
- **Works without AI**: a built-in generator fills the form when there's no key, and fills any field the AI got wrong.
- **Undo**: puts back what was in each field before the fill.
- **Custom drop-downs and Google Forms**: fills ARIA radio groups, checkboxes and list boxes, Headless UI / MUI-style comboboxes, React-Select, Select2 / Chosen, and read-only date pickers such as flatpickr.
- **Multi-step forms**: after a fill, the extension watches the page for 3 minutes. When the next step or new fields appear, it fills them as the **same person** ("Filled 3 more fields").
- **Fill this field**: right-click any input and choose **Fill this field** to refill just that one, even if it already has text.
- **Regenerate**: the notification has a **Regenerate** button that clears the fill and starts again with a new person.
- **File uploads**: attaches a sample avatar (PNG/JPEG with the person's initials), a one-page CV as a PDF, or a TXT/CSV file, depending on the field's `accept` attribute. All files are made in the browser.

## 🤖 AI providers

| Provider | Free? | Get a key |
| --- | --- | --- |
| Google Gemini | Free tier | [aistudio.google.com](https://aistudio.google.com/app/apikey) |
| OpenRouter | Free models (marked "free") | [openrouter.ai](https://openrouter.ai/settings/keys) |
| Groq | Free tier, very fast | [console.groq.com](https://console.groq.com/keys) |
| Cerebras | Free tier, very fast | [cloud.cerebras.ai](https://cloud.cerebras.ai/platform) |
| SambaNova | Free tier | [cloud.sambanova.ai](https://cloud.sambanova.ai/apis) |
| NVIDIA NIM | Free developer credits | [build.nvidia.com](https://build.nvidia.com/settings/api-keys) |
| Mistral AI | Free "Experiment" plan | [console.mistral.ai](https://console.mistral.ai/api-keys) |
| Hugging Face | Monthly free credits | [huggingface.co](https://huggingface.co/settings/tokens) |
| OpenAI (ChatGPT) | Paid | [platform.openai.com](https://platform.openai.com/api-keys) |
| Anthropic (Claude) | Paid | [console.anthropic.com](https://console.anthropic.com/settings/keys) |
| DeepSeek | Paid, very low cost | [platform.deepseek.com](https://platform.deepseek.com/api_keys) |
| Together AI | Paid | [api.together.ai](https://api.together.ai/settings/api-keys) |

## 🧩 Supported field types

| Type | Examples |
| --- | --- |
| Text inputs | name, email, phone, username, password, URL, number, date/time, color |
| Choices | `<select>` (single & multiple), radio groups, checkboxes (accepts terms and conditions, skips newsletter sign-ups) |
| Long text | `<textarea>`, `contenteditable` rich-text editors |
| Custom widgets | Google Forms questions, `role=radio/checkbox/listbox/combobox`, React-Select, Select2 / Chosen, read-only date pickers |
| Files | `type=file`: images, PDF, TXT, CSV (other file types are skipped) |
| Skipped on purpose | payment and credit-card fields, CAPTCHAs, search boxes, hidden/disabled/read-only fields |

## 🚀 Install (developer mode)

1. Clone or download this repository.
   ```bash
   git clone https://github.com/theshakhawat/AutoFill-By-Ai.git
   ```
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the project folder.
4. The **Settings** page opens on first install.

## ⚙️ Setup

1. **Provider**: choose one from the [table above](#-ai-providers). Free providers are listed first.
2. **API key**: paste your key. The link under the key field opens that provider's key page.
3. Click **Load models**, choose a model from the list, then click **Save** (and optionally **Test connection**).
4. **Preferences**: set a fixed country or leave it on auto-detect, and choose whether to fill only empty fields, highlight filled fields, skip password fields, or play a sound when the fill is done.

Settings can be opened at any time by right-clicking the toolbar icon → **Settings**.

> No key? Skip setup. The extension fills forms with its built-in realistic data generator.

## 🧪 Try it

Open [`test/test-form.html`](test/test-form.html) in Chrome. You first need to turn on **Allow access to file URLs** in the extension's details page. Click the toolbar icon, then **Submit** on the test page. The test page shows every value and checks a few of them: an 11-digit BD phone number, a Gmail address, matching email and password confirmation fields, and an empty card field.

## 🏗️ How it works

```
Toolbar click / right-click "Fill all inputs" / Alt+Shift+F
        │
        ▼
background/service-worker.js  (icon spinner starts)
  1. injects content/*.js into the active tab (activeTab + scripting)
  2. shows the "Filling…" toast
  3. scan()  → field descriptions + detected country
  4. one AI request for all fields → JSON values
  5. fill()  → validates every value, fills gaps locally, fires input/change events
  6. result toast + badge + sound (offscreen document)
```

```
├── manifest.json
├── background/
│   ├── service-worker.js      # toolbar click, context menus, shortcut, fill orchestration, messages
│   ├── spinner.js             # animated loading spinner on the toolbar icon
│   ├── prompt.js              # AI prompt + JSON response parsing
│   └── providers/
│       ├── openai-compatible.js   # shared client for OpenAI-style APIs
│       ├── compatible-providers.js# OpenRouter, Groq, Cerebras, SambaNova, NVIDIA, DeepSeek, Mistral, HF, Together
│       ├── model-filter.js        # keeps only fast text models
│       └── openai.js · anthropic.js · gemini.js
├── content/
│   ├── scanner.js             # finds fields, extracts labels/help text/constraints
│   ├── locale.js              # country detection
│   ├── phone-rules.js         # dial codes & mobile formats for 35 countries
│   ├── fake-data.js           # field classifier + realistic local data generator
│   ├── filler.js              # framework-safe value setting, highlight, undo
│   ├── widgets.js             # ARIA / Google Forms / React-Select / Select2 widgets
│   ├── files.js               # sample avatar, PDF CV and text files for upload fields
│   ├── toast.js               # bottom-right notification (Shadow DOM)
│   └── main.js                # scan() / fill() entry points + AI value validation
├── offscreen/                 # plays the "done" sound (WebAudio, no audio files)
├── options/                   # settings page
├── lib/                       # shared settings + theme
├── icons/
├── privacy.html               # privacy policy
├── test/test-form.html        # manual test page
├── store/listing.md           # Chrome Web Store listing text & answers
└── build.ps1                  # packages dist/autofill-by-ai-v<version>.zip
```

### Adding a country
1. Add its dial code, mobile template, time zones and aliases to `COUNTRIES` in `content/phone-rules.js`.
2. Add a name group (`GROUP`) and cities, streets and postal codes (`PLACES`) in `content/fake-data.js`.
3. Add it to the `COUNTRIES` list in `options/options.js`.

## 🔒 Privacy

- No server, no account, no analytics, no tracking.
- API keys are kept in `chrome.storage.local` on your device only.
- With AI turned on, the request contains **only field descriptions** (labels, placeholders and options) plus the page title and domain. It goes straight from your browser to the provider you chose.
- **Never sent:** values already typed into fields, passwords (generated locally), payment fields, cookies, browsing history.

The full policy is in [`privacy.html`](privacy.html).

## 🧪 Development & tests

The extension itself has no build step and no dependencies. Node is used only for tests and packaging.

```bash
npm install          # dev tools only (Playwright)
npm test             # syntax/encoding check + unit tests + e2e tests
npm run test:unit    # fast unit tests (node:test): phone rules, classifier, model filter, prompt
npm run test:e2e     # Playwright: real browser, fixture pages in tests/fixtures/
```

- Locally the e2e tests use your installed Google Chrome. On CI, Playwright installs Chromium.
- GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs everything on every push and pull request, and uploads the built zip as an artifact.
- The `tests/fixtures/csp-strict.html` page is served with `Content-Security-Policy: style-src 'self'`. It checks that the notification still looks right on high-security sites.

## 📦 Build for the Chrome Web Store

```bash
npm run build        # or: node build.mjs   (Windows: .\build.ps1)
```

This creates `dist/autofill-by-ai-v<version>.zip`, which leaves out `test/`, `store/` and the docs. Listing text, permission justifications and data-use answers are in [`store/listing.md`](store/listing.md).

## 🛠️ Permissions

| Permission | Why |
| --- | --- |
| `activeTab` | Access the current tab only when you click the extension or press the shortcut |
| `scripting` | Inject the scan & fill script at that moment |
| `storage` | Save settings and API keys locally |
| `contextMenus` | The "Fill all inputs" page menu item and the Settings / Undo items on the toolbar icon |
| `offscreen` | Play the short "done" sound |
| API hosts of the 12 providers | Talk to the AI provider you selected (only that one is contacted) |

## 🤝 Contributing

Issues and pull requests are welcome. Please keep the extension dependency-free (plain JavaScript, no build step) and run through `test/test-form.html` before opening a PR.
