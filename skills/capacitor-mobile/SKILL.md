---
name: capacitor-mobile
description: Builds, debugs, and ships Capacitor native app wrappers (iOS and Android) around SvelteKit/web frontends. Use when configuring Capacitor with adapter-static, handling native safe areas and status bars inside the WebView, wiring native plugins, debugging WKWebView or Android WebView issues, or preparing App Store and Play Store releases. Not for general responsive web layout.
---

# Capacitor Mobile Engineering

## Overview

Ship reliable iOS and Android apps with Capacitor wrapping a SvelteKit web app. Web code running inside WKWebView (iOS) and Android WebView has different networking, routing, viewport, lifecycle, and environment-variable constraints than a desktop browser — handle them explicitly instead of treating mobile as "just a small viewport."

## When to Use

- Configuring a SvelteKit project for Capacitor (`adapter-static`, `capacitor.config.ts`, native projects)
- Integrating native Capacitor plugins (app lifecycle, status bar, keyboard, storage, camera, push, haptics)
- Fixing mobile WebView issues (safe areas, `100dvh`, keyboard overlap, CORS, back-button navigation)
- Debugging on Android WebView or iOS WKWebView
- Preparing iOS / Android builds and store releases

**NOT for:**
- Pure desktop/web-only features with no mobile wrapper impact (use `frontend-ui-engineering`)
- Backend API design (use `api-and-interface-design`)

## Verify With What the Project Has

Run the project's own build, type-check, and sync commands (`svelte-check`, `vite build`, `npx cap sync`). Don't install native SDKs or run store uploads automatically; report any device/simulator checks you couldn't execute locally.

## Process

### Step 1: Lock Down the SvelteKit + Capacitor Boundary

Capacitor serves static assets locally from `capacitor://localhost` (iOS) or `https://localhost` (Android) — there is no Node/SSR server inside the app bundle.

1. **Use `@sveltejs/adapter-static`** with an SPA fallback (`fallback: 'index.html'`) and set `export const ssr = false;` in the root `+layout.ts` (or per-target build config).
2. **Declare client env vars `{ public: true, static: true }` in `src/env.ts`** and import from `$app/env/public` (or `$env/static/public` in older SvelteKit 2 setups). Dynamic and private server env vars are unavailable in static mobile bundles. See `references/shared/sveltekit-patterns.md`.
3. **Never use relative `/api/...` URLs** without a configured `PUBLIC_API_BASE_URL` — relative paths resolve against `capacitor://localhost` and fail on device.
4. **Configure CORS on your backend** to allow `capacitor://localhost` (iOS) and `https://localhost` (Android), or use Capacitor's native HTTP plugin when required.

```ts
// src/lib/api.ts (PUBLIC_API_BASE_URL declared `{ public: true, static: true }` in src/env.ts)
import { PUBLIC_API_BASE_URL } from '$app/env/public';

export async function apiFetch(path: string, init?: RequestInit) {
  return fetch(`${PUBLIC_API_BASE_URL}${path}`, {
    ...init,
    credentials: 'include'
  });
}
```

### Step 2: Handle Mobile Viewport, Safe Areas & Input Ergonomics

1. **Viewport meta:** Include `viewport-fit=cover` in `src/app.html` so safe-area insets are exposed.
2. **Safe-area insets:** Apply `env(safe-area-inset-top)`, `env(safe-area-inset-bottom)`, `env(safe-area-inset-left)`, and `env(safe-area-inset-right)` to fixed headers, bottom nav bars, and drawers.
3. **Dynamic viewport height:** Prefer `min-h-dvh` / `h-dvh` over `100vh` to avoid iOS/Android address-bar and keyboard jumps.
4. **Touch targets & gestures:** Keep interactive targets ≥ 44×44px, disable unwanted double-tap zoom where appropriate, and avoid hover-only interactions.
5. **Keyboard behavior:** Test forms with the on-screen keyboard open; ensure submit buttons and focused inputs remain scrolled into view.

### Step 3: Gate Native Plugins & Handle Lifecycle

Always guard native plugin calls so the same SvelteKit app still works cleanly in a regular browser during development and web builds:

