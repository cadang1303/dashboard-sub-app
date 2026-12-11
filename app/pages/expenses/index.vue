<script setup lang="ts">
import type { ExpenseDto, Paginated } from '#shared/types/domain'

definePageMeta({ layout: 'dashboard' })
useHead({ title: 'Chi tiêu · MyRenewals' })

const route = useRoute()
const router = useRouter()
const qStr = (key: string) => typeof route.query[key] === 'string' ? route.query[key] as string : ''
const search = ref(qStr('search'))
const month = ref(qStr('month'))
const page = ref(Math.max(1, Number(qStr('page') || '1') || 1))
watch([search, month], () => { page.value = 1 })
watch([search, month, page], () => {
  const next: Record<string, string> = {}
  if (page.value > 1) next.page = String(page.value)
  if (search.value) next.search = search.value
  if (month.value) next.month = month.value
  router.replace({ query: next })
})

const { data, status, error, refresh } = await useApiFetch<Paginated<ExpenseDto>>('/api/expenses', {
  query: computed(() => ({ search: search.value.trim() || undefined, month: month.value || undefined, page: page.value })),
})
const items = computed(() => data.value?.data ?? [])
const totalItems = computed(() => data.value?.meta.totalItems ?? 0)
</script>

<template>
  <section class="list-page" aria-labelledby="expenses-title">
    <header class="page-header list-header">
      <div class="list-title-wrap">
        <span class="list-title-marker" aria-hidden="true" />
        <div>
          <p class="eyebrow">Ngân sách tháng</p>
          <h1 id="expenses-title">Chi tiêu</h1>
          <p class="subhead">Khoản chi một lần, tính vào hạn mức của tháng có ngày chi.</p>
        </div>
      </div>
      <div class="list-header-actions">
        <UButton to="/expenses/deleted" color="neutral" variant="ghost" icon="i-lucide-archive-restore">Đã xóa</UButton>
        <UButton to="/expenses/new" class="add-record-button" icon="i-lucide-plus">Thêm khoản chi</UButton>
      </div>
    </header>

    <section class="list-toolbar compact-toolbar" aria-label="Tìm và lọc khoản chi">
      <div class="search-field">
        <label for="expense-search">Tìm theo tên</label>
        <UInput id="expense-search" v-model="search" type="search" icon="i-lucide-search" placeholder="Ví dụ: Sửa xe" />
      </div>
      <div class="filter-field">
        <label for="expense-month">Tháng</label>
        <UInput id="expense-month" v-model="month" type="month" />
      </div>
    </section>

    <div class="list-summary" role="status" aria-live="polite">
      <strong>{{ totalItems }}</strong>
      <span>khoản chi</span>
    </div>

    <div v-if="error" class="deleted-state" role="alert">
      <p>Không tải được danh sách.</p>
      <UButton variant="outline" @click="() => refresh()">Thử lại</UButton>
    </div>
    <p v-else-if="status === 'pending' && !data" class="deleted-state" role="status">Đang tải…</p>
    <p v-else-if="!items.length" class="deleted-state" role="status">
      {{ search || month ? 'Không có khoản chi phù hợp.' : 'Chưa có khoản chi nào.' }}
    </p>
    <ul v-else class="deleted-list" aria-live="polite">
      <li v-for="item in items" :key="item.id">
        <div class="deleted-copy">
          <NuxtLink :to="`/expenses/${item.id}`"><strong>{{ item.name }}</strong></NuxtLink>
          <small>{{ formatLocalDateTime(item.spentAt) }}{{ item.notes ? ` · ${item.notes}` : '' }}</small>
        </div>
        <strong class="renewal-price">{{ formatMoney(item.amount, item.currency) }}</strong>
      </li>
    </ul>
    <UPagination
      v-if="(data?.meta.totalPages ?? 0) > 1"
      v-model:page="page"
      :total="data!.meta.totalItems"
      :items-per-page="data!.meta.limit"
      class="deleted-pagination"
    />
  </section>
</template>
