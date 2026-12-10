<script setup lang="ts">
import { tokenTtlMinutes } from '#shared/constants'

definePageMeta({ layout: 'auth' })
useHead({ title: 'Xác minh email · MyRenewals' })

const token = String(useRoute().query.token ?? '')
const state = ref<'idle' | 'pending' | 'done' | 'invalid' | 'error'>(token ? 'idle' : 'invalid')

// Verified by an explicit click, so link scanners in mail clients cannot use up the single-use token.
async function verify() {
  state.value = 'pending'
  try {
    await $fetch('/api/auth/verify-email', { method: 'POST', body: { token } })
    state.value = 'done'
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode
    state.value = status === 400 ? 'invalid' : 'error'
  }
}
</script>

<template>
  <h1 class="auth-title">Xác minh email</h1>
  <div class="auth-form" aria-live="polite">
    <template v-if="state === 'done'">
      <UAlert color="success" variant="subtle" title="Email đã được xác minh." role="status" />
      <UButton to="/" block>Tiếp tục</UButton>
    </template>
    <template v-else-if="state === 'invalid'">
      <UAlert color="warning" variant="subtle" :title="`Liên kết không hợp lệ hoặc đã hết hạn (${tokenTtlMinutes} phút).`" role="alert" />
      <p class="auth-message">Đăng nhập rồi gửi lại email xác minh ở mục Bảo mật tài khoản.</p>
      <UButton to="/account/security" block variant="outline">Gửi lại email xác minh</UButton>
    </template>
    <template v-else>
      <UAlert v-if="state === 'error'" color="error" variant="subtle" title="Không thể xác minh lúc này. Vui lòng thử lại." role="alert" />
      <p class="auth-message">Nhấn nút bên dưới để xác nhận địa chỉ email của bạn.</p>
      <UButton block :loading="state === 'pending'" @click="verify">Xác minh email</UButton>
    </template>
  </div>
  <p class="auth-switch"><NuxtLink to="/login">Về trang đăng nhập</NuxtLink></p>
</template>
