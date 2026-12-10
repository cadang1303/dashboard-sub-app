<script setup lang="ts">
import type { AccountDto, SubscriptionDto, UpcomingDto, UpcomingItemDto } from '#shared/types/domain'

definePageMeta({ layout: 'dashboard' })
useHead({ title: 'Sắp đến hạn · MyRenewals' })

const toast = useToast()
const accountTimezone = useAccountTimezone()
const { data: account } = await useApiFetch<{ data: AccountDto }>('/api/account')
const { data, error, status, refresh } = await useApiFetch<{ data: UpcomingDto }>('/api/upcoming')
const accountCurrency = computed(() => account.value?.data.defaultCurrency ?? 'VND')

const sections: { key: keyof UpcomingDto, title: string, note: string }[] = [
  { key: 'overdue', title: 'Quá hạn', note: 'Gói đang hoạt động đã qua ngày thanh toán.' },
  { key: 'dueToday', title: 'Đến hạn hôm nay', note: 'Theo ngày của múi giờ bản ghi.' },
  { key: 'upcoming', title: 'Sắp đến hạn', note: 'Trong số ngày nhắc trước của từng gói.' },
  { key: 'warrantiesExpiring', title: 'Bảo hành sắp hết', note: 'Hết trong 30 ngày tới, kể cả hôm nay.' },
  { key: 'warrantiesExpired', title: 'Bảo hành đã hết', note: 'Mới hết gần đây ở trên.' },
]
const isEmpty = computed(() => data.value && sections.every(section => !data.value!.data[section.key].length))

const renewing = ref<UpcomingItemDto | null>(null)
const busy = ref(false)

async function renew() {
  if (!renewing.value) return
  busy.value = true
  try {
    const { data: updated } = await apiFetch<{ data: SubscriptionDto }>(`/api/subscriptions/${renewing.value.id}/renew`, { method: 'POST' })
    toast.add({ title: `Đã gia hạn “${updated.name}”. Thanh toán tiếp theo: ${formatLocalDateTime(updated.nextBillingDate)}`, color: 'success' })
    renewing.value = null
    await refresh()
  } catch (err) {
    toast.add({ title: apiError(err).message ?? 'Không thể gia hạn lúc này. Vui lòng thử lại.', color: 'error' })
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="detail-page" aria-labelledby="upcoming-title">
    <header class="page-header">
      <div>
        <h1 id="upcoming-title">Sắp đến hạn</h1>
        <p class="subhead">Giờ đến hạn hiển thị theo múi giờ bản ghi; sắp xếp theo thời điểm thực rồi theo giá.</p>
      </div>
    </header>

    <div v-if="error" class="subscription-empty-state" role="alert">
      <h2>Không tải được danh sách</h2>
      <UButton variant="outline" @click="() => refresh()">Thử lại</UButton>
    </div>
    <p v-else-if="status === 'pending' && !data" class="subscription-empty-state" role="status">Đang tải…</p>
    <div v-else-if="isEmpty" class="subscription-empty-state">
      <h2>Không có mục nào cần chú ý</h2>
      <p>Không có gói quá hạn, đến hạn hay bảo hành sắp hết.</p>
    </div>
    <template v-else-if="data">
      <section v-for="section in sections.filter(s => data!.data[s.key].length)" :key="section.key" class="upcoming-section" :aria-labelledby="`section-${section.key}`">
        <div class="section-heading">
          <h2 :id="`section-${section.key}`">{{ section.title }} <small>({{ data.data[section.key].length }})</small></h2>
        </div>
        <p class="section-note">{{ section.note }}</p>
        <ul class="upcoming-list">
          <li v-for="item in data.data[section.key]" :key="item.id">
            <UpcomingItemRow :item="item" :account-timezone="accountTimezone" :account-currency="accountCurrency" />
            <UButton
              v-if="item.type === 'subscription'"
              size="sm"
              variant="outline"
              icon="i-lucide-refresh-cw"
              :aria-label="`Đánh dấu đã gia hạn ${item.name}`"
              @click="renewing = item"
            >
              Đã gia hạn
            </UButton>
          </li>
        </ul>
      </section>
    </template>

    <UModal :open="!!renewing" :title="`Đánh dấu “${renewing?.name}” đã gia hạn?`" @update:open="value => { if (!value) renewing = null }">
      <template #body>
        <p>Nếu gia hạn trước hạn, ngày mới tính từ ngày đến hạn hiện tại; nếu đã quá hạn, ngày mới tính từ thời điểm bạn bấm gia hạn. Cộng thêm một chu kỳ.</p>
      </template>
      <template #footer>
        <UButton color="neutral" variant="outline" @click="renewing = null">Hủy</UButton>
        <UButton :loading="busy" @click="renew">Gia hạn</UButton>
      </template>
    </UModal>
  </section>
</template>
