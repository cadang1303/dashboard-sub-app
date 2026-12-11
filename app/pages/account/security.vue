<script setup lang="ts">
import { z } from 'zod'
import { tokenTtlMinutes } from '#shared/constants'
import { passwordSchema } from '#shared/schemas/auth'

definePageMeta({ layout: 'dashboard' })
useHead({ title: 'Bảo mật tài khoản · MyRenewals' })

const toast = useToast()
const { clear } = useUserSession()
const { data: me } = await useApiFetch<{ data: { email: string, emailVerified: boolean } }>('/api/auth/me')

const resending = ref(false)
async function resend() {
  resending.value = true
  try {
    const { data } = await apiFetch<{ data: { sent: boolean } }>('/api/auth/verify-email/resend', { method: 'POST' })
    toast.add(data.sent
      ? { title: 'Đã gửi email xác minh', description: me.value?.data.email, color: 'success' }
      : { title: 'Vừa gửi email gần đây', description: 'Vui lòng đợi một phút rồi thử lại.', color: 'warning' })
  } catch (err) {
    toast.add({ title: apiError(err).message ?? 'Không gửi được email lúc này.', color: 'error' })
  } finally {
    resending.value = false
  }
}

const schema = z.object({ currentPassword: z.string().min(1, 'Nhập mật khẩu hiện tại.'), newPassword: passwordSchema, confirm: z.string() })
  .refine(value => value.newPassword === value.confirm, { path: ['confirm'], message: 'Mật khẩu nhập lại không khớp.' })
const state = reactive({ currentPassword: '', newPassword: '', confirm: '' })
const canSubmit = computed(() => Boolean(state.currentPassword && state.newPassword && state.confirm))
const form = useTemplateRef('form')
const saving = ref(false)
const errorMessage = ref('')

async function changePassword() {
  errorMessage.value = ''
  saving.value = true
  try {
    await apiFetch('/api/auth/change-password', { method: 'POST', body: { currentPassword: state.currentPassword, newPassword: state.newPassword } })
    // Server revoked every session; drop client state with a full reload.
    await clear()
    reloadNuxtApp({ path: '/login?passwordChanged=1' })
  } catch (err) {
    const body = apiError(err)
    const details = body.data?.details ?? []
    form.value?.setErrors(details.map(detail => ({ name: detail.path, message: detail.message })))
    errorMessage.value = details.length ? 'Vui lòng kiểm tra các trường được đánh dấu.' : body.message ?? 'Không thể đổi mật khẩu lúc này.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section class="record-form-page" aria-labelledby="security-title">
    <header class="form-page-header">
      <NuxtLink class="form-back-link" to="/account/settings">← Cài đặt tài khoản</NuxtLink>
      <h1 id="security-title">Bảo mật tài khoản</h1>
      <p class="subhead">{{ me?.data.email }}</p>
    </header>

    <section class="form-section" aria-labelledby="verify-title">
      <div class="form-section-heading">
        <span class="form-section-marker" aria-hidden="true" />
        <div>
          <h2 id="verify-title">Xác minh email</h2>
          <p v-if="me?.data.emailVerified">Email đã được xác minh.</p>
          <p v-else>Email chưa được xác minh. Liên kết xác minh có hiệu lực {{ tokenTtlMinutes }} phút.</p>
        </div>
      </div>
      <UButton v-if="me && !me.data.emailVerified" variant="outline" icon="i-lucide-mail" :loading="resending" @click="resend">Gửi lại email xác minh</UButton>
    </section>

    <UForm ref="form" :schema="schema" :state="state" class="record-form" @submit="changePassword">
      <section class="form-section" aria-labelledby="password-title">
        <div class="form-section-heading">
          <span class="form-section-marker form-section-marker-blue" aria-hidden="true" />
          <div>
            <h2 id="password-title">Đổi mật khẩu</h2>
            <p>Sau khi đổi, mọi phiên đăng nhập (kể cả phiên này) sẽ bị đăng xuất.</p>
          </div>
        </div>
        <UAlert v-if="errorMessage" color="error" variant="subtle" :title="errorMessage" role="alert" class="form-error" />
        <div class="form-grid">
          <UFormField label="Mật khẩu hiện tại" name="currentPassword" required class="form-field form-field-wide">
            <UInput v-model="state.currentPassword" type="password" autocomplete="current-password" />
          </UFormField>
          <UFormField label="Mật khẩu mới" name="newPassword" help="Ít nhất 8 ký tự, gồm chữ hoa, chữ thường và chữ số." required class="form-field">
            <UInput v-model="state.newPassword" type="password" autocomplete="new-password" />
          </UFormField>
          <UFormField label="Nhập lại mật khẩu mới" name="confirm" required class="form-field">
            <UInput v-model="state.confirm" type="password" autocomplete="new-password" />
          </UFormField>
        </div>
      </section>
      <footer class="form-actions">
        <UButton type="submit" class="form-save-button" :loading="saving" :disabled="!canSubmit">Đổi mật khẩu</UButton>
      </footer>
    </UForm>
  </section>
</template>
