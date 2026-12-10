<script setup lang="ts">
import type { SubscriptionDto } from '#shared/types/domain'

definePageMeta({ layout: 'dashboard' })
useHead({ title: 'Sửa gói định kỳ · MyRenewals' })

const id = useRoute().params.id as string
const accountTimezone = useAccountTimezone()
const toast = useToast()
const { data, error, refresh } = await useApiFetch<{ data: SubscriptionDto }>(`/api/subscriptions/${id}`)
const subscription = computed(() => data.value?.data)

const capConfirm = useTemplateRef('capConfirm')

async function save(body: Record<string, unknown>) {
  const { amount, currency, billingCycle, status } = body
  if (!(await capConfirm.value!.confirm({ kind: 'subscription', id, amount, currency, billingCycle, status }))) return
  await apiFetch(`/api/subscriptions/${id}`, { method: 'PATCH', body })
  toast.add({ title: 'Đã lưu thay đổi', color: 'success' })
  await capConfirm.value!.notifyAfterSave()
  await navigateTo(`/subscriptions/${id}`)
}
</script>

<template>
  <section class="record-form-page" aria-labelledby="subscription-form-title">
    <header class="form-page-header">
      <NuxtLink class="form-back-link" :to="`/subscriptions/${id}`">← Quay lại chi tiết</NuxtLink>
      <h1 id="subscription-form-title">Sửa gói định kỳ</h1>
    </header>
    <div v-if="error" role="alert" class="edit-message">
      <p>{{ error.statusCode === 404 ? 'Không tìm thấy gói định kỳ.' : 'Không tải được gói định kỳ.' }}</p>
      <UButton v-if="error.statusCode !== 404" variant="outline" @click="() => refresh()">Thử lại</UButton>
    </div>
    <p v-else-if="subscription?.deletedAt" class="edit-message">Gói định kỳ đã bị xóa. Khôi phục ở trang chi tiết trước khi sửa.</p>
    <SubscriptionsForm
      v-else-if="subscription"
      :initial="subscription"
      :account-timezone="accountTimezone"
      submit-label="Lưu thay đổi"
      :cancel-to="`/subscriptions/${id}`"
      :submit="save"
    />
    <BudgetCapConfirm ref="capConfirm" />
  </section>
</template>
