<script setup lang="ts">
import { maxReminderDays, pickerCurrencies } from '#shared/constants'
import { CalendarDate, parseDate, today } from '@internationalized/date'
import { z } from 'zod'
import { positiveDecimalAmountSchema } from '#shared/schemas/primitives'
import type { SubscriptionDto } from '#shared/types/domain'

const props = defineProps<{
  initial?: SubscriptionDto
  accountTimezone: string
  submitLabel: string
  cancelTo: string
  /** Sends the API body; throw the fetch error to show it here. */
  submit: (body: Record<string, unknown>) => Promise<void>
}>()

const schema = z.object({
  name: z.string().trim().min(1, 'Nhập tên gói định kỳ.').max(100, 'Tối đa 100 ký tự.'),
  provider: z.string().max(100, 'Tối đa 100 ký tự.'),
  category: z.string().max(100, 'Tối đa 100 ký tự.'),
  amount: positiveDecimalAmountSchema,
  currency: z.string().regex(/^[A-Z]{3}$/, 'Chọn tiền tệ.'),
  billingCycle: z.enum(['MONTHLY', 'YEARLY']),
  nextBillingDate: z.custom<CalendarDate>(value => value instanceof CalendarDate, 'Chọn ngày thanh toán tiếp theo.'),
  nextBillingTime: z.string().regex(/^$|^\d{2}:\d{2}$/, 'Nhập giờ thanh toán.'),
  startDate: z.custom<CalendarDate | undefined>(value => value === undefined || value instanceof CalendarDate).optional(),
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
  reminderDays: z.number().int().min(0, 'Số ngày nhắc tối thiểu là 0.').max(maxReminderDays, `Số ngày nhắc tối đa là ${maxReminderDays}.`),
  status: z.enum(['ACTIVE', 'PAUSED', 'CANCELLED']),
  notes: z.string().max(1000, 'Tối đa 1000 ký tự.'),
})

const initial = props.initial
// shallow: deep reactive() unwraps CalendarDate into a type UInputDate rejects
const state = shallowReactive({
  name: initial?.name ?? '',
  provider: initial?.provider ?? '',
  category: initial?.category ?? '',
  amount: initial?.amount ?? '',
  currency: initial?.currency ?? 'VND',
  billingCycle: initial?.billingCycle ?? 'MONTHLY',
  nextBillingDate: initial ? parseDate(initial.nextBillingDate.slice(0, 10)) : today(props.accountTimezone),
  nextBillingTime: initial ? initial.nextBillingDate.slice(11, 16) : '',
  startDate: initial?.startedAt ? parseDate(initial.startedAt.slice(0, 10)) : undefined as CalendarDate | undefined,
  timezone: initial?.timezone ?? '',
  reminderDays: initial?.reminderDays ?? 7,
  status: initial?.status ?? 'ACTIVE',
  notes: initial?.notes ?? '',
})

const cycleOptions = Object.entries(billingCycleLabels).map(([value, label]) => ({ value, label }))
const statusOptions = Object.entries(subscriptionStatusLabels).map(([value, label]) => ({ value, label }))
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
  && state.billingCycle
  && state.status
  && state.nextBillingDate
  && Number.isFinite(state.reminderDays),
))
const canSubmit = computed(() => requiredFilled.value && (!initial || isDirty.value))
useUnsavedChanges(() => isDirty.value, () => submitting.value)
// Server paths that differ from form field names.
const fieldNames: Record<string, string> = { startedAt: 'startDate' }

