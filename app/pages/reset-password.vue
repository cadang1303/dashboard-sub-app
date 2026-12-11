<script setup lang="ts">
import { z } from 'zod'
import { tokenTtlMinutes } from '#shared/constants'
import { passwordSchema } from '#shared/schemas/auth'

definePageMeta({ layout: 'auth' })
useHead({ title: 'Đặt lại mật khẩu · MyRenewals' })

const token = String(useRoute().query.token ?? '')
const schema = z.object({ password: passwordSchema, confirm: z.string() })
  .refine(value => value.password === value.confirm, { path: ['confirm'], message: 'Mật khẩu nhập lại không khớp.' })
const state = reactive({ password: '', confirm: '' })
const canSubmit = computed(() => Boolean(state.password && state.confirm))
const submitting = ref(false)
const invalid = ref(!token)
const errorMessage = ref('')

async function submit() {
  errorMessage.value = ''
  submitting.value = true
  try {
    await $fetch('/api/auth/reset-password', { method: 'POST', body: { token, password: state.password } })
    await navigateTo('/login?passwordReset=1')
  } catch (error) {
    const body = (error as { data?: { data?: { code?: string } } }).data?.data
    if (body?.code === 'TOKEN_INVALID') invalid.value = true
    else errorMessage.value = 'Không thể đặt lại mật khẩu lúc này. Vui lòng thử lại.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <h1 class="auth-title">Đặt lại mật khẩu</h1>
  <div v-if="invalid" class="auth-form">
    <UAlert color="warning" variant="subtle" :title="`Liên kết không hợp lệ hoặc đã hết hạn (${tokenTtlMinutes} phút).`" role="alert" />
    <UButton to="/forgot-password" block variant="outline">Gửi liên kết mới</UButton>
  </div>
  <UForm v-else :schema="schema" :state="state" class="auth-form" @submit="submit">
    <UAlert v-if="errorMessage" color="error" variant="subtle" :title="errorMessage" role="alert" />
    <UFormField label="Mật khẩu mới" name="password" help="Ít nhất 8 ký tự, gồm chữ hoa, chữ thường và chữ số." required>
      <UInput v-model="state.password" type="password" autocomplete="new-password" class="w-full" />
    </UFormField>
    <UFormField label="Nhập lại mật khẩu mới" name="confirm" required>
      <UInput v-model="state.confirm" type="password" autocomplete="new-password" class="w-full" />
    </UFormField>
    <UButton type="submit" block :loading="submitting" :disabled="!canSubmit">Đặt lại mật khẩu</UButton>
  </UForm>
  <p class="auth-switch"><NuxtLink to="/login">Về trang đăng nhập</NuxtLink></p>
</template>
