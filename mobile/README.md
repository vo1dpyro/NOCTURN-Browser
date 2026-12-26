# NOCTURN Mobile

The Expo app is a separate native mobile browser for Android and iOS. It uses
the platform WebView for pages, with browser tabs, navigation controls, saved
themes, and a NOCTURN Network sign-in preview that does not send or store
credentials.

## Run on a device for development

Install Node.js 22 or newer and npm, then from this directory run:

```sh
npm install
npm start
```

Open the project with Expo Go by scanning the QR code. This runs the app from
your computer; it does not install a standalone app.

## Create installable builds

Installable builds use Expo Application Services (EAS). An Expo account is a
separate login for its cloud build service; it is not your Apple ID. Create a
free Expo account, sign in, and initialize/link this project once:

```sh
npx eas-cli@latest login
npx eas-cli@latest init
```

For a phone-only build, the Expo project is connected to this repository with
`mobile` as its base directory. Open **Workflows** in the Expo project and run
the **iOS preview** workflow after it appears there.

Create an Android APK for direct testing:

```sh
npm run build:android:apk
```

Create an Android App Bundle for Google Play:

```sh
npm run build:android:store
```

Create an iOS device build:

```sh
npm run build:ios
```

For iOS, use your paid Apple Developer account when EAS requests signing
access, and register the iPhone you want to install on so its provisioning
profile includes that device. Then open the completed EAS build's installation
link on that iPhone. Android and iOS builds are created in your EAS account;
this repository does not include prebuilt APK or IPA files.
