# 🌌 Vo1dpyros NOCTURN

**NOCTURN** is an independent browser for desktop and mobile. The desktop app
uses Electron with isolated page contents, multi-tab browsing, and Discord
Rich Presence; the native mobile app is built with Expo and React Native.

## Run from source

For desktop development, install Node.js 22 or newer and npm, then run:

```sh
npm install
npm start
```

These commands run the source in Electron; they do not create a packaged installer.

Use the address bar to enter a URL or search term. Tabs have independent page state and history; shortcuts include `Ctrl/Cmd+L` (address bar), `Ctrl/Cmd+T` (new tab), `Ctrl/Cmd+W` (close tab), and `Ctrl/Cmd+R` (reload).

New tabs keep the `nocturn://newtab` address and include a centered web-search field. Opening `nocturnnetwork.dev` inside NOCTURN Browser shows the Network search landing; other browsers continue to show the regular Network hub.

Open **Settings** from the toolbar or enter `nocturn://settings` to choose among themes. Your theme is saved locally and also colors NOCTURN's built-in home and new-tab pages. The NOCTURN Network panel supports Supabase email/password sign-in, account creation, handle updates, and optional cross-app theme sync. It uses the public publishable key in `mobile/auth-config.js`; never put a Supabase service-role key in the browser.

Network profile sync expects a `public.profiles` table with `id` referencing `auth.users`, `handle`, `theme_preset`, and `updated_at` columns. Enable row-level security and restrict profile reads/inserts/updates to `auth.uid() = id`; make `handle` unique if handles should be claimed once. Email confirmation behavior follows the Supabase project's Auth settings.

## iOS and Android

A separate Expo/React Native browser app is available in [`mobile/`](mobile/),
using the native platform WebView with tabs, navigation controls, and locally
saved themes. To run it during development, install Node.js 22 or newer and
npm, then run `cd mobile && npm install && npm start` and open it with Expo Go.
This is a development session, not a standalone installation.

To create installable Android APK or iOS builds, follow the
[mobile build instructions](mobile/README.md). Those builds require an Expo
account and EAS setup; iOS device builds also require Apple signing. There are
no prebuilt mobile downloads in this repository yet.

## Discord Rich Presence

Discord Rich Presence uses the NOCTURN application by default; Discord's desktop client must be running. Presence reports NOCTURN and the number of open tabs, but does not share visited URLs or page titles. The application ID is public and safe to include in the client. Never put the Discord client secret in this app.

To use a different Discord application when developing a fork, set `NOCTURN_DISCORD_CLIENT_ID` before starting NOCTURN. On macOS or Linux:

```sh
NOCTURN_DISCORD_CLIENT_ID=your_application_id npm start
```

In PowerShell:

```powershell
$env:NOCTURN_DISCORD_CLIENT_ID = "your_application_id"
npm start
```

## Development

Run the navigation tests with `npm test`. The browser chrome runs in a context-isolated Electron window; every tab's web content runs in its own sandboxed `WebContentsView`.
