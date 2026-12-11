<script setup lang="ts">
import { registerSchema } from '#shared/schemas/auth'

definePageMeta({ layout: 'auth' })
useHead({ title: 'Đăng ký · MyRenewals' })

const state = reactive({ email: '', password: '' })
const canSubmit = computed(() => Boolean(state.email.trim() && state.password))
const errorMessage = ref('')
const submitting = ref(false)

async function register() {
  errorMessage.value = ''
  submitting.value = true
  try {
    await $fetch('/api/auth/register', { method: 'POST', body: state })
    await navigateTo('/login?registered=1')
  } catch {
    errorMessage.value = 'Không thể đăng ký lúc này. Vui lòng thử lại.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <h1 class="auth-title">Tạo tài khoản</h1>
  <UForm :schema="registerSchema" :state="state" class="auth-form" @submit="register">
    <UAlert v-if="errorMessage" color="error" variant="subtle" :title="errorMessage" role="alert" />
    <UFormField label="Email" name="email" required>
      <UInput v-model="state.email" type="email" autocomplete="email" spellcheck="false" class="w-full" />
    </UFormField>
    <UFormField label="Mật khẩu" name="password" required help="Ít nhất 8 ký tự, gồm chữ hoa, chữ thường và chữ số.">
      <UInput v-model="state.password" type="password" autocomplete="new-password" class="w-full" />
    </UFormField>
    <UButton type="submit" block :loading="submitting" :disabled="!canSubmit">Đăng ký</UButton>
  </UForm>
  <p class="auth-switch">Đã có tài khoản? <NuxtLink to="/login">Đăng nhập</NuxtLink></p>
</template>
