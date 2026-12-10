<script setup lang="ts">
import { restoreWindowDays } from '#shared/constants'
import type { AuditEventDto, WarrantyDto } from '#shared/types/domain'

definePageMeta({ layout: 'dashboard' })

const id = useRoute().params.id as string
const toast = useToast()
const accountTimezone = useAccountTimezone()

const { data, error, refresh } = await useApiFetch<{ data: WarrantyDto }>(`/api/warranties/${id}`)
const { data: historyData, refresh: refreshHistory } = await useApiFetch<{ data: AuditEventDto[] }>(`/api/warranties/${id}/history`)
const warranty = computed(() => data.value?.data)
const history = computed(() => historyData.value?.data ?? [])
useHead({ title: () => `${warranty.value?.name ?? 'Bảo hành'} · MyRenewals` })

const deleteOpen = ref(false)
const busy = ref(false)

async function act(request: () => Promise<{ data: WarrantyDto }>, success: (item: WarrantyDto) => string) {
  busy.value = true
  try {
    const { data: updated } = await request()
    toast.add({ title: success(updated), color: 'success' })
    deleteOpen.value = false
    await Promise.all([refresh(), refreshHistory()])
  } catch (err) {
    toast.add({ title: apiError(err).message ?? 'Không thể thực hiện lúc này. Vui lòng thử lại.', color: 'error' })
  } finally {
    busy.value = false
  }
}

const remove = () => act(
  () => apiFetch(`/api/warranties/${id}`, { method: 'DELETE' }),
  item => `Đã xóa “${item.name}”. Có thể khôi phục trong ${restoreWindowDays} ngày.`,
)
const restore = () => act(
  () => apiFetch(`/api/warranties/${id}/restore`, { method: 'POST' }),
  item => `Đã khôi phục “${item.name}”.`,
)

const fieldLabels: Record<string, string> = {
  name: 'Tên', category: 'Nhóm', brand: 'Thương hiệu', model: 'Mẫu', seller: 'Nơi bán', serialNumber: 'Số serial',
  purchaseDate: 'Ngày mua', warrantyEndsAt: 'Hết bảo hành', timezone: 'Múi giờ', purchasePrice: 'Giá mua',
  currency: 'Tiền tệ', notes: 'Ghi chú',
}
</script>

<template>
  <section class="detail-page" aria-labelledby="detail-title">
    <NuxtLink class="form-back-link" to="/warranties">← Quay lại bảo hành</NuxtLink>

    <div v-if="error" class="detail-error" role="alert">
      <h1 id="detail-title">{{ error.statusCode === 404 ? 'Không tìm thấy bảo hành' : 'Không tải được bảo hành' }}</h1>
      <UButton v-if="error.statusCode !== 404" variant="outline" @click="() => refresh()">Thử lại</UButton>
    </div>

    <template v-else-if="warranty">
      <UAlert
        v-if="warranty.deletedAt"
        :color="warranty.restorableUntil ? 'warning' : 'neutral'"
        variant="subtle"
        :title="warranty.restorableUntil
          ? `Đã xóa. Có thể khôi phục đến ${formatInstant(warranty.restorableUntil, accountTimezone)}.`
          : `Đã xóa quá ${restoreWindowDays} ngày. Bản ghi và lịch sử chỉ còn để xem.`"
        class="detail-banner"
      >
        <template v-if="warranty.restorableUntil" #actions>
          <UButton :loading="busy" @click="restore">Khôi phục</UButton>
        </template>
      </UAlert>

      <header class="page-header detail-header">
        <div>
          <h1 id="detail-title">{{ warranty.name }}</h1>
          <p class="subhead">{{ [warranty.category, warranty.brand, warranty.model].filter(Boolean).join(' · ') }}</p>
        </div>
        <div v-if="!warranty.deletedAt" class="detail-actions">
          <UButton :to="`/warranties/${id}/edit`" icon="i-lucide-pencil" color="neutral" variant="outline">Sửa</UButton>
          <UButton icon="i-lucide-trash-2" color="error" variant="outline" @click="deleteOpen = true">Xóa</UButton>
        </div>
      </header>

      <dl class="detail-grid">
        <div><dt>Tình trạng</dt><dd><WarrantiesStateBadge :state="warranty.state" /></dd></div>
        <div>
          <dt>Hết bảo hành</dt>
          <dd>{{ formatLocalDateTime(warranty.warrantyEndsAt) }} <small>{{ warranty.timezone || accountTimezone }}</small></dd>
        </div>
        <div><dt>Ngày mua</dt><dd>{{ formatLocalDateTime(warranty.purchaseDate) }}</dd></div>
        <div>
          <dt>Giá mua</dt>
          <dd>{{ warranty.purchasePrice && warranty.currency ? formatMoney(warranty.purchasePrice, warranty.currency) : '—' }}</dd>
        </div>
        <div><dt>Nơi bán</dt><dd>{{ warranty.seller || '—' }}</dd></div>
        <div><dt>Số serial</dt><dd>{{ warranty.serialNumber || '—' }}</dd></div>
        <div class="detail-wide"><dt>Ghi chú</dt><dd>{{ warranty.notes || '—' }}</dd></div>
      </dl>

      <RecordsHistoryList :events="history" :field-labels="fieldLabels" :time-zone="accountTimezone" />

      <UModal v-model:open="deleteOpen" :title="`Xóa “${warranty.name}”?`">
        <template #body>
          <p>{{ [warranty.brand, warranty.model].filter(Boolean).join(' ') || warranty.category }} · hết bảo hành {{ formatLocalDateTime(warranty.warrantyEndsAt) }}</p>
          <p>Bạn có thể khôi phục trong {{ restoreWindowDays }} ngày. Lịch sử luôn được giữ lại.</p>
        </template>
        <template #footer>
          <UButton color="neutral" variant="outline" @click="deleteOpen = false">Hủy</UButton>
          <UButton color="error" :loading="busy" @click="remove">Xóa bảo hành</UButton>
        </template>
      </UModal>
    </template>
  </section>
</template>
