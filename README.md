<p align="center">
  <img src="icons/icon128.png" width="96" height="96" alt="AutoFill By AI logo" />
</p>

<h1 align="center">AutoFill By AI</h1>

<p align="center">
  Fill any web form in one click with realistic data: names, emails, phone numbers and addresses.<br/>
  Uses your own <b>OpenAI</b>, <b>Anthropic (Claude)</b> or <b>Google Gemini</b> API key, and still works with no key at all.
</p>

<p align="center">
  <img alt="Manifest V3" src="https://img.shields.io/badge/Chrome-Manifest%20V3-4f46e5?logo=googlechrome&logoColor=white" />
  <img alt="Vanilla JS" src="https://img.shields.io/badge/JavaScript-no%20build%20step-f7df1e?logo=javascript&logoColor=black" />
  <img alt="Version" src="https://img.shields.io/badge/version-1.0.0-7c3aed" />
  <img alt="Privacy" src="https://img.shields.io/badge/tracking-none-16a34a" />
</p>

---

## ✨ Features

- **One-click fill**: click the toolbar icon (or press <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>F</kbd>) and every empty field on the page gets filled.
- **Reads each field**: works out what a field wants from its label, placeholder, helper text, `name`, `autocomplete` and ARIA attributes.
- **One consistent person**: the same name in every name field, an email built from that name (`rahim.uddin92@gmail.com`), and a city, state and postal code that belong together.
- **Country-aware**: detects the country from the page (a `+880` placeholder, a country drop-down, the page language, the domain or your time zone) and uses that country's phone and address formats. For example, Bangladeshi mobile numbers are always 11 digits (`01XXXXXXXXX`). 35 countries are built in.
- **Follows field rules**: `maxlength`, `pattern`, `min`/`max`, date and time formats, and the real options of drop-downs and radio groups.
- **Works with frameworks**: React, Vue and Angular forms see the new values, as do custom radio buttons, checkboxes and `contenteditable` editors.
- **Choose your AI**: pick a provider, paste a key, click **Load models**, and choose any model your key can use.
- **Works without AI**: a built-in generator fills the form when there's no key, and fills any field the AI got wrong.
- **Undo**: puts back what was in each field before the fill.

## 🧩 Supported field types

| Type | Examples |
| --- | --- |
| Text inputs | name, email, phone, username, password, URL, number, date/time, color |
| Choices | `<select>` (single & multiple), radio groups, checkboxes (accepts terms and conditions, skips newsletter sign-ups) |
| Long text | `<textarea>`, `contenteditable` rich-text editors |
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

1. **Provider**: choose *OpenAI (ChatGPT)*, *Anthropic (Claude)* or *Google Gemini*.
2. **API key**: paste your key. Get one from the [OpenAI](https://platform.openai.com/api-keys), [Anthropic](https://console.anthropic.com/settings/keys) or [Google AI Studio](https://aistudio.google.com/app/apikey) dashboard.
3. Click **Load models**, choose a model from the list, then click **Save** (and optionally **Test connection**).
4. **Preferences**: set a fixed country or leave it on auto-detect, and choose whether to fill only empty fields, highlight filled fields, or skip password fields.

> No key? Skip setup. The extension fills forms with its built-in realistic data generator.

## 🧪 Try it

Open [`test/test-form.html`](test/test-form.html) in Chrome. You first need to turn on **Allow access to file URLs** in the extension's details page. Click **Fill this page**, then **Submit** on the test page. The test page shows every value and checks a few of them: an 11-digit BD phone number, a Gmail address, matching email and password confirmation fields, and an empty card field.

## 🏗️ How it works

```
Popup button / Alt+Shift+F
        │
        ▼
background/service-worker.js
  1. injects content/*.js into the active tab (activeTab + scripting)
  2. scan()  → field descriptions + detected country
  3. one AI request for all fields → JSON values
  4. fill()  → validates every value, fills gaps locally, fires input/change events
```

```
├── manifest.json
├── background/
│   ├── service-worker.js      # message router, fill orchestration, keyboard shortcut
│   ├── prompt.js              # AI prompt + JSON response parsing
│   └── providers/             # openai.js · anthropic.js · gemini.js (listModels + generate)
├── content/
│   ├── scanner.js             # finds fields, extracts labels/help text/constraints
│   ├── locale.js              # country detection
│   ├── phone-rules.js         # dial codes & mobile formats for 35 countries
│   ├── fake-data.js           # field classifier + realistic local data generator
│   ├── filler.js              # framework-safe value setting, highlight, undo
│   └── main.js                # scan() / fill() entry points + AI value validation
├── popup/                     # toolbar popup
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

## 📦 Build for the Chrome Web Store

```powershell
powershell -ExecutionPolicy Bypass -File .\build.ps1
```

This creates `dist/autofill-by-ai-v<version>.zip`, which leaves out `test/`, `store/` and the docs. Listing text, permission justifications and data-use answers are in [`store/listing.md`](store/listing.md).

## 🛠️ Permissions

| Permission | Why |
| --- | --- |
| `activeTab` | Access the current tab only when you click the extension or press the shortcut |
| `scripting` | Inject the scan & fill script at that moment |
| `storage` | Save settings and API keys locally |
| `api.openai.com`, `api.anthropic.com`, `generativelanguage.googleapis.com` | Talk to the AI provider you selected |

## 🤝 Contributing

Issues and pull requests are welcome. Please keep the extension dependency-free (plain JavaScript, no build step) and run through `test/test-form.html` before opening a PR.
