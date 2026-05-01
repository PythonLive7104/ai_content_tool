import { Card } from '../components/ui/Card'

export function AnalyticsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-fade-in">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">Insights</p>
        <h1 className="mt-2 text-3xl font-semibold text-zinc-900 dark:text-white">Analytics</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Warehouse-ready aggregates ship next — dashboard KPIs already hydrate from scoped queries today.
        </p>
      </div>
      <Card className="border-dashed border-zinc-300 dark:border-zinc-700">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Plug Celery beats + Redis-backed rollups here for funnel charts, cohort retention, and paid attribution overlays without
          blocking MVP workflows.
        </p>
      </Card>
    </div>
  )
}
