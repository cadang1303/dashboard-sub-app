<script setup lang="ts">
import { pickerCurrencies } from '#shared/constants'
import { z } from 'zod'
import { positiveDecimalAmountSchema } from '#shared/schemas/primitives'
import type { AccountDto } from '#shared/types/domain'

definePageMeta({ layout: 'dashboard' })
useHead({ title: 'Cài đặt tài khoản · MyRenewals' })

const toast = useToast()
const logout = useLogout()
const colorMode = useColorMode()
const themeOptions = [
  { label: 'Theo hệ thống', value: 'system' },
  { label: 'Sáng', value: 'light' },
  { label: 'Tối', value: 'dark' },
]
const { data, error, refresh } = await useApiFetch<{ data: AccountDto }>('/api/account')

const schema = z.object({
  timezone: z.string().trim().min(1, 'Nhập múi giờ.').refine((timezone) => {
    if (/^[+-]\d/.test(timezone)) return false
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: timezone })
      return true
    } catch {
      return false
    }
  }, 'Nhập múi giờ IANA hợp lệ, ví dụ Asia/Ho_Chi_Minh.'),
  defaultCurrency: z.string().regex(/^[A-Z]{3}$/),
  monthlyCap: z.union([z.literal(''), positiveDecimalAmountSchema]),
})

const state = reactive({ timezone: '', defaultCurrency: 'VND', monthlyCap: '' })
watch(data, (value) => {
  if (!value) return
  Object.assign(state, { timezone: value.data.timezone, defaultCurrency: value.data.defaultCurrency, monthlyCap: value.data.monthlyCap ?? '' })
}, { immediate: true })

const currencyOptions = computed(() => [...new Set([...pickerCurrencies, state.defaultCurrency])])
const timezoneOptions = computed(() => buildTimezoneOptions(state.timezone))
const currencyChanged = computed(() => !!data.value && state.defaultCurrency !== data.value.data.defaultCurrency)
const capChanged = computed(() => !!data.value && state.monthlyCap !== (data.value.data.monthlyCap ?? ''))
const isDirty = computed(() => !!data.value && (
  state.timezone !== data.value.data.timezone
  || currencyChanged.value
  || capChanged.value
))
const canSubmit = computed(() => isDirty.value && Boolean(state.timezone.trim() && state.defaultCurrency))

const form = useTemplateRef('form')
const errorMessage = ref('')
const saving = ref(false)
useUnsavedChanges(() => isDirty.value, () => saving.value)

