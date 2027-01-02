<script setup lang="ts">
/* Opens the import dialog. The icon is Lucide's "upload" in two parts, so that the arrow can leave its tray
   while the dialog is open, and come back when it closes. */
defineProps<{ open: boolean }>()
</script>
<template>
  <button class="subtle import" :class="{ open }" aria-haspopup="dialog" :aria-expanded="open">
    <span class="art" aria-hidden="true"><svg class="lucide" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /></svg><svg class="lucide arrow" viewBox="0 0 24 24"><path d="M12 15V3M7 8l5-5 5 5" /></svg></span>Import
  </button>
</template>
