<script setup lang="ts">
import { restoreWindowDays } from '#shared/constants'
import type { AuditEventDto, ExpenseDto } from '#shared/types/domain'

definePageMeta({ layout: 'dashboard' })

const id = useRoute().params.id as string
const toast = useToast()
const accountTimezone = useAccountTimezone()

const { data, error, refresh } = await useApiFetch<{ data: ExpenseDto }>(`/api/expenses/${id}`)
const { data: historyData, refresh: refreshHistory } = await useApiFetch<{ data: AuditEventDto[] }>(`/api/expenses/${id}/history`)
const expense = computed(() => data.value?.data)
const history = computed(() => historyData.value?.data ?? [])
useHead({ title: () => `${expense.value?.name ?? 'Khoản chi'} · MyRenewals` })

const deleteOpen = ref(false)
const busy = ref(false)

async function act(request: () => Promise<{ data: ExpenseDto }>, success: (item: ExpenseDto) => string) {
  busy.value = true
  try {
    const { data: updated } = await request()
    toast.add({ title: success(updated), color: 'success' })
    deleteOpen.value = false
    await Promise.all([refresh(), refreshHistory()])
  } catch (err) {
    toast.add({ title: apiError(err).message ?? 'Không thể thực hiện lúc này. Vui lòng thử lại.', color: 'error' })
  } finally {
    busy.value = false
  }
}

const remove = () => act(
  () => apiFetch(`/api/expenses/${id}`, { method: 'DELETE' }),
  item => `Đã xóa “${item.name}”. Có thể khôi phục trong ${restoreWindowDays} ngày.`,
)
const restore = () => act(
  () => apiFetch(`/api/expenses/${id}/restore`, { method: 'POST' }),
  item => `Đã khôi phục “${item.name}”.`,
)

const fieldLabels: Record<string, string> = {
  name: 'Tên', amount: 'Số tiền', currency: 'Tiền tệ', spentAt: 'Ngày chi', timezone: 'Múi giờ', notes: 'Ghi chú',
}
</script>

<template>
  <section class="detail-page" aria-labelledby="detail-title">
    <NuxtLink class="form-back-link" to="/expenses">← Quay lại chi tiêu</NuxtLink>

    <div v-if="error" class="detail-error" role="alert">
      <h1 id="detail-title">{{ error.statusCode === 404 ? 'Không tìm thấy khoản chi' : 'Không tải được khoản chi' }}</h1>
      <UButton v-if="error.statusCode !== 404" variant="outline" @click="() => refresh()">Thử lại</UButton>
    </div>

    <template v-else-if="expense">
      <UAlert
        v-if="expense.deletedAt"
        :color="expense.restorableUntil ? 'warning' : 'neutral'"
        variant="subtle"
        :title="expense.restorableUntil
          ? `Đã xóa. Có thể khôi phục đến ${formatInstant(expense.restorableUntil, accountTimezone)}.`
          : `Đã xóa quá ${restoreWindowDays} ngày. Bản ghi và lịch sử chỉ còn để xem.`"
        class="detail-banner"
      >
        <template v-if="expense.restorableUntil" #actions>
          <UButton :loading="busy" @click="restore">Khôi phục</UButton>
        </template>
      </UAlert>

      <header class="page-header detail-header">
        <div>
          <h1 id="detail-title">{{ expense.name }}</h1>
          <p class="subhead">{{ formatMoney(expense.amount, expense.currency) }}</p>
        </div>
        <div v-if="!expense.deletedAt" class="detail-actions">
          <UButton :to="`/expenses/${id}/edit`" icon="i-lucide-pencil" color="neutral" variant="outline">Sửa</UButton>
          <UButton icon="i-lucide-trash-2" color="error" variant="outline" @click="deleteOpen = true">Xóa</UButton>
        </div>
      </header>

      <dl class="detail-grid">
        <div>
          <dt>Ngày chi</dt>
          <dd>{{ formatLocalDateTime(expense.spentAt) }} <small>{{ expense.timezone || accountTimezone }}</small></dd>
        </div>
        <div><dt>Số tiền</dt><dd>{{ formatMoney(expense.amount, expense.currency) }}</dd></div>
        <div class="detail-wide"><dt>Ghi chú</dt><dd>{{ expense.notes || '—' }}</dd></div>
      </dl>

      <RecordsHistoryList :events="history" :field-labels="fieldLabels" :time-zone="accountTimezone" />

      <UModal v-model:open="deleteOpen" :title="`Xóa “${expense.name}”?`">
        <template #body>
          <p>{{ formatMoney(expense.amount, expense.currency) }} · {{ formatLocalDateTime(expense.spentAt) }}</p>
          <p>Bạn có thể khôi phục trong {{ restoreWindowDays }} ngày. Lịch sử luôn được giữ lại.</p>
        </template>
        <template #footer>
          <UButton color="neutral" variant="outline" @click="deleteOpen = false">Hủy</UButton>
          <UButton color="error" :loading="busy" @click="remove">Xóa khoản chi</UButton>
        </template>
      </UModal>
    </template>
  </section>
</template>
