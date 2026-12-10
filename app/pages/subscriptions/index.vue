<script setup lang="ts">
import { pickerCurrencies } from '#shared/constants'
import type { Paginated, SubscriptionDto } from '#shared/types/domain'

definePageMeta({ layout: 'dashboard' })
useHead({ title: 'Gói định kỳ · MyRenewals' })

const accountTimezone = useAccountTimezone()
const page = ref(1)
const filters = reactive({
  search: '',
  status: 'ALL',
  sort: 'nextBillingDate:asc',
  dueFrom: '',
  dueTo: '',
  startFrom: '',
  startTo: '',
  currency: 'ALL',
  amountMin: '',
  amountMax: '',
})
const showAdvanced = ref(false)
watch(filters, () => { page.value = 1 })

const statusOptions = [{ label: 'Tất cả trạng thái', value: 'ALL' }, ...Object.entries(subscriptionStatusLabels).map(([value, label]) => ({ value, label }))]
const sortOptions = [
  { label: 'Thanh toán gần nhất', value: 'nextBillingDate:asc' },
  { label: 'Thanh toán xa nhất', value: 'nextBillingDate:desc' },
  { label: 'Tên A–Z', value: 'name:asc' },
  { label: 'Mới thêm', value: 'createdAt:desc' },
]
const currencyOptions = [{ label: 'Chọn tiền tệ', value: 'ALL' }, ...pickerCurrencies.map(value => ({ label: value, value }))]

// Date inputs give YYYY-MM-DD; ranges cover the whole local day.
const query = computed(() => {
  const [sortBy, sortOrder] = filters.sort.split(':')
  const entries: [string, string | number | undefined][] = [
    ['page', page.value],
    ['sortBy', sortBy],
    ['sortOrder', sortOrder],
    ['search', filters.search.trim() || undefined],
    ['status', filters.status === 'ALL' ? undefined : filters.status],
    ['dueFrom', filters.dueFrom ? `${filters.dueFrom}T00:00:00` : undefined],
    ['dueTo', filters.dueTo ? `${filters.dueTo}T23:59:59` : undefined],
    ['startFrom', filters.startFrom ? `${filters.startFrom}T00:00:00` : undefined],
    ['startTo', filters.startTo ? `${filters.startTo}T23:59:59` : undefined],
    ['currency', filters.currency === 'ALL' ? undefined : filters.currency],
    ['amountMin', filters.currency !== 'ALL' && filters.amountMin.trim() ? filters.amountMin.trim() : undefined],
    ['amountMax', filters.currency !== 'ALL' && filters.amountMax.trim() ? filters.amountMax.trim() : undefined],
  ]
  return Object.fromEntries(entries.filter(([, value]) => value !== undefined))
})

const { data, status, error, refresh } = await useApiFetch<Paginated<SubscriptionDto>>('/api/subscriptions', { query })
const rows = computed(() => data.value?.data ?? [])
const totalItems = computed(() => data.value?.meta.totalItems ?? 0)
const hasFilters = computed(() => Object.keys(query.value).some(key => !['page', 'sortBy', 'sortOrder'].includes(key)))

const columns = [
  { accessorKey: 'name', header: 'Tên gói / nhà cung cấp' },
  { accessorKey: 'amount', header: 'Số tiền' },
  { accessorKey: 'nextBillingDate', header: 'Thanh toán tiếp theo' },
  { accessorKey: 'status', header: 'Trạng thái' },
]

function clearFilters() {
  Object.assign(filters, { search: '', status: 'ALL', dueFrom: '', dueTo: '', startFrom: '', startTo: '', currency: 'ALL', amountMin: '', amountMax: '' })
}
</script>

