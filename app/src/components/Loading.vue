<script setup lang="ts">
import Icon from './Icon'
defineProps<{ slow: boolean; error: string; lines?: number }>()
defineEmits<{ retry: [] }>()
</script>
<template>
  <div v-if="error" class="trouble" role="alert"><p>{{ error }}</p><button class="subtle" @click="$emit('retry')"><Icon name="refresh-cw" />Retry</button></div>
  <div v-else-if="slow" class="bones" role="status" aria-label="Loading"><q-skeleton v-for="n in lines ?? 5" :key="n" type="text" animation="fade" :width="`${[92, 70, 84, 58, 76][n % 5]}%`" /></div>
</template>
