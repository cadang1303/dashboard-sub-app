<script setup lang="ts">
import type { ExpenseDto } from '#shared/types/domain'

definePageMeta({ layout: 'dashboard' })
useHead({ title: 'Khoản chi đã xóa · MyRenewals' })
</script>

<template>
  <RecordsDeletedList
    resource="expenses"
    title="Khoản chi đã xóa"
    back-label="Quay lại chi tiêu"
    empty-text="Không có khoản chi nào đã xóa."
    :detail="(item: ExpenseDto) => `Chi ${formatLocalDateTime(item.spentAt)} · ${formatMoney(item.amount, item.currency)}`"
  />
</template>
