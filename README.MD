# Gemini Token & Cost Meter

A lightweight, privacy-first browser extension built with **WXT** and **TypeScript** that tracks your real-time token usage and estimated API cost while chatting with **Google Gemini**.

## Features

- **Real-Time Token Counting:** Automatically parses your conversation in `gemini.google.com` and calculates Input and Output tokens as you chat.
- **Cost Estimation:** Estimates session and per-conversation costs based on official Gemini model pricing tiers (with an easy model selector).
- **Clean Bento Dashboard:** Minimalist floating widget and popup dashboard displaying total spend, Input/Output token ratio, and message counts.
- **Persistent Local Sync:** Safely aggregates and stores usage statistics locally via `chrome.storage` across sessions.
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
   git clone https://github.com/Em1L777/token-meter.git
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

