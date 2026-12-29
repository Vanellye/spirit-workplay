# Spirit Workplay Android

Standalone Android APK mirror of the repository's **Spirit(s) Workplay Runflow — Innovation Core**. The canonical web prototype is `/index.html`; the APK bundles that same interface as `app/src/main/assets/index.html` and opens it in a local WebView.

## Build

```sh
gradle -p android-app --no-daemon :app:assembleDebug
```

Artifact: `android-app/app/build/outputs/apk/debug/app-debug.apk`.

- Application ID: `com.vanellye.spiritworkplay`
- Minimum Android: 8.0 / API 26
- Target SDK: 35
- Version: 0.1.0 (debug R&D)
- No network permission, credentials, provider API calls, or background executor.
- Work rounds remain local simulations. The UI's authorization boundary is preserved.
- Bundled provider registry and independent Standalone/AshShow settings are read-only snapshots. Refresh them from the repository sources when those files change.

## Mirror fidelity boundary

This APK mirrors the checked-in Innovation Core prototype, not a verified pixel-for-pixel capture of the current Floot preview. Floot's daily action cap currently prevents inspection of the latest hosted source. Reconcile against the live preview after Floot access resets, then update the canonical HTML and refresh this bundled copy. The APK is standalone and offline; it does not embed the preview's temporary access token or claim live cloud synchronization.

## Safety and release

The debug APK is for R&D/device testing, not a production-signed release. No main merge, store upload, or publication is performed by this workflow.