```ts
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';

export function registerMobileBackButton(onBack: () => void) {
  if (!Capacitor.isNativePlatform()) return () => {};

  const listener = App.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) {
      window.history.back();
    } else {
      onBack();
    }
  });

  return () => {
    listener.then((handle) => handle.remove());
  };
}
```

- Handle Android hardware `backButton` explicitly so users aren't unexpectedly kicked out of the app.
- Clean up `App.addListener(...)` registrations inside `$effect` cleanup functions to prevent listener leaks.
- Use `@capacitor/preferences` (or a dedicated secure-storage plugin for sensitive tokens) instead of assuming `localStorage` survives OS storage pressure.

### Step 4: Build, Sync & Debug in Real WebViews

1. **Build & sync:** Run the web build (`npm run build` / `pnpm build`) followed by `npx cap sync` before testing native changes. Never edit generated files inside `android/app/src/main/assets/public` or `ios/App/App/public` directly.
2. **Android WebView debugging:** Open `chrome://inspect/#devices` on desktop Chrome with USB debugging enabled.
3. **iOS WKWebView debugging:** Use Safari → Develop → [Device / Simulator] to inspect console logs, network requests, and layout.
4. **Check console & network for WebView-specific errors:** Mixed content, CORS rejections from `capacitor://localhost`, cookie `SameSite` / third-party cookie blocking in WKWebView, and unhandled promise rejections.

### Step 5: Release Readiness Checks

- Increment native version codes/numbers (`versionCode`/`versionName` in Android, `CFBundleVersion`/`CFBundleShortVersionString` in iOS).
- Confirm `capacitor.config.ts` does **not** ship a dev `server.url` (live-reload URL) in production builds.
- Confirm debug flags and verbose native logging are disabled.
- Verify offline / poor-network UX (graceful error state and retry, no blank white screen).

## See Also

- `references/shared/sveltekit-patterns.md` — Svelte 5 runes, `src/env.ts` & `$app/env/*` rules, and Svelte MCP workflow
- `skills/frontend-ui-engineering/SKILL.md` — Component architecture, accessibility, and Tailwind v4 styling
- `skills/browser-testing-with-devtools/SKILL.md` — Browser and WebView inspection workflows

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "It works in Chrome responsive mode, so it works on mobile" | Desktop DevTools does not emulate WKWebView cookie rules, `capacitor://localhost` CORS, safe-area insets, or on-screen keyboard resizing. |
| "I'll just use dynamic env vars so I can change config later" | Static Capacitor bundles have no SvelteKit server runtime; client env vars must be `{ public: true, static: true }` in `src/env.ts` (or `$env/static/public`) to be inlined at build time. |
| "I'll edit the built HTML inside `android/` or `ios/` directly" | `npx cap sync` overwrites `public/` on the next build, silently wiping direct edits. |
| "I don't need `isNativePlatform()` guards; this is a mobile app" | Unguarded plugin calls break browser dev mode, Playwright E2E tests, and SSR/static builds. |
| "Relative `/api` paths work in dev" | In dev Vite proxies `/api`; on device, relative paths hit `capacitor://localhost/api` and fail. |

## Red Flags

- `capacitor.config.ts` committed with a hardcoded local `server.url` (`http://192.168...`)
- Relative `/api/...` fetches without `PUBLIC_API_BASE_URL`
- Dynamic (non-`static: true`) or `$app/env/private` env vars imported in Capacitor-bundled routes
- Fixed headers/footers missing `env(safe-area-inset-*)`
- Capacitor `App.addListener` calls without cleanup inside `$effect`
- Hover-only UI controls with no tap equivalent

## Verification

After making Capacitor mobile changes, verify with real command output and report any device checks not run:

- [ ] Web build succeeds with `adapter-static` and `svelte-check` passes
- [ ] `npx cap sync` completes cleanly (when native platforms are present in the repo)
- [ ] No `server.url` dev override left in `capacitor.config.ts`
- [ ] All native plugin calls are guarded with `Capacitor.isNativePlatform()` and cleaned up on unmount
- [ ] Safe-area insets, `dvh` layout, and keyboard behavior verified on mobile viewport/device
- [ ] Network requests use `PUBLIC_API_BASE_URL` (declared `{ public: true, static: true }` in `src/env.ts` and imported from `$app/env/public`) and pass CORS
