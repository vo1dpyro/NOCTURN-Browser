# 🌌 Vo1dpyros NOCTURN

**NOCTURN** is an independent desktop browser built with Electron, with a dark purple interface, isolated page contents, multi-tab browsing, and optional Discord Rich Presence.

## Run from source

Requirements: Node.js 22 or newer and npm.

```sh
npm install
npm start
```

Use the address bar to enter a URL or search term. Tabs have independent page state and history; shortcuts include `Ctrl/Cmd+L` (address bar), `Ctrl/Cmd+T` (new tab), `Ctrl/Cmd+W` (close tab), and `Ctrl/Cmd+R` (reload).

## Discord Rich Presence

Create a Discord application and set its application ID in `NOCTURN_DISCORD_CLIENT_ID` before starting NOCTURN. Discord's desktop client must be running. Rich Presence reports NOCTURN and the number of open tabs; it does not share visited URLs or page titles. If the variable is unset, Discord integration remains off.

On macOS or Linux, start it with:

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
