<script setup lang="ts">
import type { WarrantyDto } from '#shared/types/domain'

definePageMeta({ layout: 'dashboard' })
useHead({ title: 'Thêm bảo hành · MyRenewals' })

const accountTimezone = useAccountTimezone()
const toast = useToast()

async function create(body: Record<string, unknown>) {
  const { data } = await apiFetch<{ data: WarrantyDto }>('/api/warranties', { method: 'POST', body })
  toast.add({ title: 'Đã thêm bảo hành', description: data.name, color: 'success' })
  await navigateTo(`/warranties/${data.id}`)
}
</script>

<template>
  <section class="record-form-page" aria-labelledby="warranty-form-title">
    <header class="form-page-header">
      <div>
        <NuxtLink class="form-back-link" to="/warranties">← Quay lại bảo hành</NuxtLink>
        <h1 id="warranty-form-title">Thêm bảo hành</h1>
        <p class="subhead">Ghi lại tài sản, ngày mua và ngày hết bảo hành.</p>
      </div>
    </header>
    <WarrantiesForm :account-timezone="accountTimezone" submit-label="Lưu bảo hành" cancel-to="/warranties" :submit="create" />
  </section>
</template>
