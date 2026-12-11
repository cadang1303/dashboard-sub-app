<script setup lang="ts">
import { pickerCurrencies } from '#shared/constants'
import type { Paginated, WarrantyDto } from '#shared/types/domain'

definePageMeta({ layout: 'dashboard' })
useHead({ title: 'Bảo hành · MyRenewals' })

const route = useRoute()
const router = useRouter()
const accountTimezone = useAccountTimezone()
const defaultSort = 'warrantyEndsAt:asc'
const qStr = (key: string, fallback = '') => typeof route.query[key] === 'string' ? route.query[key] as string : fallback
const page = ref(Math.max(1, Number(qStr('page', '1')) || 1))
const filters = reactive({
  search: qStr('search'),
  sort: qStr('sort', defaultSort),
  endFrom: qStr('endFrom'),
  endTo: qStr('endTo'),
  purchaseFrom: qStr('purchaseFrom'),
  purchaseTo: qStr('purchaseTo'),
  currency: qStr('currency', 'ALL'),
  priceMin: qStr('priceMin'),
  priceMax: qStr('priceMax'),
})
const showAdvanced = ref(Boolean(filters.endFrom || filters.endTo || filters.purchaseFrom || filters.purchaseTo || filters.currency !== 'ALL'))
watch(filters, () => { page.value = 1 })
watch([filters, page], () => {
  const next: Record<string, string> = {}
  if (page.value > 1) next.page = String(page.value)
  if (filters.search) next.search = filters.search
  if (filters.sort !== defaultSort) next.sort = filters.sort
  if (filters.endFrom) next.endFrom = filters.endFrom
  if (filters.endTo) next.endTo = filters.endTo
  if (filters.purchaseFrom) next.purchaseFrom = filters.purchaseFrom
  if (filters.purchaseTo) next.purchaseTo = filters.purchaseTo
  if (filters.currency !== 'ALL') {
    next.currency = filters.currency
    if (filters.priceMin) next.priceMin = filters.priceMin
    if (filters.priceMax) next.priceMax = filters.priceMax
  }
  router.replace({ query: next })
})

const sortOptions = [
  { label: 'Hết bảo hành sớm nhất', value: 'warrantyEndsAt:asc' },
  { label: 'Hết bảo hành muộn nhất', value: 'warrantyEndsAt:desc' },
  { label: 'Tên A–Z', value: 'name:asc' },
  { label: 'Mới thêm', value: 'createdAt:desc' },
]
const currencyOptions = [{ label: 'Chọn tiền tệ', value: 'ALL' }, ...pickerCurrencies.map(value => ({ label: value, value }))]

// Date inputs give YYYY-MM-DD; ranges cover the whole local day.
const query = computed(() => {
  const [sortBy, sortOrder] = filters.sort.split(':')
  const priced = filters.currency !== 'ALL'
  const entries: [string, string | number | undefined][] = [
    ['page', page.value],
    ['sortBy', sortBy],
    ['sortOrder', sortOrder],
    ['search', filters.search.trim() || undefined],
    ['endFrom', filters.endFrom ? `${filters.endFrom}T00:00:00` : undefined],
    ['endTo', filters.endTo ? `${filters.endTo}T23:59:59` : undefined],
    ['purchaseFrom', filters.purchaseFrom ? `${filters.purchaseFrom}T00:00:00` : undefined],
    ['purchaseTo', filters.purchaseTo ? `${filters.purchaseTo}T23:59:59` : undefined],
    ['currency', priced ? filters.currency : undefined],
    ['priceMin', priced && filters.priceMin.trim() ? filters.priceMin.trim() : undefined],
    ['priceMax', priced && filters.priceMax.trim() ? filters.priceMax.trim() : undefined],
  ]
  return Object.fromEntries(entries.filter(([, value]) => value !== undefined))
})

const { data, status, error, refresh } = await useApiFetch<Paginated<WarrantyDto>>('/api/warranties', { query })
const rows = computed(() => data.value?.data ?? [])
const totalItems = computed(() => data.value?.meta.totalItems ?? 0)
const hasFilters = computed(() => Object.keys(query.value).some(key => !['page', 'sortBy', 'sortOrder'].includes(key)))

