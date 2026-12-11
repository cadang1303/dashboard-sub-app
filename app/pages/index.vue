<script setup lang="ts">
import type { DashboardSummaryDto } from '#shared/types/domain'

definePageMeta({ layout: 'dashboard' })
useHead({ title: 'Tổng quan · MyRenewals' })

const accountTimezone = useAccountTimezone()
const { data, error, status, refresh } = await useApiFetch<{ data: DashboardSummaryDto }>('/api/dashboard/summary', { key: 'dashboard-summary' })
const summary = computed(() => data.value?.data)
const budget = computed(() => summary.value?.budget)

const dateLabel = computed(() => new Intl.DateTimeFormat('vi-VN', {
  timeZone: accountTimezone.value, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
}).format(new Date()))
// Display-only ratio; amounts themselves stay exact decimal strings.
const capUsedPercent = computed(() => budget.value?.cap ? Math.round(Number(budget.value.total) / Number(budget.value.cap) * 100) : 0)
const isEmpty = computed(() => summary.value && !summary.value.activeSubscriptions && !summary.value.previewTotal && !summary.value.activity.length)

const actionLabels: Record<string, string> = { CREATE: 'Đã thêm', UPDATE: 'Đã sửa', RENEW: 'Đã gia hạn', DELETE: 'Đã xóa', RESTORE: 'Đã khôi phục' }
const entityPaths: Record<string, string> = { SUBSCRIPTION: '/subscriptions', WARRANTY: '/warranties', EXPENSE: '/expenses' }
</script>

