<script setup lang="ts">
import { pickerCurrencies } from '#shared/constants'
import { CalendarDate, parseDate, today } from '@internationalized/date'
import { z } from 'zod'
import { decimalAmountSchema } from '#shared/schemas/primitives'
import type { WarrantyDto } from '#shared/types/domain'

const props = defineProps<{
  initial?: WarrantyDto
  accountTimezone: string
  submitLabel: string
  cancelTo: string
  /** Sends the API body; throw the fetch error to show it here. */
  submit: (body: Record<string, unknown>) => Promise<void>
}>()

const date = z.custom<CalendarDate>(value => value instanceof CalendarDate, 'Chọn ngày.')
const time = z.string().regex(/^$|^\d{2}:\d{2}$/, 'Nhập giờ hợp lệ.')
const schema = z.object({
  name: z.string().trim().min(1, 'Nhập tên tài sản.').max(100, 'Tối đa 100 ký tự.'),
  category: z.string().trim().min(1, 'Nhập nhóm.').max(100, 'Tối đa 100 ký tự.'),
  brand: z.string().max(100, 'Tối đa 100 ký tự.'),
  model: z.string().max(100, 'Tối đa 100 ký tự.'),
  seller: z.string().max(100, 'Tối đa 100 ký tự.'),
  serialNumber: z.string().max(100, 'Tối đa 100 ký tự.'),
  purchaseDate: date,
  purchaseTime: time,
  warrantyEndDate: date,
  warrantyEndTime: time,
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
  purchasePrice: z.union([z.literal(''), decimalAmountSchema.refine(value => !value.startsWith('-'), 'Giá không được âm.')]),
  currency: z.string(),
  notes: z.string().max(1000, 'Tối đa 1000 ký tự.'),
}).superRefine((value, ctx) => {
  if (value.purchasePrice && value.currency === 'NONE') ctx.addIssue({ code: 'custom', path: ['currency'], message: 'Chọn tiền tệ cho giá mua.' })
  if (value.purchaseDate instanceof CalendarDate && value.warrantyEndDate instanceof CalendarDate
    && `${value.warrantyEndDate}T${value.warrantyEndTime || '00:00'}` < `${value.purchaseDate}T${value.purchaseTime || '00:00'}`) {
    ctx.addIssue({ code: 'custom', path: ['warrantyEndDate'], message: 'Ngày hết bảo hành không được trước ngày mua.' })
  }
})

const initial = props.initial
// shallow: deep reactive() unwraps CalendarDate into a type UInputDate rejects
const state = shallowReactive({
  name: initial?.name ?? '',
  category: initial?.category ?? '',
  brand: initial?.brand ?? '',
  model: initial?.model ?? '',
  seller: initial?.seller ?? '',
  serialNumber: initial?.serialNumber ?? '',
  purchaseDate: initial ? parseDate(initial.purchaseDate.slice(0, 10)) : today(props.accountTimezone),
  purchaseTime: initial ? initial.purchaseDate.slice(11, 16) : '',
  warrantyEndDate: initial ? parseDate(initial.warrantyEndsAt.slice(0, 10)) : today(props.accountTimezone).add({ years: 1 }),
  warrantyEndTime: initial ? initial.warrantyEndsAt.slice(11, 16) : '',
  timezone: initial?.timezone ?? '',
  purchasePrice: initial?.purchasePrice ?? '',
  currency: initial?.currency ?? 'NONE',
  notes: initial?.notes ?? '',
})

// shortcut: short picker list; the API accepts any ISO 4217 code, switch to a searchable list if users need more.
const currencyOptions = [
  { label: 'Không có', value: 'NONE' },
  ...[...new Set([...pickerCurrencies, state.currency].filter(value => value !== 'NONE'))].map(value => ({ label: value, value })),
]

const form = useTemplateRef('form')
const errorMessage = ref('')
const submitting = ref(false)
const snapshot = () => JSON.stringify(Object.fromEntries(Object.entries(state).map(([k, v]) => [k, v instanceof CalendarDate ? v.toString() : v])))
const initialSnapshot = snapshot()
const isDirty = computed(() => snapshot() !== initialSnapshot)
const requiredFilled = computed(() => Boolean(
  state.name.trim()
  && state.category.trim()
  && state.purchaseDate
  && state.warrantyEndDate,
))
const canSubmit = computed(() => requiredFilled.value && (!initial || isDirty.value))
useUnsavedChanges(() => isDirty.value, () => submitting.value)
// Server paths that differ from form field names.
const fieldNames: Record<string, string> = { warrantyEndsAt: 'warrantyEndDate' }

