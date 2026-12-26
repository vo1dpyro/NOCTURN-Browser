# 🌌 Vo1dpyros NOCTURN

**NOCTURN** is an independent desktop browser built with Electron, with a dark purple interface, isolated page contents, multi-tab browsing, and Discord Rich Presence.

## Run from source

For desktop development, install Node.js 22 or newer and npm, then run:

```sh
npm install
npm start
```

These commands run the source in Electron; they do not create a packaged installer.

Use the address bar to enter a URL or search term. Tabs have independent page state and history; shortcuts include `Ctrl/Cmd+L` (address bar), `Ctrl/Cmd+T` (new tab), `Ctrl/Cmd+W` (close tab), and `Ctrl/Cmd+R` (reload).

Open **Settings** from the toolbar or enter `nocturn://settings` to choose among six themes. Your theme is saved locally and also colors NOCTURN's built-in home and new-tab pages. The NOCTURN Network sign-in is a nonfunctional preview; it does not send or store credentials and is not connected to any API.

## iOS and Android

NOCTURN does not currently have iOS or Android app builds, so there is no mobile installation method or app-store download yet. The desktop Electron interface adapts its layout to narrow and short windows, but responsive styling alone does not make it installable as a phone app.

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
