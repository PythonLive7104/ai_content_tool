import {
  ChevronDownIcon,
  ChevronRightIcon,
  DocumentTextIcon,
  MegaphoneIcon,
  PencilSquareIcon,
  PlusIcon,
  TrashIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline'
import clsx from 'clsx'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { api } from '../services/api'
import type { Campaign, TeammateBrief } from '../types/domain'

async function fetchCampaignList(): Promise<Campaign[]> {
  const res = await api.get<{ results?: Campaign[] } | Campaign[]>('/api/campaigns/')
  const payload = res.data
  if (Array.isArray(payload)) return payload
  if (payload && Array.isArray(payload.results)) return payload.results
  return []
}

async function fetchTeammates(): Promise<TeammateBrief[]> {
  const res = await api.get<TeammateBrief[]>('/api/users/teammates/')
  return res.data
}

function initials(t: TeammateBrief) {
  const a = (t.first_name?.[0] ?? '').toUpperCase()
  const b = (t.last_name?.[0] ?? '').toUpperCase()
  if (a || b) return `${a}${b}`.slice(0, 2)
  return (t.email?.[0] ?? '?').toUpperCase()
}

export function CampaignsPage() {
  const qc = useQueryClient()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Campaign | null>(null)

  const {
    data: campaigns,
    isPending: campaignsPending,
    isError: campaignsError,
    error: campaignsErr,
    refetch: refetchCampaigns,
    isSuccess: campaignsOk,
  } = useQuery({
    queryKey: ['campaigns'],
    queryFn: fetchCampaignList,
  })

  const { data: teammates } = useQuery({
    queryKey: ['teammates'],
    queryFn: fetchTeammates,
  })

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ['campaigns'] })
    void qc.invalidateQueries({ queryKey: ['content'] })
    void qc.invalidateQueries({ queryKey: ['campaign'] })
  }

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/api/campaigns/${id}/`),
    onSuccess: invalidate,
  })

  const totalContent =
    campaigns?.reduce((acc, c) => acc + (typeof c.content_count === 'number' ? c.content_count : 0), 0) ?? 0

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-zinc-500 dark:text-zinc-400">
            Programs
          </p>
          <h1 className="text-balance text-3xl font-semibold tracking-tight text-zinc-900 dark:text-white">
            Campaigns
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Group launches, assign collaborators, and jump to filtered content — tuned for fast B2B editorial cycles.
          </p>
        </div>
        <Button type="button" className="gap-2 shadow-soft" onClick={() => {
          setEditing(null)
          setDialogOpen(true)
        }}>
          <PlusIcon className="h-5 w-5" aria-hidden />
          New campaign
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile
          icon={MegaphoneIcon}
          label="Active campaigns"
          value={campaignsPending ? '…' : campaignsError ? '—' : String(campaigns?.length ?? 0)}
          hint="Across your workspace"
        />
        <StatTile
          icon={DocumentTextIcon}
          label="Linked posts"
          value={campaignsPending ? '…' : campaignsError ? '—' : String(totalContent)}
          hint="Content tagged to any campaign"
        />
        <StatTile
          icon={UserGroupIcon}
          label="Teammates"
          value={String(teammates?.length ?? '—')}
          hint="Available to assign"
        />
      </div>

      {campaignsPending ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((k) => (
            <Card key={k} className="h-44 animate-pulse bg-zinc-100 dark:bg-zinc-900/80" />
          ))}
        </div>
      ) : null}

      {campaignsError ? (
        <Card className="border-red-200 bg-red-50/80 px-6 py-8 dark:border-red-900/50 dark:bg-red-950/30">
          <h2 className="text-lg font-semibold text-red-900 dark:text-red-100">Could not load campaigns</h2>
          <p className="mt-2 max-w-lg text-sm text-red-800 dark:text-red-200/90">
            {campaignsErr instanceof Error ? campaignsErr.message : 'Request failed.'} Check that the API is running and{' '}
            <code className="rounded bg-red-100 px-1 py-0.5 text-xs dark:bg-red-900/60">VITE_API_URL</code> matches your
            backend (or use the Vite dev server so <code className="rounded bg-red-100 px-1 py-0.5 text-xs dark:bg-red-900/60">/api</code>{' '}
            proxies to Django).
          </p>
          <Button type="button" className="mt-4" variant="outline" onClick={() => void refetchCampaigns()}>
            Retry
          </Button>
        </Card>
      ) : null}

      {campaignsOk && campaigns.length === 0 ? (
        <Card className="border-dashed border-zinc-300 bg-gradient-to-br from-white to-indigo-50/40 px-8 py-14 text-center dark:border-zinc-700 dark:from-[#161616] dark:to-indigo-950/30">
          <MegaphoneIcon className="mx-auto h-12 w-12 text-indigo-500 opacity-90" aria-hidden />
          <h2 className="mt-4 text-lg font-semibold text-zinc-900 dark:text-white">Start your first campaign</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-600 dark:text-zinc-400">
            Name a narrative (e.g. Q2 launch), attach teammates, then pipe posts from the content library filtered by
            campaign.
          </p>
          <Button type="button" className="mt-6 gap-2" onClick={() => {
            setEditing(null)
            setDialogOpen(true)
          }}>
            <PlusIcon className="h-5 w-5" aria-hidden />
            Create campaign
          </Button>
        </Card>
      ) : null}

      {campaignsOk && campaigns.length > 0 ? (
        <div className="grid gap-5 lg:grid-cols-2">
          {campaigns.map((campaign) => (
            <Card
              key={campaign.id}
              className="group relative overflow-hidden border-zinc-200/90 transition hover:border-indigo-300/60 hover:shadow-lg dark:border-zinc-800 dark:hover:border-indigo-500/35"
            >
              <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 opacity-90" />
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1 space-y-2">
                  <h3 className="truncate text-lg font-semibold text-zinc-900 dark:text-white">{campaign.name}</h3>
                  <p className="line-clamp-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {campaign.description?.trim() || 'No description — add context so collaborators stay aligned.'}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    className="rounded-lg border border-zinc-200 p-2 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
                    aria-label="Edit campaign"
                    onClick={() => {
                      setEditing(campaign)
                      setDialogOpen(true)
                    }}
                  >
                    <PencilSquareIcon className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    className="rounded-lg border border-zinc-200 p-2 text-red-600 hover:bg-red-50 dark:border-zinc-700 dark:text-red-400 dark:hover:bg-red-950/40"
                    aria-label="Delete campaign"
                    onClick={() => {
                      if (
                        typeof window !== 'undefined' &&
                        window.confirm(`Delete campaign “${campaign.name}”? Content stays but loses this tag.`)
                      ) {
                        remove.mutate(campaign.id)
                      }
                    }}
                  >
                    <TrashIcon className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-zinc-100 pt-4 dark:border-zinc-800">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  <DocumentTextIcon className="h-4 w-4" aria-hidden />
                  {campaign.content_count ?? 0} posts
                </div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  <UserGroupIcon className="h-4 w-4" aria-hidden />
                  {(campaign.member_summaries ?? []).length} collaborators
                </div>
                <Link
                  className="ml-auto text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-300"
                  to={`/content?campaign=${campaign.id}`}
                >
                  View content →
                </Link>
              </div>

              {(campaign.member_summaries ?? []).length > 0 ? (
                <div className="mt-4 flex -space-x-2 overflow-hidden pb-1">
                  {(campaign.member_summaries ?? []).slice(0, 8).map((m) => (
                    <span
                      key={m.id}
                      title={m.email}
                      className={clsx(
                        'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-white text-xs font-semibold text-white shadow-sm dark:border-[#161616]',
                        'bg-gradient-to-br from-indigo-500 to-violet-600',
                      )}
                    >
                      {initials(m)}
                    </span>
                  ))}
                  {(campaign.member_summaries ?? []).length > 8 ? (
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-zinc-200 text-[10px] font-bold text-zinc-700 dark:border-[#161616] dark:bg-zinc-700 dark:text-zinc-200">
                      +{(campaign.member_summaries ?? []).length - 8}
                    </span>
                  ) : null}
                </div>
              ) : (
                <p className="mt-4 text-xs text-zinc-500">No collaborators yet — edit to assign teammates.</p>
              )}

              <CampaignPerformancePanel campaignId={campaign.id} />
            </Card>
          ))}
        </div>
      ) : null}

      <CampaignDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        campaign={editing}
        teammates={teammates ?? []}
        onSaved={() => {
          invalidate()
          setDialogOpen(false)
        }}
      />
    </div>
  )
}

function CampaignPerformancePanel({ campaignId }: { campaignId: string }) {
  const [open, setOpen] = useState(false)
  const detailQuery = useQuery({
    queryKey: ['campaign-detail', campaignId],
    queryFn: async () => (await api.get<Campaign>(`/api/campaigns/${campaignId}/`)).data,
    enabled: open,
  })
  const perf = detailQuery.data?.performance

  const breakdownEntries =
    perf?.status_breakdown && typeof perf.status_breakdown === 'object'
      ? Object.entries(perf.status_breakdown).sort(([a], [b]) => a.localeCompare(b))
      : []

  return (
    <div className="mt-4 border-t border-zinc-100 pt-4 dark:border-zinc-800">
      <button
        type="button"
        className="flex w-full items-center justify-between gap-2 text-left text-xs font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-300"
        onClick={() => setOpen((v) => !v)}
      >
        <span>Track performance</span>
        {open ? <ChevronDownIcon className="h-4 w-4 shrink-0" aria-hidden /> : <ChevronRightIcon className="h-4 w-4 shrink-0" aria-hidden />}
      </button>
      {open ? (
        detailQuery.isLoading ? (
          <p className="mt-3 text-sm text-zinc-500">Loading metrics…</p>
        ) : detailQuery.isError ? (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">Could not load performance.</p>
        ) : perf ? (
          <div className="mt-4 space-y-4">
            <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              <div className="rounded-lg border border-zinc-100 bg-zinc-50/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900/40">
                <dt className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">Posts</dt>
                <dd className="mt-1 text-lg font-semibold tabular-nums text-zinc-900 dark:text-white">{perf.posts_total}</dd>
              </div>
              <div className="rounded-lg border border-zinc-100 bg-zinc-50/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900/40">
                <dt className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">Published</dt>
                <dd className="mt-1 text-lg font-semibold tabular-nums text-zinc-900 dark:text-white">{perf.published_count}</dd>
              </div>
              <div className="rounded-lg border border-zinc-100 bg-zinc-50/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900/40">
                <dt className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">Scheduled</dt>
                <dd className="mt-1 text-lg font-semibold tabular-nums text-zinc-900 dark:text-white">{perf.scheduled_count}</dd>
              </div>
              <div className="rounded-lg border border-zinc-100 bg-zinc-50/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900/40">
                <dt className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">Avg engagement</dt>
                <dd className="mt-1 text-lg font-semibold tabular-nums text-zinc-900 dark:text-white">
                  {(Number(perf.avg_engagement_rate ?? 0) * 100).toFixed(2)}%
                </dd>
              </div>
            </dl>
            {breakdownEntries.length > 0 ? (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">Status breakdown</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {breakdownEntries.map(([status, count]) => (
                    <span
                      key={status}
                      className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium capitalize text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                    >
                      {status.replace(/_/g, ' ')} · {count}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <p className="mt-3 text-sm text-zinc-500">No performance data.</p>
        )
      ) : null}
    </div>
  )
}

function StatTile({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof MegaphoneIcon
  label: string
  value: string
  hint: string
}) {
  return (
    <Card className="flex gap-4 border-zinc-200/80 dark:border-zinc-800">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
        <Icon className="h-6 w-6" aria-hidden />
      </div>
      <div>
        <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{label}</div>
        <div className="mt-1 text-2xl font-semibold tabular-nums text-zinc-900 dark:text-white">{value}</div>
        <div className="mt-1 text-xs text-zinc-500">{hint}</div>
      </div>
    </Card>
  )
}

function CampaignDialog({
  open,
  onClose,
  campaign,
  teammates,
  onSaved,
}: {
  open: boolean
  onClose: () => void
  campaign: Campaign | null
  teammates: TeammateBrief[]
  onSaved: () => void
}) {
  const isEdit = !!campaign
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [memberIds, setMemberIds] = useState<number[]>([])
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setFormError(null)
    setName(campaign?.name ?? '')
    setDescription(campaign?.description ?? '')
    setMemberIds(campaign?.members ?? [])
  }, [open, campaign])

  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        member_ids: memberIds,
      }
      if (isEdit && campaign) {
        await api.patch(`/api/campaigns/${campaign.id}/`, payload)
      } else {
        await api.post('/api/campaigns/', payload)
      }
    },
    onSuccess: () => {
      onSaved()
    },
    onError: (err: unknown) => {
      const ax = err as { response?: { data?: Record<string, unknown> } }
      const data = ax.response?.data
      const detail = data?.detail
      if (typeof detail === 'string') {
        setFormError(detail)
        return
      }
      const first = data ? Object.entries(data)[0] : undefined
      if (first) {
        const [k, v] = first
        const msg = Array.isArray(v) ? String(v[0]) : String(v)
        setFormError(`${k}: ${msg}`)
        return
      }
      setFormError('Could not save campaign.')
    },
  })

  function toggleMember(id: number) {
    setMemberIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="relative z-50" role="dialog" aria-modal="true" aria-labelledby="campaign-dialog-title">
      <button
        type="button"
        className="fixed inset-0 bg-zinc-950/60 backdrop-blur-[2px]"
        aria-label="Close dialog"
        onClick={onClose}
      />
      <div className="fixed inset-0 flex items-center justify-center overflow-y-auto p-4 pointer-events-none">
        <div
          className="pointer-events-auto w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-[#161616]"
          onClick={(e) => e.stopPropagation()}
        >
          <h2 id="campaign-dialog-title" className="text-lg font-semibold text-zinc-900 dark:text-white">
            {isEdit ? 'Edit campaign' : 'New campaign'}
          </h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Assign collaborators from your organization. They’ll show up on cards and can align on messaging.
          </p>

          <form
            className="mt-6 space-y-5"
            onSubmit={(e) => {
              e.preventDefault()
              if (!name.trim()) {
                setFormError('Name is required.')
                return
              }
              save.mutate()
            }}
          >
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Name</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Spring product narrative" />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Goals, pillars, hashtag strategy…"
                rows={4}
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none ring-indigo-500/30 focus:border-indigo-400 focus:ring-2 dark:border-zinc-800 dark:bg-[#151515] dark:text-zinc-100"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Collaborators</label>
              <div className="max-h-48 space-y-2 overflow-y-auto rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900/40">
                {teammates.length === 0 ? (
                  <p className="text-sm text-zinc-500">No teammates found in your organization.</p>
                ) : (
                  teammates.map((t) => (
                    <label
                      key={t.id}
                      className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 hover:bg-white dark:hover:bg-zinc-900"
                    >
                      <input
                        type="checkbox"
                        checked={memberIds.includes(t.id)}
                        onChange={() => toggleMember(t.id)}
                        className="rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 dark:border-zinc-600"
                      />
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-semibold text-white">
                        {initials(t)}
                      </span>
                      <span className="min-w-0 flex-1 text-sm">
                        <span className="font-medium text-zinc-900 dark:text-white">
                          {[t.first_name, t.last_name].filter(Boolean).join(' ') || t.email}
                        </span>
                        <span className="block truncate text-xs capitalize text-zinc-500">{t.role}</span>
                      </span>
                    </label>
                  ))
                )}
              </div>
            </div>

            {formError ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
                {formError}
              </div>
            ) : null}

            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending ? 'Saving…' : isEdit ? 'Save changes' : 'Create'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
