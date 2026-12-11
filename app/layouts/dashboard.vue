<script setup lang="ts">
const route = useRoute()
const titles: [string, string][] = [['/subscriptions', 'Gói định kỳ'], ['/warranties', 'Bảo hành'], ['/upcoming', 'Sắp đến hạn'], ['/expenses', 'Chi tiêu'], ['/account', 'Tài khoản']]
const pageTitle = computed(() => titles.find(([prefix]) => route.path.startsWith(prefix))?.[1] ?? 'Tình hình định kỳ')
</script>

<template>
  <div class="app-shell">
    <a class="skip-link" href="#mainContent">Bỏ qua tới nội dung chính</a>
    <LayoutAppNavigation />
    <div class="app-main">
      <header class="mobile-header">
        <NuxtLink class="mobile-brand" to="/" aria-label="MyRenewals, về Tổng quan">
          <span class="brand-mark" aria-hidden="true"><UIcon name="i-lucide-refresh-cw" /></span>
          <span>MyRenewals</span>
        </NuxtLink>
        <span class="mobile-page-title">{{ pageTitle }}</span>
        <LayoutThemeToggle />
        <UButton to="/account/settings" icon="i-lucide-user-round-cog" color="neutral" variant="ghost" aria-label="Cài đặt tài khoản" />
      </header>
      <main id="mainContent" class="app-content" tabindex="-1">
        <slot />
      </main>
    </div>
  </div>
</template>
