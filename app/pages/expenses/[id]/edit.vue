<script setup lang="ts">
import type { ExpenseDto } from '#shared/types/domain'

definePageMeta({ layout: 'dashboard' })
useHead({ title: 'Sửa khoản chi · MyRenewals' })

const id = useRoute().params.id as string
const accountTimezone = useAccountTimezone()
const toast = useToast()
const { data, error, refresh } = await useApiFetch<{ data: ExpenseDto }>(`/api/expenses/${id}`)
const expense = computed(() => data.value?.data)
const capConfirm = useTemplateRef('capConfirm')

async function save(body: Record<string, unknown>) {
  const { amount, currency, spentAt } = body
  if (!(await capConfirm.value!.confirm({ kind: 'expense', id, amount, currency, spentAt }))) return
  await apiFetch(`/api/expenses/${id}`, { method: 'PATCH', body })
  toast.add({ title: 'Đã lưu thay đổi', color: 'success' })
  await capConfirm.value!.notifyAfterSave()
  await navigateTo(`/expenses/${id}`)
}
</script>

<template>
  <section class="record-form-page" aria-labelledby="expense-form-title">
    <header class="form-page-header">
      <NuxtLink class="form-back-link" :to="`/expenses/${id}`">← Quay lại chi tiết</NuxtLink>
      <h1 id="expense-form-title">Sửa khoản chi</h1>
    </header>
    <div v-if="error" role="alert" class="edit-message">
      <p>{{ error.statusCode === 404 ? 'Không tìm thấy khoản chi.' : 'Không tải được khoản chi.' }}</p>
      <UButton v-if="error.statusCode !== 404" variant="outline" @click="() => refresh()">Thử lại</UButton>
    </div>
    <p v-else-if="expense?.deletedAt" class="edit-message">Khoản chi đã bị xóa. Khôi phục ở trang chi tiết trước khi sửa.</p>
    <ExpensesForm
      v-else-if="expense"
      :initial="expense"
      :account-timezone="accountTimezone"
      submit-label="Lưu thay đổi"
      :cancel-to="`/expenses/${id}`"
      :submit="save"
    />
    <BudgetCapConfirm ref="capConfirm" />
  </section>
</template>