async function onSubmit() {
  errorMessage.value = ''
  submitting.value = true
  try {
    await props.submit({
      name: state.name,
      provider: state.provider,
      category: state.category,
      amount: state.amount.trim(),
      currency: state.currency,
      billingCycle: state.billingCycle,
      // Blank time means 00:00 (BR-09).
      nextBillingDate: `${state.nextBillingDate.toString()}T${state.nextBillingTime || '00:00'}:00`,
      startedAt: state.startDate ? `${state.startDate.toString()}T00:00:00` : null,
      timezone: state.timezone.trim() || null,
      status: state.status,
      reminderDays: state.reminderDays,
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
    <section class="form-section" aria-labelledby="service-details-title">
      <div class="form-section-heading">
        <span class="form-section-marker" aria-hidden="true" />
        <div>
          <h2 id="service-details-title">Thông tin dịch vụ</h2>
          <p>Tên là bắt buộc; nhà cung cấp và nhóm có thể để trống.</p>
        </div>
      </div>
      <div class="form-grid">
        <UFormField label="Tên gói định kỳ" name="name" required class="form-field form-field-wide">
          <UInput v-model="state.name" autocomplete="off" placeholder="Ví dụ: Mizu Music" />
        </UFormField>
        <UFormField label="Nhà cung cấp" name="provider" class="form-field">
          <UInput v-model="state.provider" autocomplete="organization" placeholder="Ví dụ: Mizu" />
        </UFormField>
        <UFormField label="Nhóm" name="category" class="form-field">
          <UInput v-model="state.category" placeholder="Nhập nhóm tùy ý" />
        </UFormField>
        <UFormField label="Ghi chú" name="notes" class="form-field form-field-wide">
          <UTextarea v-model="state.notes" :rows="3" placeholder="Thông tin thêm (không bắt buộc)" />
        </UFormField>
      </div>
    </section>

    <section class="form-section" aria-labelledby="billing-details-title">
      <div class="form-section-heading">
        <span class="form-section-marker form-section-marker-blue" aria-hidden="true" />
        <div>
          <h2 id="billing-details-title">Thanh toán</h2>
          <p>Ngày được lưu theo lịch đã chọn, kèm giờ và múi giờ bản ghi.</p>
        </div>
      </div>
      <div class="form-grid">
        <UFormField label="Số tiền" name="amount" required class="form-field">
          <UInput v-model="state.amount" inputmode="decimal" autocomplete="off" placeholder="Ví dụ: 59000 hoặc 5.99" />
        </UFormField>
        <UFormField label="Tiền tệ" name="currency" required class="form-field">
          <USelect v-model="state.currency" :items="currencyOptions" />
        </UFormField>
        <UFormField label="Chu kỳ" name="billingCycle" required class="form-field">
          <USelect v-model="state.billingCycle" :items="cycleOptions" value-key="value" label-key="label" />
        </UFormField>
        <UFormField label="Trạng thái" name="status" required class="form-field">
          <USelect v-model="state.status" :items="statusOptions" value-key="value" label-key="label" />
        </UFormField>
        <UFormField label="Ngày thanh toán tiếp theo" name="nextBillingDate" required class="form-field">
          <UInputDate v-model="state.nextBillingDate" />
        </UFormField>
        <UFormField label="Giờ thanh toán" name="nextBillingTime" help="Để trống nghĩa là 00:00." class="form-field">
          <UInput v-model="state.nextBillingTime" type="time" />
        </UFormField>
        <UFormField label="Ngày bắt đầu" name="startDate" class="form-field">
          <UInputDate v-model="state.startDate" />
        </UFormField>
        <UFormField label="Múi giờ bản ghi" name="timezone" :help="`Để trống để dùng múi giờ tài khoản (${accountTimezone}).`" class="form-field">
          <UInput v-model="state.timezone" autocomplete="off" spellcheck="false" :placeholder="accountTimezone" />
        </UFormField>
        <UFormField label="Nhắc trước (ngày)" name="reminderDays" required class="form-field">
          <UInput v-model.number="state.reminderDays" type="number" min="0" :max="maxReminderDays" step="1" />
        </UFormField>
      </div>
    </section>

    <footer class="form-actions">
      <UButton :to="cancelTo" color="neutral" variant="outline" class="form-cancel-button">Hủy</UButton>
      <UButton type="submit" class="form-save-button" :loading="submitting" :disabled="!canSubmit">{{ submitLabel }}</UButton>
    </footer>
  </UForm>
</template>
