<script setup lang="ts">
const colorMode = useColorMode()
const modes = ['system', 'light', 'dark'] as const
const labels: Record<string, string> = {
  system: 'Giao diện: Theo hệ thống',
  light: 'Giao diện: Sáng',
  dark: 'Giao diện: Tối',
}
const icons: Record<string, string> = {
  system: 'i-lucide-monitor',
  light: 'i-lucide-sun',
  dark: 'i-lucide-moon',
}

function cycleTheme() {
  const index = modes.indexOf(colorMode.preference as typeof modes[number])
  colorMode.preference = modes[(index + 1) % modes.length]!
}
</script>

<template>
  <ClientOnly>
    <UButton
      :icon="icons[colorMode.preference] ?? 'i-lucide-monitor'"
      color="neutral"
      variant="ghost"
      :aria-label="`${labels[colorMode.preference] ?? 'Giao diện'} (nhấn để đổi)`"
      :title="labels[colorMode.preference]"
      @click="cycleTheme"
    />
    <template #fallback>
      <UButton icon="i-lucide-monitor" color="neutral" variant="ghost" aria-label="Đổi giao diện" disabled />
    </template>
  </ClientOnly>
</template>