<template>
  <section class="subscriptions-page" aria-labelledby="subscriptions-title">
    <header class="page-header subscriptions-header">
      <div class="subscriptions-title-wrap">
        <span class="subscriptions-title-marker" aria-hidden="true" />
        <div>
          <p class="eyebrow">Quản lý định kỳ</p>
          <h1 id="subscriptions-title">Gói định kỳ</h1>
          <p class="subhead">Theo dõi số tiền, chu kỳ và ngày thanh toán tiếp theo.</p>
        </div>
      </div>
      <div class="subscriptions-header-actions">
        <UButton to="/subscriptions/deleted" color="neutral" variant="ghost" icon="i-lucide-archive-restore">Đã xóa</UButton>
        <UButton to="/subscriptions/new" class="add-subscription-button" icon="i-lucide-plus">Thêm gói định kỳ</UButton>
      </div>
    </header>

    <section class="subscriptions-toolbar" aria-label="Tìm và lọc gói định kỳ">
      <div class="subscription-search-field">
        <label for="subscription-search">Tìm theo tên dịch vụ</label>
        <UInput id="subscription-search" v-model="filters.search" type="search" icon="i-lucide-search" placeholder="Ví dụ: Mizu Music" />
      </div>
      <div class="filter-field">
        <label for="subscription-status">Trạng thái</label>
        <USelect id="subscription-status" v-model="filters.status" :items="statusOptions" value-key="value" label-key="label" />
      </div>
      <div class="filter-field">
        <label for="subscription-sort">Sắp xếp</label>
        <USelect id="subscription-sort" v-model="filters.sort" :items="sortOptions" value-key="value" label-key="label" />
      </div>
      <div class="toolbar-actions">
        <UButton
          color="neutral"
          variant="outline"
          icon="i-lucide-sliders-horizontal"
          :aria-expanded="showAdvanced"
          aria-controls="advanced-filters"
          @click="showAdvanced = !showAdvanced"
        >
          Bộ lọc khác
        </UButton>
        <UButton v-if="hasFilters" class="clear-filter-button" variant="ghost" @click="clearFilters">Xóa bộ lọc</UButton>
      </div>
    </section>

    <section v-show="showAdvanced" id="advanced-filters" class="advanced-filters" aria-label="Bộ lọc khác">
      <fieldset class="filter-group">
        <legend>Thanh toán tiếp theo</legend>
        <div class="filter-range">
          <UInput v-model="filters.dueFrom" type="date" aria-label="Thanh toán từ ngày" />
          <UInput v-model="filters.dueTo" type="date" aria-label="Thanh toán đến ngày" />
        </div>
      </fieldset>
      <fieldset class="filter-group">
        <legend>Ngày bắt đầu</legend>
        <div class="filter-range">
          <UInput v-model="filters.startFrom" type="date" aria-label="Bắt đầu từ ngày" />
          <UInput v-model="filters.startTo" type="date" aria-label="Bắt đầu đến ngày" />
        </div>
      </fieldset>
      <fieldset class="filter-group">
        <legend>Khoảng giá (một tiền tệ)</legend>
        <USelect v-model="filters.currency" :items="currencyOptions" value-key="value" label-key="label" aria-label="Tiền tệ của khoảng giá" />
        <div class="filter-range">
          <UInput v-model="filters.amountMin" inputmode="decimal" placeholder="Từ" aria-label="Giá từ" :disabled="filters.currency === 'ALL'" />
          <UInput v-model="filters.amountMax" inputmode="decimal" placeholder="Đến" aria-label="Giá đến" :disabled="filters.currency === 'ALL'" />
        </div>
      </fieldset>
    </section>

    <div class="subscription-list-summary" role="status" aria-live="polite">
      <strong>{{ totalItems }}</strong>
      <span>gói định kỳ</span>
      <span class="subscription-timezone">Ngày giờ hiển thị nguyên văn theo múi giờ bản ghi (mặc định {{ accountTimezone }}).</span>
    </div>

    <div v-if="error" class="subscription-empty-state" role="alert">
      <h2>{{ error.statusCode === 400 ? 'Bộ lọc chưa hợp lệ' : 'Không tải được danh sách' }}</h2>
      <p>{{ error.statusCode === 400 ? 'Kiểm tra khoảng giá hoặc ngày rồi thử lại.' : 'Kiểm tra kết nối rồi thử lại.' }}</p>
      <UButton variant="outline" @click="() => refresh()">Thử lại</UButton>
    </div>
    <p v-else-if="status === 'pending' && !data" class="subscription-empty-state" role="status">Đang tải…</p>
    <div v-else-if="!rows.length && !hasFilters" class="subscription-empty-state">
      <h2>Chưa có gói định kỳ</h2>
      <p>Thêm gói đầu tiên để theo dõi ngày thanh toán và chi phí.</p>
      <UButton to="/subscriptions/new">Thêm gói định kỳ</UButton>
    </div>
    <div v-else-if="!rows.length" class="subscription-empty-state">
      <h2>Không tìm thấy gói phù hợp</h2>
      <p>Thử tên khác hoặc xóa bộ lọc để xem lại toàn bộ danh sách.</p>
      <UButton variant="outline" @click="clearFilters">Xóa bộ lọc</UButton>
    </div>
    <template v-else>
      <div class="subscription-table-wrap">
        <UTable :data="rows" :columns="columns" class="subscription-table">
          <template #name-cell="{ row }">
            <NuxtLink :to="`/subscriptions/${row.original.id}`" class="subscription-service-cell service-link">
              <span class="service-initial" aria-hidden="true">{{ row.original.name.slice(0, 1) }}</span>
              <span class="service-copy">
                <strong>{{ row.original.name }}</strong>
                <small v-if="row.original.provider">{{ row.original.provider }}</small>
                <small v-if="row.original.category">{{ row.original.category }}</small>
              </span>
            </NuxtLink>
          </template>
          <template #amount-cell="{ row }">
            <span class="subscription-amount">{{ formatMoney(row.original.amount, row.original.currency) }}</span>
            <small class="subscription-cycle">{{ billingCycleLabels[row.original.billingCycle] }}</small>
          </template>
          <template #nextBillingDate-cell="{ row }">
            <span class="subscription-next-date">
              <span class="date-marker" aria-hidden="true" />
              <span>
                {{ formatLocalDateTime(row.original.nextBillingDate) }}
                <small class="subscription-next-timezone">{{ row.original.timezone || accountTimezone }}</small>
              </span>
            </span>
          </template>
          <template #status-cell="{ row }">
            <SubscriptionsStatusBadge :status="row.original.status" />
          </template>
        </UTable>
      </div>

      <ul class="subscription-card-list" aria-label="Danh sách gói định kỳ">
        <li v-for="subscription in rows" :key="subscription.id">
          <article class="subscription-card">
            <div class="subscription-card-heading">
              <span class="service-initial" aria-hidden="true">{{ subscription.name.slice(0, 1) }}</span>
              <NuxtLink :to="`/subscriptions/${subscription.id}`" class="service-copy service-link">
                <h2>{{ subscription.name }}</h2>
                <small v-if="subscription.provider">{{ subscription.provider }}</small>
                <small v-if="subscription.category">{{ subscription.category }}</small>
              </NuxtLink>
              <SubscriptionsStatusBadge :status="subscription.status" />
            </div>
            <dl class="subscription-card-details">
              <div>
                <dt>Số tiền · {{ billingCycleLabels[subscription.billingCycle] }}</dt>
                <dd>{{ formatMoney(subscription.amount, subscription.currency) }}</dd>
              </div>
              <div>
                <dt>Thanh toán tiếp theo</dt>
                <dd class="subscription-next-date">
                  <span class="date-marker" aria-hidden="true" />
                  <span>
                    {{ formatLocalDateTime(subscription.nextBillingDate) }}
                    <small class="subscription-next-timezone">{{ subscription.timezone || accountTimezone }}</small>
                  </span>
                </dd>
              </div>
            </dl>
          </article>
        </li>
      </ul>

      <UPagination
        v-if="(data?.meta.totalPages ?? 0) > 1"
        v-model:page="page"
        :total="totalItems"
        :items-per-page="data!.meta.limit"
        class="subscription-pagination"
      />
    </template>
  </section>
</template>
