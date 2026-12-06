<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  interface Props extends HTMLButtonAttributes {
    ref?: HTMLButtonElement | null;
    children?: Snippet;
  }

  let { class: className = '', ref = $bindable(null), children, ...rest }: Props = $props();
</script>

<button bind:this={ref} class={`button ${className}`.trim()} {...rest}>
  {@render children?.()}
</button>
