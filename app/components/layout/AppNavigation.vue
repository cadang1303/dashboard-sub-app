<script setup lang="ts">
const route = useRoute()
const { user } = useUserSession()
const logout = useLogout()
const initial = computed(() => user.value?.email.charAt(0).toUpperCase() ?? '')
type NavigationItem = { label: string, icon: string, to: string }

const items: NavigationItem[] = [
  { label: 'Tổng quan', to: '/', icon: 'i-lucide-layout-dashboard' },
  { label: 'Gói định kỳ', to: '/subscriptions', icon: 'i-lucide-calendar-days' },
  { label: 'Bảo hành', to: '/warranties', icon: 'i-lucide-shield-check' },
  { label: 'Sắp đến hạn', to: '/upcoming', icon: 'i-lucide-clock-3' },
  { label: 'Chi tiêu', to: '/expenses', icon: 'i-lucide-receipt' }
]

function isActive(to: string) {
  return to === '/' ? route.path === '/' : route.path.startsWith(to)
}
</script>

<template>
  <aside class="app-sidebar" aria-label="Không gian MyRenewals">
    <div class="sidebar-top">
      <NuxtLink class="sidebar-brand" to="/" aria-label="MyRenewals, về Tổng quan">
        <span class="brand-mark" aria-hidden="true"><UIcon name="i-lucide-refresh-cw" /></span>
        <span class="brand-name">MyRenewals</span>
      </NuxtLink>
      <LayoutThemeToggle />
    </div>

    <nav class="primary-nav" aria-label="Điều hướng chính">
      <p class="nav-caption">Không gian của bạn</p>
      <div class="nav-list">
        <NuxtLink
          v-for="item in items"
          :key="item.label"
          class="nav-item"
          :to="item.to"
          :aria-current="isActive(item.to) ? 'page' : undefined"
        >
          <UIcon :name="item.icon" aria-hidden="true" />
          <span class="nav-item-label">{{ item.label }}</span>
        </NuxtLink>
      </div>
    </nav>

    <footer class="account-footer">
      <span class="avatar" aria-hidden="true">{{ initial }}</span>
      <NuxtLink class="account-info" to="/account/settings"><strong>{{ user?.email }}</strong><small>Cài đặt tài khoản</small></NuxtLink>
      <UButton icon="i-lucide-log-out" color="neutral" variant="ghost" aria-label="Đăng xuất" @click="logout" />
    </footer>
  </aside>

  <nav class="bottom-nav" aria-label="Điều hướng chính trên điện thoại">
    <NuxtLink v-for="item in items" :key="item.label" :to="item.to" :aria-current="isActive(item.to) ? 'page' : undefined">
      <UIcon :name="item.icon" aria-hidden="true" />
      <span>{{ item.label }}</span>
    </NuxtLink>
  </nav>
</template>
