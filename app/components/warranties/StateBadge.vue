<script setup lang="ts">
const props = defineProps<{ state: string }>()
// Reuses the shared status chip colours: green ok, amber soon/today, red expired.
const tone = computed(() => ({ UNDER_WARRANTY: 'active', EXPIRING_SOON: 'paused', EXPIRES_TODAY: 'paused', EXPIRED: 'cancelled' }[props.state] ?? 'paused'))
</script>

<template>
  <span :class="['status-chip', `status-${tone}`]">
    <span class="status-shape" aria-hidden="true" />
    {{ warrantyStateLabels[state] ?? state }}
  </span>
</template>
