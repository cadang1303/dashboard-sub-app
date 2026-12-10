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
  >
    <template #detail="{ item }">{{ `Chi ${formatLocalDateTime((item as ExpenseDto).spentAt)} · ${formatMoney((item as ExpenseDto).amount, (item as ExpenseDto).currency)} · ` }}</template>
  </RecordsDeletedList>
</template>
