<script setup lang="ts">
import type { SubscriptionDto } from '#shared/types/domain'

definePageMeta({ layout: 'dashboard' })
useHead({ title: 'Thêm gói định kỳ · MyRenewals' })

const accountTimezone = useAccountTimezone()
const toast = useToast()

const capConfirm = useTemplateRef('capConfirm')

async function create(body: Record<string, unknown>) {
  const { amount, currency, billingCycle, status } = body
  if (!(await capConfirm.value!.confirm({ kind: 'subscription', amount, currency, billingCycle, status }))) return
  const { data } = await apiFetch<{ data: SubscriptionDto }>('/api/subscriptions', { method: 'POST', body })
  toast.add({ title: 'Đã thêm gói định kỳ', description: data.name, color: 'success' })
  await capConfirm.value!.notifyAfterSave()
  await navigateTo(`/subscriptions/${data.id}`)
}
</script>

<template>
  <section class="record-form-page" aria-labelledby="subscription-form-title">
    <header class="form-page-header">
      <div>
        <NuxtLink class="form-back-link" to="/subscriptions">← Quay lại gói định kỳ</NuxtLink>
        <h1 id="subscription-form-title">Thêm gói định kỳ</h1>
        <p class="subhead">Ghi lại dịch vụ và mốc thanh toán tiếp theo.</p>
      </div>
    </header>
    <SubscriptionsForm :account-timezone="accountTimezone" submit-label="Lưu gói định kỳ" cancel-to="/subscriptions" :submit="create" />
    <BudgetCapConfirm ref="capConfirm" />
  </section>
</template>
