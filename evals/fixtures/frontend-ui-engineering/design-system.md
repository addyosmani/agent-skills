# Menu component conventions

- Framework: Svelte 5 (runes) with TypeScript.
- Styling: existing `menu-*` utility classes; do not add a styling dependency.
- Public components accept `class` and expose a bindable `ref` (`$bindable(null)`) for DOM element access.
- Components must support keyboard-only and screen-reader users.
- Focus returns to the trigger when a menu closes.
- Escape closes the menu; arrow keys move between enabled items.

The new dropdown should expose a trigger label and an array of actions. Disabled
actions remain visible but cannot receive focus or execute.
