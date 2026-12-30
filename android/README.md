# Dingle Craft (Build X) — Android APK Wrapper

This folder contains the native Android WebView wrapper for Dingle Craft (Build X), including:

- Fullscreen hardware-accelerated landscape WebView loading the bundled single-file game (`DingleCraft-Compiled.html`).
- A dedicated **☁ Cloud Servers** floating button with an **email login gate** that connects players directly to the live cloud multiplayer server (`https://ais-pre-skcdbaddyysm3vcg2mss2j-394409477966.us-west2.run.app`).
- An **Offline Mode** switch inside the same dialog to return to the embedded single-file game at any time.

## Automatic GitHub Releases (Recommended)

After pushing this repository to GitHub, the included workflow [`.github/workflows/build-apks.yml`](../.github/workflows/build-apks.yml) automatically builds and publishes **3 versioned APK releases** (oldest to latest):

- `v1.0.0` (`DingleCraft-v1.0.0.apk`)
- `v1.1.0` (`DingleCraft-v1.1.0.apk`)
- `v1.2.0` (`DingleCraft-v1.2.0.apk`)

You can also trigger it manually under **Actions → Build & Release Android APKs → Run workflow**.

## Build Locally with Android Studio or Gradle

1. Copy the latest compiled game into Android assets:
   ```bash
   mkdir -p android/app/src/main/assets
   cp DingleCraft-Compiled.html android/app/src/main/assets/index.html
   ```
2. Open `android/` in Android Studio (or run Gradle with JDK 17 & Android SDK 34):
   ```bash
   cd android
   gradle assembleRelease -PappVersionCode=120 -PappVersionName=1.2.0
   ```
3. The built APK will be at `android/app/build/outputs/apk/release/app-release.apk`.
