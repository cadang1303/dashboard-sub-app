<script setup lang="ts">
import { restoreWindowDays } from '#shared/constants'
import type { AuditEventDto, SubscriptionDto } from '#shared/types/domain'

definePageMeta({ layout: 'dashboard' })

const route = useRoute()
const id = route.params.id as string
const toast = useToast()
const accountTimezone = useAccountTimezone()

const { data, error, refresh } = await useApiFetch<{ data: SubscriptionDto }>(`/api/subscriptions/${id}`)
const { data: historyData, refresh: refreshHistory } = await useApiFetch<{ data: AuditEventDto[] }>(`/api/subscriptions/${id}/history`)
const subscription = computed(() => data.value?.data)
const history = computed(() => historyData.value?.data ?? [])
useHead({ title: () => `${subscription.value?.name ?? 'Gói định kỳ'} · MyRenewals` })

const renewOpen = ref(false)
const deleteOpen = ref(false)
const busy = ref(false)

async function act(request: () => Promise<{ data: SubscriptionDto }>, success: (sub: SubscriptionDto) => string) {
  busy.value = true
  try {
    const { data: updated } = await request()
    toast.add({ title: success(updated), color: 'success' })
    renewOpen.value = false
    deleteOpen.value = false
    await Promise.all([refresh(), refreshHistory()])
  } catch (err) {
    toast.add({ title: apiError(err).message ?? 'Không thể thực hiện lúc này. Vui lòng thử lại.', color: 'error' })
  } finally {
    busy.value = false
  }
}

const renew = () => act(
  () => apiFetch(`/api/subscriptions/${id}/renew`, { method: 'POST' }),
  sub => `Đã gia hạn. Thanh toán tiếp theo: ${formatLocalDateTime(sub.nextBillingDate)}`,
)
const remove = () => act(
  () => apiFetch(`/api/subscriptions/${id}`, { method: 'DELETE' }),
  sub => `Đã xóa “${sub.name}”. Có thể khôi phục trong ${restoreWindowDays} ngày.`,
)
const restore = () => act(
  () => apiFetch(`/api/subscriptions/${id}/restore`, { method: 'POST' }),
  sub => `Đã khôi phục “${sub.name}”.`,
)

const fieldLabels: Record<string, string> = {
  name: 'Tên', provider: 'Nhà cung cấp', category: 'Nhóm', amount: 'Số tiền', currency: 'Tiền tệ',
  billingCycle: 'Chu kỳ', nextBillingDate: 'Thanh toán tiếp theo', startedAt: 'Ngày bắt đầu',
  timezone: 'Múi giờ', status: 'Trạng thái', reminderDays: 'Nhắc trước', notes: 'Ghi chú',
}
</script>

<template>
  <section class="detail-page" aria-labelledby="detail-title">
    <NuxtLink class="form-back-link" to="/subscriptions">← Quay lại gói định kỳ</NuxtLink>

    <div v-if="error" class="detail-error" role="alert">
      <h1 id="detail-title">{{ error.statusCode === 404 ? 'Không tìm thấy gói định kỳ' : 'Không tải được gói định kỳ' }}</h1>
      <UButton v-if="error.statusCode !== 404" variant="outline" @click="() => refresh()">Thử lại</UButton>
    </div>

    <template v-else-if="subscription">
      <UAlert
        v-if="subscription.deletedAt"
        :color="subscription.restorableUntil ? 'warning' : 'neutral'"
        variant="subtle"
        :title="subscription.restorableUntil
          ? `Đã xóa. Có thể khôi phục đến ${formatInstant(subscription.restorableUntil, accountTimezone)}.`
          : `Đã xóa quá ${restoreWindowDays} ngày. Bản ghi và lịch sử chỉ còn để xem.`"
        class="detail-banner"
      >
        <template v-if="subscription.restorableUntil" #actions>
          <UButton :loading="busy" @click="restore">Khôi phục</UButton>
        </template>
      </UAlert>

      <header class="page-header detail-header">
        <div>
          <h1 id="detail-title">{{ subscription.name }}</h1>
          <p class="subhead">{{ [subscription.provider, subscription.category].filter(Boolean).join(' · ') || 'Chưa có nhà cung cấp hoặc nhóm' }}</p>
        </div>
        <div v-if="!subscription.deletedAt" class="detail-actions">
          <UButton v-if="subscription.status === 'ACTIVE'" icon="i-lucide-refresh-cw" @click="renewOpen = true">Đánh dấu đã gia hạn</UButton>
          <UButton :to="`/subscriptions/${id}/edit`" icon="i-lucide-pencil" color="neutral" variant="outline">Sửa</UButton>
          <UButton icon="i-lucide-trash-2" color="error" variant="outline" @click="deleteOpen = true">Xóa</UButton>
        </div>
      </header>

      <dl class="detail-grid">
        <div><dt>Trạng thái</dt><dd><SubscriptionsStatusBadge :status="subscription.status" /></dd></div>
        <div><dt>Số tiền</dt><dd>{{ formatMoney(subscription.amount, subscription.currency) }} · {{ billingCycleLabels[subscription.billingCycle] }}</dd></div>
        <div>
          <dt>Thanh toán tiếp theo</dt>
          <dd>{{ formatLocalDateTime(subscription.nextBillingDate) }} <small>{{ subscription.timezone || accountTimezone }}</small></dd>
        </div>
        <div><dt>Ngày bắt đầu</dt><dd>{{ subscription.startedAt ? formatLocalDateTime(subscription.startedAt) : '—' }}</dd></div>
        <div><dt>Nhắc trước</dt><dd>{{ subscription.reminderDays }} ngày</dd></div>
        <div class="detail-wide"><dt>Ghi chú</dt><dd>{{ subscription.notes || '—' }}</dd></div>
      </dl>

      <RecordsHistoryList :events="history" :field-labels="fieldLabels" :time-zone="accountTimezone" />

      <UModal v-model:open="renewOpen" title="Đánh dấu đã gia hạn?">
        <template #body>
          <p>Nếu gia hạn trước hạn, ngày thanh toán mới tính từ ngày đến hạn hiện tại ({{ formatLocalDateTime(subscription.nextBillingDate) }}).</p>
          <p>Nếu đã quá hạn, ngày mới tính từ thời điểm bạn bấm gia hạn. Cộng thêm một {{ subscription.billingCycle === 'YEARLY' ? 'năm' : 'tháng' }}.</p>
        </template>
        <template #footer>
          <UButton color="neutral" variant="outline" @click="renewOpen = false">Hủy</UButton>
          <UButton :loading="busy" @click="renew">Gia hạn</UButton>
        </template>
      </UModal>

      <UModal v-model:open="deleteOpen" :title="`Xóa “${subscription.name}”?`">
        <template #body>
          <p>{{ formatMoney(subscription.amount, subscription.currency) }} · {{ billingCycleLabels[subscription.billingCycle] }} · đến hạn {{ formatLocalDateTime(subscription.nextBillingDate) }}</p>
          <p>Bạn có thể khôi phục trong {{ restoreWindowDays }} ngày. Lịch sử luôn được giữ lại.</p>
        </template>
        <template #footer>
          <UButton color="neutral" variant="outline" @click="deleteOpen = false">Hủy</UButton>
          <UButton color="error" :loading="busy" @click="remove">Xóa gói định kỳ</UButton>
        </template>
      </UModal>
    </template>
  </section>
</template>
