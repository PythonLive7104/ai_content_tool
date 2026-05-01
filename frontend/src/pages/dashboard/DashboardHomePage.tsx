import { useQuery } from '@tanstack/react-query'
import { useLayoutEffect, useRef, useState, type ReactElement } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts'

import { Card } from '../../components/ui/Card'
import { api } from '../../services/api'
import { useThemeStore } from '../../store/themeStore'
import type { DashboardMetrics } from '../../types/domain'

const engagementFallback = [
  { label: 'Mon', value: 3.2 },
  { label: 'Tue', value: 3.8 },
  { label: 'Wed', value: 4.1 },
  { label: 'Thu', value: 3.9 },
  { label: 'Fri', value: 4.6 },
  { label: 'Sat', value: 4.9 },
  { label: 'Sun', value: 5.1 },
]

export function DashboardHomePage() {
  const themeMode = useThemeStore((s) => s.mode)
  const isDark = themeMode === 'dark'

  const chartGridStroke = isDark ? '#3f3f4626' : '#e4e4e7'
  const chartAxisStroke = isDark ? '#a1a1aa' : '#52525b'
  const tooltipStyle = isDark
    ? {
        borderRadius: 12,
        borderColor: '#3f3f46',
        background: '#18181b',
        color: '#f4f4f5',
      }
    : {
        borderRadius: 12,
        borderColor: '#e4e4e7',
        background: '#ffffff',
        color: '#18181b',
        boxShadow: '0 10px 40px rgba(15, 23, 42, 0.08)',
      }

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-metrics'],
    queryFn: async () => (await api.get<DashboardMetrics>('/api/dashboard/metrics/')).data,
  })

  const kpis = data?.kpis
  const platforms =
    data?.platform_breakdown?.map((row: DashboardMetrics['platform_breakdown'][number]) => ({
      name: row.platform,
      posts: row.posts,
    })) ?? []

  const engagementTrend = engagementFallback.map((point, idx) => ({
    ...point,
    value: kpis?.engagement_rate_avg
      ? Number((kpis.engagement_rate_avg * 100 + idx * 0.05).toFixed(2))
      : point.value,
  }))

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">Overview</p>
        <h1 className="mt-2 text-3xl font-semibold text-zinc-900 dark:text-white">Dashboard</h1>
        <p className="mt-2 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
          Live KPIs blend seeded analytics with organization-scoped queries — swap in warehouse exports when ready.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <MetricCard label="Posts published" value={kpis?.posts_published ?? '—'} hint="Across filtered scope" loading={isLoading} />
        <MetricCard label="Engagement rate (avg)" value={kpis ? `${(kpis.engagement_rate_avg * 100).toFixed(2)}%` : '—'} hint="Rolling blend" loading={isLoading} />
        <MetricCard label="Draft backlog" value={kpis?.drafts ?? '—'} hint="Awaiting edits or approval" loading={isLoading} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">Engagement trend</h3>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">Synthetic curve anchored to live averages.</p>
            </div>
          </div>
          <MeasuredChart height={288}>
            {(wh) => (
              <LineChart {...wh} data={engagementTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridStroke} />
                <XAxis dataKey="label" stroke={chartAxisStroke} fontSize={12} />
                <YAxis stroke={chartAxisStroke} fontSize={12} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="value" stroke="#6366f1" strokeWidth={3} dot={false} />
              </LineChart>
            )}
          </MeasuredChart>
        </Card>

        <Card>
          <h3 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-white">Platform mix</h3>
          <MeasuredChart height={224}>
            {(wh) => (
              <BarChart
                {...wh}
                data={platforms.length ? platforms : [{ name: 'linkedin', posts: 0 }, { name: 'twitter', posts: 0 }]}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridStroke} vertical={false} />
                <XAxis dataKey="name" stroke={chartAxisStroke} fontSize={12} />
                <YAxis stroke={chartAxisStroke} fontSize={12} />
                <Tooltip cursor={{ fill: 'rgba(99,102,241,0.08)' }} contentStyle={tooltipStyle} />
                <Bar dataKey="posts" fill="#6366f1" radius={[8, 8, 0, 0]} />
              </BarChart>
            )}
          </MeasuredChart>
        </Card>
      </div>

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">Upcoming schedules</h3>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">Next posts leaving the draft queue.</p>
          </div>
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-200">
            {data?.scheduled_preview?.length ?? 0} items
          </span>
        </div>
        <div className="divide-y divide-zinc-100 dark:divide-zinc-900">
          {(data?.scheduled_preview?.length ? data.scheduled_preview : []).map(
            (item: DashboardMetrics['scheduled_preview'][number]) => (
              <div key={item.id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <div className="font-semibold text-zinc-900 dark:text-white">{item.title}</div>
                  <div className="text-xs uppercase tracking-wide text-zinc-500">{item.platform}</div>
                </div>
                <div className="text-xs text-zinc-500">{new Date(item.scheduled_at).toLocaleString()}</div>
              </div>
            ),
          )}
          {!data?.scheduled_preview?.length ? (
            <p className="py-6 text-center text-sm text-zinc-500">Nothing scheduled yet — promote drafts from the editor.</p>
          ) : null}
        </div>
      </Card>
    </div>
  )
}

function MeasuredChart({
  height,
  children,
}: {
  height: number
  children: (dimensions: { width: number; height: number }) => ReactElement
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)

  useLayoutEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const measure = () => setWidth(el.getBoundingClientRect().width)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <div ref={wrapRef} className="w-full min-w-0" style={{ height }}>
      {width > 0 ? children({ width, height }) : <div className="h-full w-full animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-900/60" />}
    </div>
  )
}

function MetricCard({
  label,
  value,
  hint,
  loading,
}: {
  label: string
  value: string | number
  hint: string
  loading?: boolean
}) {
  return (
    <Card className="border-zinc-200/70 dark:border-zinc-800">
      <div className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400">{label}</div>
      <div className="mt-3 text-3xl font-semibold text-zinc-900 dark:text-white">{loading ? '…' : value}</div>
      <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">{hint}</p>
    </Card>
  )
}
