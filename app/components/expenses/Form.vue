<script setup lang="ts">
import { pickerCurrencies } from '#shared/constants'
import { CalendarDate, parseDate, today } from '@internationalized/date'
import { z } from 'zod'
import { decimalAmountSchema } from '#shared/schemas/primitives'
import type { ExpenseDto } from '#shared/types/domain'

const props = defineProps<{
  initial?: ExpenseDto
  accountTimezone: string
  submitLabel: string
  cancelTo: string
  /** Sends the API body; throw the fetch error to show it here. */
  submit: (body: Record<string, unknown>) => Promise<void>
}>()

const schema = z.object({
  name: z.string().trim().min(1, 'Nhập tên khoản chi.').max(100, 'Tối đa 100 ký tự.'),
  amount: decimalAmountSchema.refine(value => !value.startsWith('-') && Number(value) > 0, 'Số tiền phải lớn hơn 0.'),
  currency: z.string().min(1),
  spentDate: z.custom<CalendarDate>(value => value instanceof CalendarDate, 'Chọn ngày.'),
  spentTime: z.string().regex(/^$|^\d{2}:\d{2}$/, 'Nhập giờ hợp lệ.'),
  timezone: z.string().trim().refine((timezone) => {
    if (!timezone) return true
    if (/^[+-]\d/.test(timezone)) return false
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: timezone })
      return true
    } catch {
      return false
    }
  }, 'Nhập múi giờ IANA hợp lệ, ví dụ Asia/Ho_Chi_Minh.'),
  notes: z.string().max(1000, 'Tối đa 1000 ký tự.'),
})

const initial = props.initial
// shallow: deep reactive() unwraps CalendarDate into a type UInputDate rejects
const state = shallowReactive({
  name: initial?.name ?? '',
  amount: initial?.amount ?? '',
  currency: initial?.currency ?? 'VND',
  spentDate: initial ? parseDate(initial.spentAt.slice(0, 10)) : today(props.accountTimezone),
  spentTime: initial ? initial.spentAt.slice(11, 16) : '',
  timezone: initial?.timezone ?? '',
  notes: initial?.notes ?? '',
})

// shortcut: short picker list; the API accepts any ISO 4217 code, switch to a searchable list if users need more.
const currencyOptions = [...new Set([...pickerCurrencies, state.currency])]

const form = useTemplateRef('form')
const errorMessage = ref('')
const submitting = ref(false)
const snapshot = () => JSON.stringify(Object.fromEntries(Object.entries(state).map(([k, v]) => [k, v instanceof CalendarDate ? v.toString() : v])))
const initialSnapshot = snapshot()
const isDirty = computed(() => snapshot() !== initialSnapshot)
const requiredFilled = computed(() => Boolean(
  state.name.trim()
  && state.amount.trim()
  && state.currency
  && state.spentDate,
))
const canSubmit = computed(() => requiredFilled.value && (!initial || isDirty.value))
useUnsavedChanges(() => isDirty.value, () => submitting.value)
const fieldNames: Record<string, string> = { spentAt: 'spentDate' }

async function onSubmit() {
  errorMessage.value = ''
  submitting.value = true
  try {
    await props.submit({
      name: state.name,
      amount: state.amount.trim(),
      currency: state.currency,
      // Blank time means 00:00 (BR-09).
      spentAt: `${state.spentDate.toString()}T${state.spentTime || '00:00'}:00`,
      timezone: state.timezone.trim() || null,
      notes: state.notes,
    })
  } catch (error) {
    const body = apiError(error)
    const details = body.data?.details ?? []
    form.value?.setErrors(details.map(detail => ({ name: fieldNames[detail.path] ?? detail.path, message: detail.message })))
    errorMessage.value = details.length
      ? 'Vui lòng kiểm tra các trường được đánh dấu.'
      : body.message ?? 'Không thể lưu lúc này. Dữ liệu bạn nhập vẫn được giữ, hãy thử lại.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <UForm ref="form" :schema="schema" :state="state" class="record-form" @submit="onSubmit">
    <UAlert v-if="errorMessage" color="error" variant="subtle" :title="errorMessage" role="alert" class="form-error" />
    <section class="form-section" aria-labelledby="expense-details-title">
      <div class="form-section-heading">
        <span class="form-section-marker" aria-hidden="true" />
        <div>
          <h2 id="expense-details-title">Khoản chi một lần</h2>
          <p>Được tính vào hạn mức của tháng có ngày chi; ngày chi không được ở tương lai.</p>
        </div>
      </div>
      <div class="form-grid">
        <UFormField label="Tên khoản chi" name="name" required class="form-field">
          <UInput v-model="state.name" autocomplete="off" placeholder="Ví dụ: Sửa xe" />
        </UFormField>
        <UFormField label="Số tiền" name="amount" required class="form-field">
          <UInput v-model="state.amount" inputmode="decimal" autocomplete="off" />
        </UFormField>
        <UFormField label="Tiền tệ" name="currency" required class="form-field">
          <USelect v-model="state.currency" :items="currencyOptions" />
        </UFormField>
        <UFormField label="Ngày chi" name="spentDate" required class="form-field">
          <UInputDate v-model="state.spentDate" />
        </UFormField>
        <UFormField label="Giờ chi" name="spentTime" help="Để trống nghĩa là 00:00." class="form-field">
          <UInput v-model="state.spentTime" type="time" />
        </UFormField>
        <UFormField label="Múi giờ bản ghi" name="timezone" :help="`Để trống để dùng múi giờ tài khoản (${accountTimezone}).`" class="form-field">
          <UInput v-model="state.timezone" autocomplete="off" spellcheck="false" :placeholder="accountTimezone" />
        </UFormField>
        <UFormField label="Ghi chú" name="notes" class="form-field form-field-wide">
          <UTextarea v-model="state.notes" :rows="3" placeholder="Thông tin thêm (không bắt buộc)" />
        </UFormField>
      </div>
    </section>

    <footer class="form-actions">
      <UButton :to="cancelTo" color="neutral" variant="outline" class="form-cancel-button">Hủy</UButton>
      <UButton type="submit" class="form-save-button" :loading="submitting" :disabled="!canSubmit">{{ submitLabel }}</UButton>
    </footer>
  </UForm>
</template>