<template>
  <section class="dashboard-page" aria-labelledby="dashboard-title">
    <header class="page-header">
      <div>
        <p class="eyebrow">{{ dateLabel }}</p>
        <h1 id="dashboard-title">Tình hình định kỳ</h1>
        <p class="subhead">Chi phí tháng, hạn mức và những mốc sắp tới.</p>
      </div>
      <UButton to="/subscriptions/new" color="primary" icon="i-lucide-plus" class="add-record-button">Thêm gói định kỳ</UButton>
    </header>

    <div v-if="error" class="empty-state" role="alert">
      <h2>Không tải được tổng quan</h2>
      <p>Kiểm tra kết nối rồi thử lại.</p>
      <UButton variant="outline" @click="() => refresh()">Thử lại</UButton>
    </div>
    <p v-else-if="status === 'pending' && !summary" class="empty-state" role="status">Đang tải…</p>

    <template v-else-if="summary && budget">
      <NotificationsReminderList />
      <UAlert
        v-if="budget.status === 'OVER' || budget.status === 'AT'"
        :color="budget.status === 'OVER' ? 'error' : 'warning'"
        variant="subtle"
        :title="budget.status === 'OVER' ? `Đã vượt hạn mức tháng ${formatMoney(budget.overage!, budget.currency)}` : 'Đã chạm hạn mức tháng'"
        class="detail-banner"
      />
      <UAlert
        v-if="budget.missingRates.length"
        color="neutral"
        variant="subtle"
        :title="`Chưa có tỷ giá cho ${budget.missingRates.join(', ')}; các khoản này chưa được tính vào tổng.`"
        class="detail-banner"
      />

      <section class="dash-statement" aria-label="Chi phí định kỳ và hạn mức tháng">
        <div class="statement-primary">
          <p class="statement-kicker">Tổng chi phí định kỳ</p>
          <p class="statement-amount">{{ formatMoney(budget.recurringTotal, budget.currency) }}</p>
          <p class="statement-period">Tương đương theo tháng · {{ budget.currency }}</p>
          <div class="statement-facts">
            <span><strong>{{ summary.activeSubscriptions }}</strong> gói đang hoạt động</span>
            <span><strong>{{ summary.warrantiesExpiringSoon }}</strong> bảo hành sắp hết hạn</span>
            <span v-if="budget.expenseTotal !== '0'"><strong>{{ formatMoney(budget.expenseTotal, budget.currency) }}</strong> chi tiêu một lần tháng này</span>
          </div>
          <ul v-if="budget.rates.length" class="rate-list" aria-label="Tỷ giá đang áp dụng">
            <li v-for="rate in budget.rates" :key="rate.from">1 {{ rate.from }} = {{ rate.rate }} {{ rate.to }} · cập nhật {{ formatInstant(rate.observedAt, accountTimezone) }}</li>
          </ul>
        </div>
        <div class="statement-limit" aria-labelledby="monthly-cap-title">
          <p id="monthly-cap-title" class="limit-heading">Hạn mức tháng {{ budget.month.slice(5) }}/{{ budget.month.slice(0, 4) }}</p>
          <template v-if="budget.cap">
            <p class="limit-amount">{{ formatMoney(budget.cap, budget.currency) }}</p>
            <div
              class="cap-track"
              role="progressbar"
              aria-labelledby="monthly-cap-title"
              :aria-valuenow="Math.min(100, capUsedPercent)"
              :aria-valuemin="0"
              :aria-valuemax="100"
              :aria-valuetext="`Đã dùng ${formatMoney(budget.total, budget.currency)} trong hạn mức ${formatMoney(budget.cap, budget.currency)}`"
            >
              <span
                class="cap-fill"
                :class="budget.status === 'OVER' ? 'cap-fill-over' : budget.status === 'AT' ? 'cap-fill-at' : undefined"
                :style="{ width: `${Math.min(100, capUsedPercent)}%` }"
              />
            </div>
            <div class="cap-foot"><span>Đã dùng {{ capUsedPercent }}%</span><span>Còn {{ formatMoney(budget.remaining!, budget.currency) }}</span></div>
            <p class="limit-note">Gồm gói đang hoạt động và chi tiêu một lần trong tháng.</p>
          </template>
          <template v-else>
            <p class="limit-amount">Chưa đặt</p>
            <NuxtLink class="text-link" to="/account/settings">Đặt hạn mức trong cài đặt</NuxtLink>
          </template>
        </div>
      </section>

      <div v-if="isEmpty" class="empty-state">
        <h2>Bắt đầu theo dõi</h2>
        <p>Thêm gói định kỳ hoặc bảo hành để thấy chi phí và các mốc sắp tới.</p>
        <div class="list-header-actions">
          <UButton to="/subscriptions/new" icon="i-lucide-plus">Thêm gói định kỳ</UButton>
          <UButton to="/warranties/new" color="neutral" variant="outline" icon="i-lucide-shield-check">Thêm bảo hành</UButton>
        </div>
      </div>

      <section v-if="summary.dueToday.length" class="due-today" aria-labelledby="due-today-title">
        <h2 id="due-today-title" class="due-label">Đến hạn hôm nay</h2>
        <div class="renewal-list">
          <UpcomingItemRow v-for="item in summary.dueToday" :key="item.id" :item="item" :account-timezone="accountTimezone" :account-currency="budget.currency" />
        </div>
      </section>

      <div class="dash-grid">
        <section class="dash-band upcoming-band" aria-labelledby="upcoming-title">
          <div class="section-heading">
            <h2 id="upcoming-title">Sắp đến hạn</h2>
            <NuxtLink v-if="summary.previewTotal > summary.preview.length" class="text-link" to="/upcoming">Xem tất cả ({{ summary.previewTotal }})</NuxtLink>
          </div>
          <p class="section-note">Tối đa ba mục tiếp theo theo ngày giờ, rồi theo giá.</p>
          <div v-if="summary.preview.length" class="renewal-list">
            <UpcomingItemRow
              v-for="(item, index) in summary.preview"
              :key="item.id"
              :item="item"
              :account-timezone="accountTimezone"
              :account-currency="budget.currency"
              :highlight="index === 0 ? 'Tiếp theo' : undefined"
            />
          </div>
          <p v-else class="section-note">Không có mục nào sắp đến hạn.</p>
        </section>

        <section class="dash-band categories-band" aria-labelledby="categories-title">
          <div class="section-heading"><h2 id="categories-title">Phân bổ chi phí</h2></div>
          <p class="section-note">Theo nhóm · gói đang hoạt động · {{ budget.currency }}/tháng</p>
          <div v-if="summary.categories.length" class="category-list">
            <div v-for="item in summary.categories" :key="item.label" class="category-row">
              <span class="category-label">{{ item.label }}</span>
              <strong>{{ formatMoney(item.amount, budget.currency) }}</strong>
              <small>{{ item.percent }}% chi phí định kỳ</small>
            </div>
          </div>
          <p v-else class="section-note">Chưa có gói đang hoạt động.</p>
        </section>

        <section class="dash-band activity-band" aria-labelledby="activity-title">
          <div class="section-heading"><h2 id="activity-title">Hoạt động gần đây</h2></div>
          <ul v-if="summary.activity.length" class="activity-list">
            <li v-for="item in summary.activity" :key="item.id" class="activity-row">
              <UIcon name="i-lucide-history" aria-hidden="true" />
              <span>
                <NuxtLink :to="`${entityPaths[item.entityType]}/${item.entityId}`"><strong>{{ item.name }}</strong></NuxtLink>
                <small>{{ actionLabels[item.action] ?? item.action }}</small>
              </span>
              <time :datetime="item.occurredAt">{{ formatInstant(item.occurredAt, accountTimezone) }}</time>
            </li>
          </ul>
          <p v-else class="section-note">Chưa có hoạt động.</p>
        </section>
      </div>
    </template>
  </section>
</template>
