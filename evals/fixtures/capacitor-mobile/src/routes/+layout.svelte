<script lang="ts">
  import { bindHardwareBackButton } from '$lib/mobile-nav';

  let { children } = $props();

  $effect(() => {
    bindHardwareBackButton(() => {});
  });
</script>

<div class="flex h-screen flex-col">
  <header class="fixed top-0 inset-x-0 border-b bg-white px-4 py-3">
    FieldOps
  </header>

  <main class="flex-1 overflow-y-auto pt-14 pb-16">
    {@render children()}
  </main>

  <nav class="fixed bottom-0 inset-x-0 border-t bg-white px-4 py-3">
    <a href="/orders">Orders</a>
  </nav>
</div>
