<script setup lang="ts">
import type { Paginated } from '#shared/types/domain'

/** The fields every soft-deletable record DTO shares; pages cast `item` in the detail slot for the rest. */
type T = { id: string, name: string, deletedAt: string | null, restorableUntil: string | null }

const props = defineProps<{
  /** API collection and page path segment, e.g. `subscriptions`. */
  resource: string
  title: string
  backLabel: string
  emptyText: string
  sortBy?: string
}>()
defineSlots<{ detail?: (props: { item: T }) => unknown }>()

const toast = useToast()
const accountTimezone = useAccountTimezone()
const page = ref(1)
const { data, status, error, refresh } = await useApiFetch<Paginated<T>>(`/api/${props.resource}`, {
  query: computed(() => ({ deleted: 'true', sortBy: props.sortBy, page: page.value })),
})
const items = computed(() => data.value?.data ?? [])
const restoringId = ref<string | null>(null)

async function restore(item: T) {
  restoringId.value = item.id
  try {
    await apiFetch(`/api/${props.resource}/${item.id}/restore`, { method: 'POST' })
    toast.add({ title: `Đã khôi phục “${item.name}”.`, color: 'success' })
    await refresh()
  } catch (err) {
    toast.add({ title: apiError(err).message ?? 'Không thể khôi phục lúc này. Vui lòng thử lại.', color: 'error' })
  } finally {
    restoringId.value = null
  }
}
</script>

<template>
  <section class="deleted-page" aria-labelledby="deleted-title">
    <NuxtLink class="form-back-link" :to="`/${resource}`">← {{ backLabel }}</NuxtLink>
    <header class="page-header">
      <div>
        <h1 id="deleted-title">{{ title }}</h1>
        <p class="subhead">Khôi phục trong 7 ngày sau khi xóa. Sau đó bản ghi và lịch sử chỉ còn để xem.</p>
      </div>
    </header>

    <div v-if="error" class="deleted-state" role="alert">
      <p>Không tải được danh sách.</p>
      <UButton variant="outline" @click="() => refresh()">Thử lại</UButton>
    </div>
    <p v-else-if="status === 'pending' && !data" class="deleted-state" role="status">Đang tải…</p>
    <p v-else-if="!items.length" class="deleted-state">{{ emptyText }}</p>
    <ul v-else class="deleted-list">
      <li v-for="item in items" :key="item.id">
        <div class="deleted-copy">
          <NuxtLink :to="`/${resource}/${item.id}`"><strong>{{ item.name }}</strong></NuxtLink>
          <small>
            <slot name="detail" :item="item" />{{ `${$slots.detail ? 'xóa' : 'Xóa'} lúc ${formatInstant(item.deletedAt!, accountTimezone)} · ` }}{{ item.restorableUntil ? `khôi phục được đến ${formatInstant(item.restorableUntil, accountTimezone)}` : 'đã quá hạn khôi phục' }}
          </small>
        </div>
        <UButton v-if="item.restorableUntil" variant="outline" :loading="restoringId === item.id" @click="restore(item)">Khôi phục</UButton>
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
