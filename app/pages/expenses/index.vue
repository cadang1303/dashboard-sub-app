<script setup lang="ts">
import type { ExpenseDto, Paginated } from '#shared/types/domain'

definePageMeta({ layout: 'dashboard' })
useHead({ title: 'Chi tiêu · MyRenewals' })

const search = ref('')
const month = ref('')
const page = ref(1)
watch([search, month], () => { page.value = 1 })

const { data, status, error, refresh } = await useApiFetch<Paginated<ExpenseDto>>('/api/expenses', {
  query: computed(() => ({ search: search.value.trim() || undefined, month: month.value || undefined, page: page.value })),
})
const items = computed(() => data.value?.data ?? [])
</script>

<template>
  <section class="subscriptions-page" aria-labelledby="expenses-title">
    <header class="page-header subscriptions-header">
      <div class="subscriptions-title-wrap">
        <span class="subscriptions-title-marker" aria-hidden="true" />
        <div>
          <p class="eyebrow">Ngân sách tháng</p>
          <h1 id="expenses-title">Chi tiêu</h1>
          <p class="subhead">Khoản chi một lần, tính vào hạn mức của tháng có ngày chi.</p>
        </div>
      </div>
      <div class="subscriptions-header-actions">
        <UButton to="/expenses/deleted" color="neutral" variant="ghost" icon="i-lucide-archive-restore">Đã xóa</UButton>
        <UButton to="/expenses/new" icon="i-lucide-plus">Thêm khoản chi</UButton>
      </div>
    </header>

    <section class="subscriptions-toolbar warranty-toolbar" aria-label="Tìm và lọc khoản chi">
      <div class="subscription-search-field">
        <label for="expense-search">Tìm theo tên</label>
        <UInput id="expense-search" v-model="search" type="search" icon="i-lucide-search" placeholder="Ví dụ: Sửa xe" />
      </div>
      <div class="filter-field">
        <label for="expense-month">Tháng</label>
        <UInput id="expense-month" v-model="month" type="month" />
      </div>
    </section>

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