async function save() {
  errorMessage.value = ''
  saving.value = true
  try {
    await apiFetch('/api/account', {
      method: 'PATCH',
      body: {
        timezone: state.timezone.trim(),
        defaultCurrency: state.defaultCurrency,
        // Omit an unchanged cap so a currency change converts it on the server (OQ-03).
        ...(capChanged.value ? { monthlyCap: state.monthlyCap.trim() || null } : {}),
      },
    })
    toast.add({ title: 'Đã lưu cài đặt', color: 'success' })
    await Promise.all([refresh(), refreshNuxtData('account-me')])
  } catch (err) {
    const body = apiError(err)
    const details = body.data?.details ?? []
    form.value?.setErrors(details.map(detail => ({ name: detail.path, message: detail.message })))
    errorMessage.value = details.length ? 'Vui lòng kiểm tra các trường được đánh dấu.' : body.message ?? 'Không thể lưu lúc này. Vui lòng thử lại.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section class="record-form-page" aria-labelledby="settings-title">
    <header class="form-page-header">
      <h1 id="settings-title">Cài đặt tài khoản</h1>
      <p class="subhead">{{ data?.data.email }}</p>
      <NuxtLink class="form-back-link" to="/account/security">Bảo mật: xác minh email, đổi mật khẩu →</NuxtLink>
    </header>

    <div v-if="error" role="alert" class="edit-message">
      <p>Không tải được cài đặt.</p>
      <UButton variant="outline" @click="() => refresh()">Thử lại</UButton>
    </div>

    <UForm v-else-if="data" ref="form" :schema="schema" :state="state" class="record-form" @submit="save">
      <UAlert v-if="errorMessage" color="error" variant="subtle" :title="errorMessage" role="alert" class="form-error" />
      <section class="form-section" aria-labelledby="settings-general-title">
        <div class="form-section-heading">
          <span class="form-section-marker" aria-hidden="true" />
          <div>
            <h2 id="settings-general-title">Múi giờ và tiền tệ</h2>
            <p>“Hôm nay”, hạn mức tháng và nhắc nhở tính theo múi giờ tài khoản.</p>
          </div>
        </div>
        <div class="form-grid">
          <UFormField label="Múi giờ tài khoản" name="timezone" class="form-field">
            <USelectMenu
              v-model="state.timezone"
              :items="timezoneOptions"
              value-key="value"
              label-key="label"
              :search-input="{ placeholder: 'Tìm theo tên hoặc GMT…' }"
              placeholder="Chọn múi giờ"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Tiền tệ mặc định" name="defaultCurrency" class="form-field">
            <USelect v-model="state.defaultCurrency" :items="currencyOptions" />
          </UFormField>
        </div>
      </section>

      <section class="form-section" aria-labelledby="settings-cap-title">
        <div class="form-section-heading">
          <span class="form-section-marker form-section-marker-blue" aria-hidden="true" />
          <div>
            <h2 id="settings-cap-title">Hạn mức chi tiêu tháng</h2>
            <p>Tính gói định kỳ đang hoạt động và chi tiêu một lần trong tháng lịch. Để trống nếu không dùng hạn mức.</p>
          </div>
        </div>
        <div class="form-grid">
          <UFormField :label="`Hạn mức (${state.defaultCurrency})`" name="monthlyCap" class="form-field">
            <UInput v-model="state.monthlyCap" inputmode="decimal" autocomplete="off" placeholder="Không đặt hạn mức" />
          </UFormField>
          <p v-if="currencyChanged && !capChanged && data.data.monthlyCap" class="form-demo-note" role="note">
            Hạn mức hiện tại sẽ được quy đổi sang {{ state.defaultCurrency }} theo tỷ giá lưu gần nhất và làm tròn tới đơn vị nhỏ nhất.
          </p>
        </div>
      </section>

      <footer class="form-actions">
        <UButton type="submit" class="form-save-button" :loading="saving" :disabled="!canSubmit">Lưu cài đặt</UButton>
      </footer>
    </UForm>

    <section class="form-section" aria-labelledby="settings-theme-title">
      <div class="form-section-heading">
        <span class="form-section-marker form-section-marker-blue" aria-hidden="true" />
        <div>
          <h2 id="settings-theme-title">Giao diện</h2>
          <p>Mặc định tự động theo chế độ sáng/tối của thiết bị.</p>
        </div>
      </div>
      <div class="form-grid">
        <UFormField label="Chế độ hiển thị" class="form-field">
          <ClientOnly>
            <USelect v-model="colorMode.preference" :items="themeOptions" value-key="value" label-key="label" />
            <template #fallback>
              <USelect model-value="system" :items="themeOptions" value-key="value" label-key="label" disabled />
            </template>
          </ClientOnly>
        </UFormField>
      </div>
    </section>

    <section class="form-section" aria-labelledby="settings-session-title">
      <div class="form-section-heading">
        <span class="form-section-marker" aria-hidden="true" />
        <div>
          <h2 id="settings-session-title">Phiên đăng nhập</h2>
          <p>Đăng xuất khỏi tài khoản trên trình duyệt này.</p>
        </div>
      </div>
      <UButton color="neutral" variant="outline" icon="i-lucide-log-out" @click="logout">Đăng xuất</UButton>
    </section>
  </section>
</template>
