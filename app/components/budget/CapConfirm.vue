<script setup lang="ts">
import type { BudgetPreviewDto, BudgetSummaryDto } from '#shared/types/domain'

const toast = useToast()
const open = ref(false)
const preview = ref<BudgetPreviewDto | null>(null)
let settle: ((proceed: boolean) => void) | null = null

function answer(proceed: boolean) {
  open.value = false
  settle?.(proceed)
  settle = null
}

/** Warns before saving when the change reaches the monthly cap (decided rules 09/18: warn, never block). */
async function confirm(body: Record<string, unknown>): Promise<boolean> {
  try {
    const { data } = await apiFetch<{ data: BudgetPreviewDto }>('/api/budget/preview', { method: 'POST', body })
    if (!data.reachesCap) return true
    preview.value = data
  } catch {
    return true // a failed preview must not stop the user from saving
  }
  open.value = true
  return new Promise(resolve => { settle = resolve })
}

/** Post-save feedback with the actual overage. */
async function notifyAfterSave() {
  try {
    const { data } = await apiFetch<{ data: BudgetSummaryDto }>('/api/budget')
    if (data.status === 'OVER') {
      toast.add({ title: `Đã vượt hạn mức tháng ${formatMoney(data.overage!, data.currency)}`, color: 'warning' })
    }
    await refreshNuxtData('budget-summary')
  } catch {
    // Feedback only; the save itself already succeeded.
  }
}

defineExpose({ confirm, notifyAfterSave })
</script>

<template>
  <UModal v-model:open="open" title="Khoản này chạm hạn mức tháng" @update:open="value => { if (!value) answer(false) }">
    <template #body>
      <p v-if="preview">
        Sau khi lưu, tổng tháng {{ preview.after.month }} là
        <strong>{{ formatMoney(preview.after.total, preview.after.currency) }}</strong>
        so với hạn mức {{ formatMoney(preview.after.cap!, preview.after.currency) }}<template v-if="preview.after.status === 'OVER'">, vượt {{ formatMoney(preview.after.overage!, preview.after.currency) }}</template>.
      </p>
      <p v-if="preview?.after.missingRates.length">Chưa có tỷ giá cho {{ preview.after.missingRates.join(', ') }} nên các khoản này chưa được tính.</p>
      <p>Bạn vẫn có thể lưu.</p>
    </template>
    <template #footer>
      <UButton color="neutral" variant="outline" @click="answer(false)">Xem lại</UButton>
      <UButton color="warning" @click="answer(true)">Vẫn lưu</UButton>
    </template>
  </UModal>
</template>
