# NOCTURN Mobile

The Expo app is a separate native mobile browser for Android and iOS. It uses
the platform WebView for pages, with browser tabs, navigation controls, saved
themes, and NOCTURN Network email/password sign-in with profile and optional
theme synchronization through Supabase.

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

### Build from GitHub on a phone

The repository includes a manually triggered GitHub Actions workflow, so a
local Node.js terminal is not required:

1. Create an Expo access token in your Expo account and add it as a repository
   secret named `EXPO_TOKEN` under **Settings → Secrets and variables →
   Actions**. Never commit the token.
2. Make sure the EAS project has Apple signing credentials and your iPhone is
   registered for internal distribution.
3. In the repository's **Actions** tab, run **iOS EAS preview**.

The workflow submits the `preview` profile to EAS. After the cloud build
finishes, use its EAS build link to install the app. If signing credentials
have not been configured for EAS yet, they must be set up before the workflow
can complete.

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
