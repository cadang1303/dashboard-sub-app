<script setup lang="ts">
import type { ExpenseDto } from '#shared/types/domain'

definePageMeta({ layout: 'dashboard' })
useHead({ title: 'Thêm khoản chi · MyRenewals' })

const accountTimezone = useAccountTimezone()
const toast = useToast()
const capConfirm = useTemplateRef('capConfirm')

async function create(body: Record<string, unknown>) {
  const { amount, currency, spentAt } = body
  if (!(await capConfirm.value!.confirm({ kind: 'expense', amount, currency, spentAt }))) return
  const { data } = await apiFetch<{ data: ExpenseDto }>('/api/expenses', { method: 'POST', body })
  toast.add({ title: 'Đã thêm khoản chi', description: data.name, color: 'success' })
  await capConfirm.value!.notifyAfterSave()
  await navigateTo(`/expenses/${data.id}`)
}
</script>

<template>
  <section class="record-form-page" aria-labelledby="expense-form-title">
    <header class="form-page-header">
      <div>
        <NuxtLink class="form-back-link" to="/expenses">← Quay lại chi tiêu</NuxtLink>
        <h1 id="expense-form-title">Thêm khoản chi</h1>
        <p class="subhead">Ghi lại khoản chi một lần để tính vào hạn mức tháng.</p>
      </div>
    </header>
    <ExpensesForm :account-timezone="accountTimezone" submit-label="Lưu khoản chi" cancel-to="/expenses" :submit="create" />
    <BudgetCapConfirm ref="capConfirm" />
  </section>
</template>
