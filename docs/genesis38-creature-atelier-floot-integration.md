# Genesis38 Creature Atelier 0.4.4 — Floot integration R&D

## Source artifact evidence

- User-supplied artifact: `Genesis38 Creature Atelier 0.4.4 APK`
- SHA-256: `d2a0773977c4dc92e5e723aff4e980f01a6d8d36b35657009a0c67d7a498313d`
- APK size: 37,750 bytes
- ZIP entries: 12
- Reusable web assets:
  - `assets/genesis38/index.html`
  - `assets/genesis38/app.js`
  - `assets/genesis38/genesis-registry.json`
  - `assets/genesis38/style.css`
  - `assets/genesis38/service-worker.js`
- Registry: JSON version 1, exactly 38 entries in `pets`, empty `ledger`; first entry is ID `001`, Lûmi. IDs are stable three-digit strings `001`–`038`.
- The APK contains an Android manifest, compiled DEX, and a network security config permitting cleartext loopback domains `127.0.0.1` and `localhost`. Do not copy the APK binary, DEX, signing material, or Android-only configuration into the hosted web app.

## Existing experience represented by the source

The HTML/CSS/JS provides:
- Three-column creature garden, selected creature identity, and specialist constellation.
- Per-creature subagent conversation, with an optional set of 24 specialist agents and unified collaboration.
- Creature care simulation: affection, fullness, care-event count, pet/treat/feed actions, and care log.
- Floating creature tags, specialist roster, local file inbox, and local model endpoint configuration.
- Local-first state using browser `localStorage`; the service worker caches the HTML, CSS, JS, and registry.
- A local inference endpoint defaulting to `http://127.0.0.1:11434/v1/chat/completions`, with a native Android bridge callback. Browser mode requires the local model server to permit the page origin.

The app explicitly frames creatures as software personas, not sentient beings; care is a digital simulation, not animal-care advice; external actions require human approval.

## Floot integration design

Target remains the existing Floot project:
- Project: `ChatGPT Spirit(s) — Workplay Runflow`
- Project ID: `e52b4f1d-098b-4e72-9443-e2c6c8a1192b`
- Preview page observed: `pages/_index`
- Current preview is available in the active ChatGPT app context.
- Previously observed state: unpublished; daily action cap reached. Recheck only after the recorded reset, before any metered Floot action.

### Port in this order

1. **Registry foundation** — import the exact 38-pet JSON as a static Floot asset; validate count, unique IDs, required keys, and preserve names, seed strings, family, icon, traits, specialty, home/world, species, wisdom, and history without normalizing or inventing values.
2. **Creature garden and identity** — adapt the responsive list/detail layout to the existing Floot design system and preserve stable selection.
3. **Care simulation** — implement affection/fullness/event history as clearly labeled local simulation state; make updates reversible and avoid animal-care claims.
4. **Subagent workspace** — preserve each creature's distinct software-persona prompt and specialist roster. Label model output as generated text; do not imply sentience, persistent memory, or actual work unless implemented and consented to.
5. **Unified collaboration** — require explicit selection of specialist agents for each turn; keep it simulation-only until a provider is deliberately configured.
6. **Local file inbox** — allow only supported text formats, show imported filenames and content boundaries, and require user selection before using file contents in prompts.
7. **Local inference** — do not assume browser preview can reach a device loopback endpoint. Keep model connection optional, show disconnected state, and add no cloud credential or external provider by default.
8. **Floating tags / PWA cache** — floating UI can be adapted for browser viewport only; native Android overlay permissions and background services are separate work and are not implied by the Floot web app.

## Validation gates

- JSON parses; 38 entries; all IDs unique and stable; required fields present.
- No registry entries are silently dropped or duplicated.
- Keyboard-accessible creature selection, chat compose, care controls, dialogs, and file import.
- Responsive layout at narrow mobile widths; reduced-motion support.
- Empty, offline, malformed-file, local-model-disconnected, and storage-quota states are handled.
- No secrets, signing assets, privileged Android permissions, or unexpected network calls enter Floot source.
- Consent and human approval remain explicit for memory use, file ingestion, providers, sharing, and external actions.

## Re-entry and release evidence

The Floot daily action cap blocks hosted edits/build/publish until a fresh Floot response confirms reset. At re-entry:
1. Confirm the cap cleared and re-read only the target page plus direct dependencies.
2. Create a checkpoint, then apply the registry and shell in one small batch.
3. Preview and validate before adding care/subagent features in a second batch.
4. Check publish state and native-build allowance separately.
5. Publish only after user review and explicit confirmation; a GitHub commit or CI pass is not evidence of a Floot edit, preview deployment, or production publication.

## Scope boundaries

- Preserve GitHub `main`; this note is R&D only.
- Keep the existing Floot project authoritative; do not create a duplicate project.
- Do not modify iOS/TestFlight.
- Do not activate providers, request secrets in chat, upgrade plans, or incur charges.
- Do not claim the APK has been integrated into Floot until the hosted source and preview prove it.
