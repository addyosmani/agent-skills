# Svelte 5 & SvelteKit Patterns

Quick reference for building with Svelte 5 (runes), SvelteKit, Tailwind CSS v4, `$env/*` modules, and the Svelte MCP server.

---

## 1. Svelte 5 Runes & Component Idioms

Use Svelte 5 runes exclusively — do not mix in Svelte 4 syntax (`export let`, `$:`, `on:click`, `<slot>`, `createEventDispatcher`).

| Need | Svelte 5 Pattern | Avoid (Svelte 4 / Anti-pattern) |
|---|---|---|
| Local reactive state | `let count = $state(0);` | Un-runed `let count = 0;` in runes mode |
| Large immutable data | `let rows = $state.raw<Row[]>([]);` | Deeply proxying huge read-only arrays with `$state` |
| Computed value | `let total = $derived(items.length);` or `$derived.by(() => ...)` | Syncing derived state inside `$effect` |
| Component props | `let { title, onSave }: Props = $props();` | `export let title;` |
| Two-way binding prop | `let { value = $bindable('') }: Props = $props();` | Mutating non-bindable props |
| DOM / external sync | `$effect(() => { ... return () => cleanup(); });` | `$:` reactive statements; using `$effect` for data derivation |
| Children / composition | `{#snippet header()}...{/snippet}` + `{@render header()}` | `<slot name="header" />` |
| DOM events | `onclick={handleClick}` | `on:click={handleClick}` |
| Shared reactive module | `*.svelte.ts` exporting class/object with `$state` / `$derived` | Legacy `writable()` stores unless interoperating |

```svelte
<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title: string;
    children: Snippet;
    actions?: Snippet;
  }

  let { title, children, actions }: Props = $props();
</script>

<section class="rounded-lg border border-default bg-surface p-4">
  <header class="flex items-center justify-between gap-2">
    <h2 class="text-base font-semibold">{title}</h2>
    {#if actions}
      {@render actions()}
    {/if}
  </header>
  <div class="mt-3">
    {@render children()}
  </div>
</section>
```

---

## 2. SvelteKit Routing, Data Loading & Mutations

- **`+page.server.ts` (`load` & `actions`):** Default for database queries, auth checks, and anything touching private env vars or secrets.
- **`+page.ts` (`load`):** Universal load (runs on server during SSR and in browser on navigation). Never import private secrets here.
- **Form Actions + Progressive Enhancement:** Use `<form method="POST" use:enhance>` for mutations; handle optimistic updates and rollback inside the `enhance` callback or `invalidateAll()`.
- **Error Boundaries:** Put `+error.svelte` next to the route/layout that owns the boundary, and handle unexpected errors in `src/hooks.server.ts` (`handleError`) and `src/hooks.client.ts` (`handleError`).
- **Tailwind CSS v4:** Configure design tokens via `@theme` in CSS rather than legacy `tailwind.config.js`; prefer semantic tokens (`bg-surface`, `text-primary`, `border-default`).

---

## 3. Environment Variables (`src/env.ts` & `$app/env/*`)

SvelteKit's modern pattern declares, types, and validates environment variables in `src/env.ts` using `defineEnvVars` from `@sveltejs/kit/env`, then imports them via `$app/env/private` (server-only) and `$app/env/public` (server & client). Source: `https://svelte.dev/docs/kit/environment-variables`.

### Declare & validate in `src/env.ts`

```ts
// src/env.ts
import { defineEnvVars } from '@sveltejs/kit/env';
import * as v from 'valibot'; // Any Standard Schema validator (Valibot, Zod, etc.)

export const variables = defineEnvVars({
  // Private by default (server-only via $app/env/private)
  DATABASE_URL: {
    schema: v.pipe(v.string(), v.url())
  },
  INTERNAL_API_KEY: {
    schema: v.pipe(v.string(), v.minLength(10))
  },

  // Public (accessible in client & server via $app/env/public)
  PUBLIC_APP_NAME: {
    public: true
  },

  // Public + static (inlined at build time — required for adapter-static / Capacitor bundles)
  PUBLIC_API_BASE_URL: {
    public: true,
    static: true,
    schema: v.pipe(v.string(), v.url())
  }
});
```

### Consume in server & client code

```ts
// Server-only (src/routes/api/tasks/+server.ts or +page.server.ts)
import { DATABASE_URL, INTERNAL_API_KEY } from '$app/env/private';
```

```ts
// Client-safe (src/lib/api.ts or .svelte)
import { PUBLIC_API_BASE_URL } from '$app/env/public';
```

### Rules & Pitfalls

- **Definitions vs. values:** Commit `src/env.ts` (structure, `public`/`static` flags, validation `schema`); keep actual secrets in `.env` / `.env.local` (never committed).
- **Private isolation:** Variables without `public: true` can only be imported from `$app/env/private` in `*.server.ts` / `hooks.server.ts`. SvelteKit blocks importing `$app/env/private` in `.svelte` or universal `+page.ts` files.
- **Never** mark secrets, service-role keys, or private tokens as `public: true`.
- **Capacitor / `adapter-static` caveat:** Static mobile bundles have no SvelteKit runtime server — mark mobile client variables `{ public: true, static: true }` in `src/env.ts` so they are inlined at build time, and keep all private secrets on your backend API.
- **Older SvelteKit 2 projects:** If a repo has not adopted `src/env.ts` yet, match its existing `$env/static/private`, `$env/static/public`, `$env/dynamic/private`, and `$env/dynamic/public` modules rather than mixing styles.
- **Never** use `import.meta.env.VITE_*` when SvelteKit's env modules fit; stick to `src/env.ts` / `$app/env/*` for consistent boundary enforcement.

---

## 4. Svelte MCP Workflow

When the Svelte MCP server is connected in your agent environment, use it as the authoritative source for Svelte 5 and SvelteKit work:

1. **Before writing non-trivial Svelte 5 / SvelteKit code:**
   - Call `list-sections` to discover the exact documentation sections.
   - Call `get-documentation` for the relevant sections (e.g., runes, `$env/*`, form actions, hooks, `adapter-static`) rather than guessing from memory.
2. **After creating or editing `.svelte` or `.svelte.ts` files:**
   - Run `svelte-autofixer` on the component/module code and resolve every reported issue until no errors or warnings remain.
3. **Graceful fallback (when Svelte MCP is not configured):**
   - Check the official docs at `https://svelte.dev/docs/svelte` and `https://svelte.dev/docs/kit`.
   - Run the project's `svelte-check` / type-check command (e.g., `npx svelte-check` or `pnpm check`) and verify against the Svelte 5 rules above.
