<script setup lang="ts">
import type { WarrantyDto } from '#shared/types/domain'

definePageMeta({ layout: 'dashboard' })
useHead({ title: 'Sửa bảo hành · MyRenewals' })

const id = useRoute().params.id as string
const accountTimezone = useAccountTimezone()
const toast = useToast()
const { data, error, refresh } = await useApiFetch<{ data: WarrantyDto }>(`/api/warranties/${id}`)
const warranty = computed(() => data.value?.data)

async function save(body: Record<string, unknown>) {
  await apiFetch(`/api/warranties/${id}`, { method: 'PATCH', body })
  toast.add({ title: 'Đã lưu thay đổi', color: 'success' })
  await navigateTo(`/warranties/${id}`)
}
</script>

<template>
  <section class="record-form-page" aria-labelledby="warranty-form-title">
    <header class="form-page-header">
      <NuxtLink class="form-back-link" :to="`/warranties/${id}`">← Quay lại chi tiết</NuxtLink>
      <h1 id="warranty-form-title">Sửa bảo hành</h1>
    </header>
    <div v-if="error" role="alert" class="edit-message">
      <p>{{ error.statusCode === 404 ? 'Không tìm thấy bảo hành.' : 'Không tải được bảo hành.' }}</p>
      <UButton v-if="error.statusCode !== 404" variant="outline" @click="() => refresh()">Thử lại</UButton>
    </div>
    <p v-else-if="warranty?.deletedAt" class="edit-message">Bảo hành đã bị xóa. Khôi phục ở trang chi tiết trước khi sửa.</p>
    <WarrantiesForm
      v-else-if="warranty"
      :initial="warranty"
      :account-timezone="accountTimezone"
      submit-label="Lưu thay đổi"
      :cancel-to="`/warranties/${id}`"
      :submit="save"
    />
  </section>
</template>
