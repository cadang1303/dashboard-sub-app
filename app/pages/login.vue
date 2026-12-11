<script setup lang="ts">
import { loginSchema } from '#shared/schemas/auth'

definePageMeta({ layout: 'auth' })
useHead({ title: 'Đăng nhập · MyRenewals' })

const { fetch: refreshSession } = useUserSession()
const route = useRoute()
const notice = route.query.registered
  ? 'Kiểm tra email để xác minh tài khoản, rồi đăng nhập để tiếp tục.'
  : route.query.passwordChanged
    ? 'Đã đổi mật khẩu và đăng xuất mọi phiên. Hãy đăng nhập lại bằng mật khẩu mới.'
    : route.query.passwordReset ? 'Đã đặt lại mật khẩu. Hãy đăng nhập bằng mật khẩu mới.' : ''
const state = reactive({ email: '', password: '' })
const canSubmit = computed(() => Boolean(state.email.trim() && state.password))
const errorMessage = ref('')
const submitting = ref(false)

async function login() {
  errorMessage.value = ''
  submitting.value = true
  try {
    await $fetch('/api/auth/login', { method: 'POST', body: state })
    await refreshSession()
    await navigateTo('/')
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode
    errorMessage.value = status === 401
      ? 'Email hoặc mật khẩu không đúng.'
      : 'Không thể đăng nhập lúc này. Vui lòng thử lại.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <h1 class="auth-title">Đăng nhập</h1>
  <UForm :schema="loginSchema" :state="state" class="auth-form" @submit="login">
    <UAlert v-if="notice && !errorMessage" color="success" variant="subtle" :title="notice" role="status" />
    <UAlert v-if="errorMessage" color="error" variant="subtle" :title="errorMessage" role="alert" />
    <UFormField label="Email" name="email" required>
      <UInput v-model="state.email" type="email" autocomplete="email" spellcheck="false" class="w-full" />
    </UFormField>
    <UFormField label="Mật khẩu" name="password" required>
      <UInput v-model="state.password" type="password" autocomplete="current-password" class="w-full" />
    </UFormField>
    <UButton type="submit" block :loading="submitting" :disabled="!canSubmit">Đăng nhập</UButton>
    <NuxtLink to="/forgot-password" class="auth-secondary-link">Quên mật khẩu?</NuxtLink>
  </UForm>
  <p class="auth-switch">Chưa có tài khoản? <NuxtLink to="/register">Đăng ký</NuxtLink></p>
</template>
