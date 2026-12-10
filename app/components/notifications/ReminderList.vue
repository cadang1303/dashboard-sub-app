<script setup lang="ts">
import type { ReminderDto } from '#shared/types/domain'

// In-app only: reminders are computed on read; email/push are deferred.
const { data } = await useApiFetch<{ data: ReminderDto[] }>('/api/notifications', { key: 'notifications' })
const reminders = computed(() => data.value?.data ?? [])
const previewSize = 5
</script>

<template>
  <UAlert
    v-if="reminders.length"
    color="info"
    variant="subtle"
    icon="i-lucide-bell"
    :title="`${reminders.length} nhắc gia hạn`"
    class="detail-banner"
    role="status"
  >
    <template #description>
      <ul class="reminder-list">
        <li v-for="item in reminders.slice(0, previewSize)" :key="item.subscriptionId">
          <NuxtLink :to="`/subscriptions/${item.subscriptionId}`">{{ item.name }}</NuxtLink>
          · {{ formatMoney(item.amount, item.currency) }} ·
          {{ item.overdue ? 'quá hạn từ' : 'đến hạn' }} {{ formatLocalDateTime(item.nextBillingDate) }}
        </li>
      </ul>
      <NuxtLink v-if="reminders.length > previewSize" to="/upcoming" class="text-link">Xem tất cả</NuxtLink>
    </template>
  </UAlert>
</template>
