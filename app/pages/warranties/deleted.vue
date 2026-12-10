<script setup lang="ts">
import type { WarrantyDto } from '#shared/types/domain'

definePageMeta({ layout: 'dashboard' })
useHead({ title: 'Bảo hành đã xóa · MyRenewals' })
</script>

<template>
  <RecordsDeletedList
    resource="warranties"
    sort-by="name"
    title="Bảo hành đã xóa"
    back-label="Quay lại bảo hành"
    empty-text="Không có bảo hành nào đã xóa."
  >
    <template #detail="{ item }">{{ `Hết bảo hành ${formatLocalDateTime((item as WarrantyDto).warrantyEndsAt)} · ` }}</template>
  </RecordsDeletedList>
</template>