async function onSubmit() {
  errorMessage.value = ''
  submitting.value = true
  try {
    await props.submit({
      name: state.name,
      category: state.category,
      brand: state.brand,
      model: state.model,
      seller: state.seller,
      serialNumber: state.serialNumber,
      // Blank time means 00:00 (BR-09).
      purchaseDate: `${state.purchaseDate.toString()}T${state.purchaseTime || '00:00'}:00`,
      warrantyEndsAt: `${state.warrantyEndDate.toString()}T${state.warrantyEndTime || '00:00'}:00`,
      timezone: state.timezone.trim() || null,
      purchasePrice: state.purchasePrice.trim() || null,
      currency: state.currency === 'NONE' ? null : state.currency,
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
    <section class="form-section" aria-labelledby="asset-details-title">
      <div class="form-section-heading">
        <span class="form-section-marker" aria-hidden="true" />
        <div>
          <h2 id="asset-details-title">Thông tin tài sản</h2>
          <p>Tên và nhóm là bắt buộc; các thông tin khác có thể để trống.</p>
        </div>
      </div>
      <div class="form-grid">
        <UFormField label="Tên tài sản" name="name" required class="form-field">
          <UInput v-model="state.name" autocomplete="off" placeholder="Ví dụ: Laptop làm việc" />
        </UFormField>
        <UFormField label="Nhóm" name="category" required class="form-field">
          <UInput v-model="state.category" placeholder="Ví dụ: Điện tử" />
        </UFormField>
        <UFormField label="Thương hiệu" name="brand" class="form-field">
          <UInput v-model="state.brand" autocomplete="off" />
        </UFormField>
        <UFormField label="Mẫu" name="model" class="form-field">
          <UInput v-model="state.model" autocomplete="off" />
        </UFormField>
        <UFormField label="Nơi bán" name="seller" class="form-field">
          <UInput v-model="state.seller" autocomplete="off" />
        </UFormField>
        <UFormField label="Số serial" name="serialNumber" class="form-field">
          <UInput v-model="state.serialNumber" autocomplete="off" />
        </UFormField>
        <UFormField label="Ghi chú" name="notes" class="form-field form-field-wide">
          <UTextarea v-model="state.notes" :rows="3" placeholder="Thông tin thêm (không bắt buộc)" />
        </UFormField>
      </div>
    </section>

    <section class="form-section" aria-labelledby="warranty-dates-title">
      <div class="form-section-heading">
        <span class="form-section-marker form-section-marker-blue" aria-hidden="true" />
        <div>
          <h2 id="warranty-dates-title">Mua hàng và bảo hành</h2>
          <p>Ngày mua không được ở tương lai; ngày hết bảo hành không được trước ngày mua.</p>
        </div>
      </div>
      <div class="form-grid">
        <UFormField label="Ngày mua" name="purchaseDate" required class="form-field">
          <UInputDate v-model="state.purchaseDate" />
        </UFormField>
        <UFormField label="Giờ mua" name="purchaseTime" help="Để trống nghĩa là 00:00." class="form-field">
          <UInput v-model="state.purchaseTime" type="time" />
        </UFormField>
        <UFormField label="Ngày hết bảo hành" name="warrantyEndDate" required class="form-field">
          <UInputDate v-model="state.warrantyEndDate" />
        </UFormField>
        <UFormField label="Giờ hết bảo hành" name="warrantyEndTime" help="Để trống nghĩa là 00:00." class="form-field">
          <UInput v-model="state.warrantyEndTime" type="time" />
        </UFormField>
        <UFormField label="Giá mua" name="purchasePrice" class="form-field">
          <UInput v-model="state.purchasePrice" inputmode="decimal" autocomplete="off" placeholder="Không bắt buộc" />
        </UFormField>
        <UFormField label="Tiền tệ" name="currency" class="form-field">
          <USelect v-model="state.currency" :items="currencyOptions" value-key="value" label-key="label" />
        </UFormField>
        <UFormField label="Múi giờ bản ghi" name="timezone" :help="`Để trống để dùng múi giờ tài khoản (${accountTimezone}).`" class="form-field">
          <UInput v-model="state.timezone" autocomplete="off" spellcheck="false" :placeholder="accountTimezone" />
        </UFormField>
      </div>
    </section>

    <footer class="form-actions">
      <UButton :to="cancelTo" color="neutral" variant="outline" class="form-cancel-button">Hủy</UButton>
      <UButton type="submit" class="form-save-button" :loading="submitting" :disabled="!canSubmit">{{ submitLabel }}</UButton>
    </footer>
  </UForm>
</template>
