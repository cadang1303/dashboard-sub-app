<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })
useHead({ title: 'Gói đã xóa · MyRenewals' })
</script>

<template>
  <RecordsDeletedList
    resource="subscriptions"
    sort-by="name"
    title="Gói định kỳ đã xóa"
    back-label="Quay lại gói định kỳ"
    empty-text="Không có gói định kỳ nào đã xóa."
  />
</template>
