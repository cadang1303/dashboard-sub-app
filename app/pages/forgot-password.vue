<script setup lang="ts">
import { tokenTtlMinutes } from '#shared/constants'
import { forgotPasswordSchema } from '#shared/schemas/auth'

definePageMeta({ layout: 'auth' })
useHead({ title: 'Quên mật khẩu · MyRenewals' })

const state = reactive({ email: '' })
const canSubmit = computed(() => Boolean(state.email.trim()))
const submitting = ref(false)
const sentMessage = ref('')
const errorMessage = ref('')

async function submit() {
  errorMessage.value = ''
  submitting.value = true
  try {
    const { data } = await $fetch<{ data: { message: string } }>('/api/auth/forgot-password', { method: 'POST', body: state })
    sentMessage.value = data.message
  } catch {
    errorMessage.value = 'Không gửi được yêu cầu lúc này. Vui lòng thử lại.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <h1 class="auth-title">Quên mật khẩu</h1>
  <div v-if="sentMessage" class="auth-form">
    <UAlert color="success" variant="subtle" :title="sentMessage" role="status" />
    <p class="auth-message">Liên kết có hiệu lực trong {{ tokenTtlMinutes }} phút. Kiểm tra cả thư mục spam.</p>
  </div>
  <UForm v-else :schema="forgotPasswordSchema" :state="state" class="auth-form" @submit="submit">
    <UAlert v-if="errorMessage" color="error" variant="subtle" :title="errorMessage" role="alert" />
    <p class="auth-message">Nhập email đã đăng ký, chúng tôi sẽ gửi liên kết đặt lại mật khẩu.</p>
    <UFormField label="Email" name="email" required>
      <UInput v-model="state.email" type="email" autocomplete="email" spellcheck="false" class="w-full" />
    </UFormField>
    <UButton type="submit" block :loading="submitting" :disabled="!canSubmit">Gửi liên kết</UButton>
  </UForm>
  <p class="auth-switch"><NuxtLink to="/login">Về trang đăng nhập</NuxtLink></p>
</template>