const columns = [
  { accessorKey: 'name', header: 'Tài sản' },
  { accessorKey: 'purchaseDate', header: 'Ngày mua' },
  { accessorKey: 'warrantyEndsAt', header: 'Hết bảo hành' },
  { accessorKey: 'state', header: 'Tình trạng' },
]

function clearFilters() {
  Object.assign(filters, { search: '', endFrom: '', endTo: '', purchaseFrom: '', purchaseTo: '', currency: 'ALL', priceMin: '', priceMax: '' })
}

const identity = (warranty: WarrantyDto) => [warranty.brand, warranty.model].filter(Boolean).join(' ') || warranty.category
</script>

<template>
  <section class="list-page" aria-labelledby="warranties-title">
    <header class="page-header list-header">
      <div class="list-title-wrap">
        <span class="list-title-marker" aria-hidden="true" />
        <div>
          <p class="eyebrow">Quản lý tài sản</p>
          <h1 id="warranties-title">Bảo hành</h1>
          <p class="subhead">Theo dõi ngày mua và ngày hết bảo hành của tài sản.</p>
        </div>
      </div>
      <div class="list-header-actions">
        <UButton to="/warranties/deleted" color="neutral" variant="ghost" icon="i-lucide-archive-restore">Đã xóa</UButton>
        <UButton to="/warranties/new" class="add-record-button" icon="i-lucide-plus">Thêm bảo hành</UButton>
      </div>
    </header>

    <section class="list-toolbar compact-toolbar" aria-label="Tìm và lọc bảo hành">
      <div class="search-field">
        <label for="warranty-search">Tìm theo tên tài sản</label>
        <UInput id="warranty-search" v-model="filters.search" type="search" icon="i-lucide-search" placeholder="Ví dụ: Laptop" />
      </div>
      <div class="filter-field">
        <label for="warranty-sort">Sắp xếp</label>
        <USelect id="warranty-sort" v-model="filters.sort" :items="sortOptions" value-key="value" label-key="label" />
      </div>
      <div class="toolbar-actions">
        <UButton
          color="neutral"
          variant="outline"
          icon="i-lucide-sliders-horizontal"
          :aria-expanded="showAdvanced"
          aria-controls="warranty-advanced-filters"
          @click="showAdvanced = !showAdvanced"
        >
          Bộ lọc khác
        </UButton>
        <UButton v-if="hasFilters" class="clear-filter-button" variant="ghost" @click="clearFilters">Xóa bộ lọc</UButton>
      </div>
    </section>

    <section v-show="showAdvanced" id="warranty-advanced-filters" class="advanced-filters" aria-label="Bộ lọc khác">
      <fieldset class="filter-group">
        <legend>Hết bảo hành</legend>
        <div class="filter-range">
          <UInput v-model="filters.endFrom" type="date" aria-label="Hết bảo hành từ ngày" />
          <UInput v-model="filters.endTo" type="date" aria-label="Hết bảo hành đến ngày" />
        </div>
      </fieldset>
      <fieldset class="filter-group">
        <legend>Ngày mua</legend>
        <div class="filter-range">
          <UInput v-model="filters.purchaseFrom" type="date" aria-label="Mua từ ngày" />
          <UInput v-model="filters.purchaseTo" type="date" aria-label="Mua đến ngày" />
        </div>
      </fieldset>
      <fieldset class="filter-group">
        <legend>Khoảng giá mua (một tiền tệ)</legend>
        <USelect v-model="filters.currency" :items="currencyOptions" value-key="value" label-key="label" aria-label="Tiền tệ của khoảng giá" />
        <div class="filter-range">
          <UInput v-model="filters.priceMin" inputmode="decimal" placeholder="Từ" aria-label="Giá từ" :disabled="filters.currency === 'ALL'" />
          <UInput v-model="filters.priceMax" inputmode="decimal" placeholder="Đến" aria-label="Giá đến" :disabled="filters.currency === 'ALL'" />
        </div>
      </fieldset>
    </section>

    <div class="list-summary" role="status" aria-live="polite">
      <strong>{{ totalItems }}</strong>
      <span>bảo hành</span>
      <span class="list-timezone">Tình trạng tính theo múi giờ bản ghi (mặc định {{ accountTimezone }}).</span>
    </div>

    <div v-if="error" class="empty-state" role="alert">
      <h2>{{ error.statusCode === 400 ? 'Bộ lọc chưa hợp lệ' : 'Không tải được danh sách' }}</h2>
      <p>{{ error.statusCode === 400 ? 'Kiểm tra khoảng giá hoặc ngày rồi thử lại.' : 'Kiểm tra kết nối rồi thử lại.' }}</p>
      <UButton variant="outline" @click="() => refresh()">Thử lại</UButton>
    </div>
    <p v-else-if="status === 'pending' && !data" class="empty-state" role="status">Đang tải…</p>
    <div v-else-if="!rows.length && !hasFilters" class="empty-state">
      <h2>Chưa có bảo hành</h2>
      <p>Thêm tài sản đầu tiên để không bỏ lỡ ngày hết bảo hành.</p>
      <UButton to="/warranties/new">Thêm bảo hành</UButton>
    </div>
    <div v-else-if="!rows.length" class="empty-state">
      <h2>Không tìm thấy bảo hành phù hợp</h2>
      <p>Thử tên khác hoặc xóa bộ lọc để xem lại toàn bộ danh sách.</p>
      <UButton variant="outline" @click="clearFilters">Xóa bộ lọc</UButton>
    </div>
    <template v-else>
      <div class="record-table-wrap">
        <UTable :data="rows" :columns="columns" class="record-table">
          <template #name-cell="{ row }">
            <NuxtLink :to="`/warranties/${row.original.id}`" class="record-service-cell service-link">
              <span class="service-initial" aria-hidden="true">{{ row.original.name.slice(0, 1).toUpperCase() }}</span>
              <span class="service-copy">
                <strong>{{ row.original.name }}</strong>
                <small>{{ identity(row.original) }}</small>
              </span>
            </NuxtLink>
          </template>
          <template #purchaseDate-cell="{ row }">
            <span class="record-amount">{{ formatLocalDateTime(row.original.purchaseDate) }}</span>
            <small v-if="row.original.purchasePrice && row.original.currency" class="record-cycle">{{ formatMoney(row.original.purchasePrice, row.original.currency) }}</small>
          </template>
          <template #warrantyEndsAt-cell="{ row }">
            <span class="record-next-date">
              <span class="date-marker" aria-hidden="true" />
              <span>
                {{ formatLocalDateTime(row.original.warrantyEndsAt) }}
                <small class="record-next-timezone">{{ row.original.timezone || accountTimezone }}</small>
              </span>
            </span>
          </template>
          <template #state-cell="{ row }">
            <WarrantiesStateBadge :state="row.original.state" />
          </template>
        </UTable>
      </div>

      <ul class="record-card-list" aria-label="Danh sách bảo hành">
        <li v-for="warranty in rows" :key="warranty.id">
          <article class="record-card">
            <div class="record-card-heading">
              <span class="service-initial" aria-hidden="true">{{ warranty.name.slice(0, 1).toUpperCase() }}</span>
              <NuxtLink :to="`/warranties/${warranty.id}`" class="service-copy service-link">
                <h2>{{ warranty.name }}</h2>
                <small>{{ identity(warranty) }}</small>
              </NuxtLink>
              <WarrantiesStateBadge :state="warranty.state" />
            </div>
            <dl class="record-card-details">
              <div>
                <dt>Hết bảo hành</dt>
                <dd class="record-next-date">
                  <span class="date-marker" aria-hidden="true" />
                  <span>
                    {{ formatLocalDateTime(warranty.warrantyEndsAt) }}
                    <small class="record-next-timezone">{{ warranty.timezone || accountTimezone }}</small>
                  </span>
                </dd>
              </div>
              <div>
                <dt>Ngày mua</dt>
                <dd>{{ formatLocalDateTime(warranty.purchaseDate) }}</dd>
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
        class="list-pagination"
      />
    </template>
  </section>
</template>
