<script setup lang="ts">
defineProps<{ status: string }>()
</script>

<template>
  <span :class="['status-chip', `status-${status.toLowerCase()}`]">
    <span class="status-shape" aria-hidden="true" />
    {{ subscriptionStatusLabels[status] ?? status }}
  </span>
</template>
