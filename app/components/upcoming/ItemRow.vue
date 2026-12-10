<script setup lang="ts">
import type { UpcomingItemDto } from '#shared/types/domain'

const props = defineProps<{ item: UpcomingItemDto, accountTimezone: string, accountCurrency: string, highlight?: string }>()
const link = computed(() => `/${props.item.type === 'subscription' ? 'subscriptions' : 'warranties'}/${props.item.id}`)
// computed so a reused row (same key, new data after refresh) shows the new date.
const when = computed(() => {
  const [date = '', time = '00:00'] = props.item.at.split('T')
  const [, month, day] = date.split('-')
  return { day: Number(day), month: Number(month), time: time.slice(0, 5) }
})
</script>

<template>
  <NuxtLink class="renewal-row" :to="link">
    <span class="renewal-date">
      <small v-if="highlight" class="next-marker">{{ highlight }}</small>
      <strong>{{ when.day }} thg {{ when.month }}</strong>
      <span>{{ when.time }}</span>
      <small>{{ item.timezone }}</small>
    </span>
    <span class="renewal-detail">
      <strong class="renewal-name">{{ item.name }}</strong>
      <span>
        {{ item.type === 'subscription' ? 'Gói định kỳ' : 'Bảo hành' }} · {{ dueStateLabels[item.state] ?? item.state }}
        <template v-if="item.amount && item.currency">{{ ` · ${formatMoney(item.amount, item.currency)}` }}{{ item.billingCycle ? ` ${billingCycleLabels[item.billingCycle]?.toLowerCase()}` : '' }}</template>
      </span>
      <small v-if="item.converted">1 {{ item.currency }} = {{ item.converted.rate }} {{ item.converted.currency }} · cập nhật {{ formatInstant(item.converted.observedAt, accountTimezone) }}</small>
      <small v-else-if="item.amount && item.currency && item.currency !== accountCurrency">Chưa có tỷ giá {{ item.currency }} → {{ accountCurrency }}; chưa tính vào tổng quy đổi.</small>
    </span>
    <span v-if="item.converted" class="renewal-price">{{ formatMoney(item.converted.amount, item.converted.currency) }}<small>Quy đổi</small></span>
    <span v-else-if="item.amount && item.currency" class="renewal-price">{{ formatMoney(item.amount, item.currency) }}<small>Số tiền gốc</small></span>
  </NuxtLink>
</template>
