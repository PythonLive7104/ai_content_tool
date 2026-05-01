import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'

import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { api } from '../../services/api'
import type { Campaign, ContentItem } from '../../types/domain'

type LibraryView = 'all' | 'draft' | 'scheduled' | 'templates' | 'archived'

function buildContentQuery(campaignFilter: string | null, view: LibraryView): string {
  const qs = new URLSearchParams()
  if (campaignFilter) qs.set('campaign', campaignFilter)
  if (view === 'draft') qs.set('status', 'draft')
  if (view === 'scheduled') qs.set('status', 'scheduled')
  if (view === 'templates') qs.set('is_template', 'true')
  if (view === 'archived') qs.set('status', 'archived')
  const suffix = qs.toString()
  return suffix ? `/api/content/?${suffix}` : '/api/content/'
}

const VIEW_LABELS: Record<LibraryView, string> = {
  all: 'Active',
  draft: 'Drafts',
  scheduled: 'Scheduled',
  templates: 'Templates',
  archived: 'Archived',
}

export function ContentListPage() {
  const qc = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const campaignFilter = searchParams.get('campaign')
  const viewParam = searchParams.get('view') as LibraryView | null
  const view: LibraryView =
    viewParam && ['all', 'draft', 'scheduled', 'templates', 'archived'].includes(viewParam)
      ? viewParam
      : 'all'

  const setView = (next: LibraryView) => {
    const nextParams = new URLSearchParams(searchParams)
    if (next === 'all') nextParams.delete('view')
    else nextParams.set('view', next)
    setSearchParams(nextParams)
  }

  const { data: filterCampaign } = useQuery({
    queryKey: ['campaign', campaignFilter],
    queryFn: async () => (await api.get<Campaign>(`/api/campaigns/${campaignFilter}/`)).data,
    enabled: !!campaignFilter,
  })

  const listUrl = buildContentQuery(campaignFilter, view)

  const { data, isLoading } = useQuery({
    queryKey: ['content', campaignFilter, view],
    queryFn: async () => {
      const res = await api.get<{ results?: ContentItem[] } | ContentItem[]>(listUrl)
      const payload = res.data
      return Array.isArray(payload) ? payload : payload.results ?? []
    },
  })

  const invalidateList = () => {
    void qc.invalidateQueries({ queryKey: ['content'] })
  }

  const archiveMut = useMutation({
    mutationFn: (contentId: string) => api.post(`/api/content/${contentId}/archive/`),
    onSuccess: invalidateList,
  })

  const restoreMut = useMutation({
    mutationFn: (contentId: string) => api.post(`/api/content/${contentId}/restore/`),
    onSuccess: invalidateList,
  })

  const deleteMut = useMutation({
    mutationFn: (contentId: string) => api.delete(`/api/content/${contentId}/`),
    onSuccess: invalidateList,
  })

  const views: LibraryView[] = ['all', 'draft', 'scheduled', 'templates', 'archived']

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">Library</p>
          <h1 className="mt-2 text-3xl font-semibold text-zinc-900 dark:text-white">Content</h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            AI drafts, templates, schedules, and archives — scoped to your org.
          </p>
        </div>
        <Link to="/content/new">
          <Button>New content</Button>
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {views.map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setView(v)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-wide transition ${
              view === v
                ? 'bg-indigo-600 text-white shadow-sm dark:bg-indigo-500'
                : 'border border-zinc-200 bg-white text-zinc-600 hover:border-indigo-300 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
            }`}
          >
            {VIEW_LABELS[v]}
          </button>
        ))}
      </div>

      {campaignFilter ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200/90 bg-gradient-to-r from-indigo-50 to-white px-4 py-3 dark:border-indigo-500/35 dark:from-indigo-950/40 dark:to-[#161616]">
          <p className="text-sm text-indigo-950 dark:text-indigo-100">
            {filterCampaign ? (
              <>
                Showing posts for{' '}
                <span className="font-semibold">{filterCampaign.name}</span>
              </>
            ) : (
              <span className="text-zinc-600 dark:text-zinc-400">Loading campaign filter…</span>
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              className="text-xs font-semibold text-indigo-600 underline underline-offset-2 dark:text-indigo-300"
              to="/campaigns"
            >
              Campaigns
            </Link>
            <Button
              variant="outline"
              className="text-xs"
              type="button"
              onClick={() => {
                const next = new URLSearchParams(searchParams)
                next.delete('campaign')
                setSearchParams(next)
              }}
            >
              Clear filter
            </Button>
          </div>
        </div>
      ) : null}

      <Card className="overflow-hidden p-0">
        <table className="min-w-full divide-y divide-zinc-100 text-sm dark:divide-zinc-900">
          <thead className="bg-zinc-50 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:bg-zinc-900/60 dark:text-zinc-400">
            <tr>
              <th className="px-6 py-3">Title</th>
              <th className="px-6 py-3">Platform</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3">Template</th>
              <th className="px-6 py-3">Scheduled</th>
              <th className="px-6 py-3">Updated</th>
              <th className="px-6 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-900">
            {isLoading ? (
              <tr>
                <td className="px-6 py-8 text-center text-zinc-500" colSpan={7}>
                  Loading…
                </td>
              </tr>
            ) : null}
            {!isLoading && data?.length === 0 ? (
              <tr>
                <td className="px-6 py-10 text-center text-zinc-500" colSpan={7}>
                  No rows yet —{' '}
                  <Link className="font-semibold text-indigo-600 dark:text-indigo-300" to="/content/new">
                    generate your first draft
                  </Link>
                  .
                </td>
              </tr>
            ) : null}
            {data?.map((item) => (
              <tr key={item.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/40">
                <td className="px-6 py-4 font-semibold text-zinc-900 dark:text-white">
                  <Link className="hover:text-indigo-600 dark:hover:text-indigo-300" to={`/content/${item.id}`}>
                    {item.title}
                  </Link>
                </td>
                <td className="px-6 py-4 capitalize text-zinc-600 dark:text-zinc-400">{item.platform}</td>
                <td className="px-6 py-4">
                  <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                    {item.status.replace('_', ' ')}
                  </span>
                </td>
                <td className="px-6 py-4 text-zinc-600 dark:text-zinc-400">{item.is_template ? 'Yes' : '—'}</td>
                <td className="px-6 py-4 text-xs text-zinc-500">
                  {item.scheduled_at ? new Date(item.scheduled_at).toLocaleString() : '—'}
                </td>
                <td className="px-6 py-4 text-xs text-zinc-500">{new Date(item.updated_at).toLocaleString()}</td>
                <td className="px-6 py-4 text-right">
                  <div className="flex flex-wrap justify-end gap-2">
                    {item.status === 'archived' ? (
                      <Button
                        variant="outline"
                        className="text-xs"
                        type="button"
                        disabled={restoreMut.isPending}
                        onClick={() => restoreMut.mutate(item.id)}
                      >
                        Restore
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        className="text-xs"
                        type="button"
                        disabled={archiveMut.isPending}
                        onClick={() => archiveMut.mutate(item.id)}
                      >
                        Archive
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      className="text-xs border-red-200 text-red-700 hover:bg-red-50 dark:border-red-900/50 dark:text-red-300 dark:hover:bg-red-950/40"
                      type="button"
                      disabled={deleteMut.isPending}
                      onClick={() => {
                        if (
                          typeof window !== 'undefined' &&
                          window.confirm(`Permanently delete “${item.title}”?`)
                        ) {
                          deleteMut.mutate(item.id)
                        }
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}
