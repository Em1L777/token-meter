# Gemini Token & Cost Meter `v2.0`

A lightweight, privacy-first browser extension built with **WXT** and **TypeScript** that tracks your real-time token usage, estimated API cost, and real-world equivalents while chatting with **Google Gemini**.

## What's New in v2.0

- **Gemini-First Architecture:** Streamlined exclusively for Google Gemini (`gemini.google.com`) with a cleaner codebase, zero unused host permissions, and an English-first Bento UI.
- **Real-World Cost & Eco Equivalents (Dashboard):** Translates your all-time API spend into progressive, relatable milestones (from espresso shots with a customizable cup price to lunches and subscriptions) alongside an estimated energy & CO₂ footprint.
- **One-Click Report Export (JSON & CSV):** Export your complete usage history and per-message token/cost breakdowns directly from the dashboard in RFC-compliant CSV (Excel/Sheets-ready) or structured JSON formats.

## Features

- **Real-Time Token Counting:** Automatically parses your conversation in `gemini.google.com` and calculates Input and Output tokens as you chat.
- **Cost Estimation:** Estimates session and per-conversation costs based on official Gemini model pricing tiers (with an easy model selector).
- **Clean Bento Dashboard & Floating Widget:** Minimalist on-page counter paired with a full popup dashboard displaying total spend, Input/Output token ratio, message counts, and real-world cost/eco equivalents.
- **Data Portability:** Download timestamped JSON or per-message CSV usage reports in a single click.
- **Persistent Local Sync:** Safely aggregates and stores usage statistics and preferences locally via `chrome.storage` across sessions.
- **100% Local & Private:** Zero external analytics, zero tracking, and no API keys required—all DOM parsing and tokenization happen directly in your browser.

## Tech Stack

- **Framework:** [WXT](https://wxt.dev/) (Web Extension Tools)
- **Language:** TypeScript
- **Testing:** Vitest + Happy DOM
- **Storage:** WebExtensions `storage.local` API

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or pnpm

### Installation & Development

1. Clone the repository:
   ```bash
   git clone [https://github.com/Em1L777/token-meter.git](https://github.com/Em1L777/token-meter.git)
   cd token-meter
2. Install dependencies:
    ```bash
    npm install

3. Start the development server with hot-reload:

    ```bash
    npm run dev

4. Load the unpacked extension in Chrome / Edge / Brave:

Open chrome://extensions/

Enable Developer mode (top right)

Click Load unpacked and select the .output/chrome-mv3-dev directory.

5. Production Build & Tests
Run the unit test suite:
    ```bash
    npm test

6. Create a production bundle:
    ```bash
    npm run build

Disclaimer
Token counts, API costs, and eco/coffee equivalents are client-side approximations based on visible conversation turns and public Gemini API pricing. This project is an independent open-source tool and is not affiliated with Google.