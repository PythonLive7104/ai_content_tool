import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { api } from '../../services/api'
import { useAuthStore } from '../../store/authStore'
import type { Campaign, ContentItem } from '../../types/domain'

function computeSaveStatus(prev: ContentItem | undefined, scheduledAt: string): string {
  if (!prev) return scheduledAt ? 'scheduled' : 'draft'
  if (scheduledAt) return 'scheduled'
  if (prev.status === 'scheduled') return 'draft'
  return prev.status
}

async function fetchCampaignOptions(): Promise<Campaign[]> {
  const res = await api.get<{ results?: Campaign[] } | Campaign[]>('/api/campaigns/')
  const payload = res.data
  return Array.isArray(payload) ? payload : payload.results ?? []
}

export function ContentEditorPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const role = useAuthStore((s) => s.user?.role)

  const isNew = !id || id === 'new'

  const [title, setTitle] = useState('Untitled draft')
  const [body, setBody] = useState('')
  const [platform, setPlatform] = useState<'linkedin' | 'twitter'>('linkedin')
  const [tone, setTone] = useState<'professional' | 'casual' | 'technical'>('professional')
  const [prompt, setPrompt] = useState('Announce our Q2 roadmap themes with metrics-led storytelling.')
  const [scheduledAt, setScheduledAt] = useState('')
  const [isTemplate, setIsTemplate] = useState(false)
  const [campaignId, setCampaignId] = useState<string>('')
  const [generateError, setGenerateError] = useState<string | null>(null)

  const detailQuery = useQuery({
    queryKey: ['content', id],
    enabled: !isNew,
    queryFn: async () => (await api.get<ContentItem>(`/api/content/${id}/`)).data,
  })

  const campaignsQuery = useQuery({
    queryKey: ['campaigns'],
    queryFn: fetchCampaignOptions,
  })

  useEffect(() => {
    const row = detailQuery.data
    if (!row) return
    setTitle(row.title)
    setBody(row.body)
    setPlatform(row.platform)
    setTone((row.tone as typeof tone) || 'professional')
    setIsTemplate(row.is_template)
    setScheduledAt(row.scheduled_at ? row.scheduled_at.slice(0, 16) : '')
    setCampaignId(row.campaign ?? '')
  }, [detailQuery.data])

  const generate = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<{
        title: string
        body: string
        content?: ContentItem
      }>('/api/content/generate/', {
        prompt,
        tone,
        platform,
        persist: isNew,
        campaign: campaignId || null,
      })
      return data
    },
    onMutate: () => setGenerateError(null),
    onSuccess: (payload) => {
      setTitle(payload.title)
      setBody(payload.body)
      if (payload.content?.id && isNew) {
        void qc.invalidateQueries({ queryKey: ['content'] })
        navigate(`/content/${payload.content.id}`, { replace: true })
      }
    },
    onError: (err: unknown) => {
      const ax = err as { response?: { data?: { detail?: unknown } } }
      const d = ax.response?.data?.detail
      const msg =
        typeof d === 'string'
          ? d
          : Array.isArray(d)
            ? d.map(String).join(' ')
            : 'Generation failed. Check API key and try again.'
      setGenerateError(msg)
    },
  })

  const save = useMutation({
    mutationFn: async () => {
      const prev = detailQuery.data
      const status = computeSaveStatus(prev, scheduledAt)
      const payload = {
        title,
        body,
        platform,
        status,
        scheduled_at: scheduledAt ? new Date(scheduledAt).toISOString() : null,
        is_template: isTemplate,
        tone,
        campaign: campaignId || null,
      }
      if (isNew) {
        return (await api.post<ContentItem>('/api/content/', payload)).data
      }
      return (await api.patch<ContentItem>(`/api/content/${id}/`, payload)).data
    },
    onSuccess: async (saved) => {
      await qc.invalidateQueries({ queryKey: ['content'] })
      if (isNew) navigate(`/content/${saved.id}`, { replace: true })
      else await qc.invalidateQueries({ queryKey: ['content', id] })
    },
  })

  const submitApproval = useMutation({
    mutationFn: async () => api.post(`/api/content/${id}/submit-for-approval/`),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['content'] })
      await qc.invalidateQueries({ queryKey: ['content', id] })
    },
  })

  const approve = useMutation({
    mutationFn: async () => api.post(`/api/content/${id}/approve/`),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['content'] })
      await qc.invalidateQueries({ queryKey: ['content', id] })
    },
  })

  const archiveMut = useMutation({
    mutationFn: async () => api.post(`/api/content/${id}/archive/`),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['content'] })
      await qc.invalidateQueries({ queryKey: ['content', id] })
    },
  })

  const restoreMut = useMutation({
    mutationFn: async () => api.post(`/api/content/${id}/restore/`),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['content'] })
      await qc.invalidateQueries({ queryKey: ['content', id] })
    },
  })

  const deleteMut = useMutation({
    mutationFn: async () => api.delete(`/api/content/${id}/`),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['content'] })
      navigate('/content', { replace: true })
    },
  })

  const isArchived = detailQuery.data?.status === 'archived'

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">Studio</p>
          <h1 className="mt-2 text-3xl font-semibold text-zinc-900 dark:text-white">{isNew ? 'Create content' : 'Editor'}</h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Prompt AI (tone + platform), save templates, schedule, attach to campaigns, and archive when done.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/content">
            <Button variant="outline">Back to library</Button>
          </Link>
          {!isNew && isArchived ? (
            <Button variant="outline" type="button" disabled={restoreMut.isPending} onClick={() => restoreMut.mutate()}>
              {restoreMut.isPending ? 'Restoring…' : 'Restore from archive'}
            </Button>
          ) : null}
          {!isNew && !isArchived ? (
            <Button
              variant="outline"
              type="button"
              disabled={archiveMut.isPending}
              onClick={() => archiveMut.mutate()}
            >
              {archiveMut.isPending ? 'Archiving…' : 'Archive'}
            </Button>
          ) : null}
          {!isNew ? (
            <Button
              variant="outline"
              type="button"
              className="border-red-200 text-red-700 hover:bg-red-50 dark:border-red-900/50 dark:text-red-300 dark:hover:bg-red-950/40"
              disabled={deleteMut.isPending}
              onClick={() => {
                if (typeof window !== 'undefined' && window.confirm('Permanently delete this post? This cannot be undone.')) {
                  deleteMut.mutate()
                }
              }}
            >
              {deleteMut.isPending ? 'Deleting…' : 'Delete'}
            </Button>
          ) : null}
          {!isNew && role !== 'user' && !isArchived ? (
            <Button variant="outline" type="button" disabled={approve.isPending} onClick={() => approve.mutate()}>
              Approve
            </Button>
          ) : null}
          {!isNew && !isArchived ? (
            <Button variant="outline" type="button" disabled={submitApproval.isPending} onClick={() => submitApproval.mutate()}>
              Submit for approval
            </Button>
          ) : null}
          <Button type="button" disabled={save.isPending || isArchived} onClick={() => save.mutate()}>
            {save.isPending ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="space-y-4 lg:col-span-1">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">AI generation</h3>
            <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-300">GPT-ready</span>
          </div>
          <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Prompt</label>
          <textarea
            className="min-h-[120px] w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none ring-indigo-500/30 focus:border-indigo-400 focus:ring-2 dark:border-zinc-800 dark:bg-[#151515] dark:text-zinc-100"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Tone</label>
              <select
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-[#151515] dark:text-zinc-100"
                value={tone}
                onChange={(e) => setTone(e.target.value as typeof tone)}
              >
                <option value="professional">Professional</option>
                <option value="casual">Casual</option>
                <option value="technical">Technical</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Platform</label>
              <select
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-[#151515] dark:text-zinc-100"
                value={platform}
                onChange={(e) => setPlatform(e.target.value as typeof platform)}
              >
                <option value="linkedin">LinkedIn (long-form)</option>
                <option value="twitter">Twitter / X (concise)</option>
              </select>
            </div>
          </div>
          <Button
            type="button"
            className="w-full"
            variant="outline"
            disabled={generate.isPending || isArchived}
            onClick={() => generate.mutate()}
          >
            {generate.isPending ? 'Generating…' : 'Generate draft'}
          </Button>
          {generateError ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
              {generateError}
            </div>
          ) : null}
          {isNew ? (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              First generation can save to the library with optional campaign tagging.
            </p>
          ) : null}
        </Card>

        <Card className="space-y-4 lg:col-span-2">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Title</label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} disabled={isArchived} />
            </div>
            <label className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
              <input type="checkbox" checked={isTemplate} disabled={isArchived} onChange={(e) => setIsTemplate(e.target.checked)} />
              Save as template
            </label>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Campaign</label>
            <select
              className="w-full max-w-md rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-[#151515] dark:text-zinc-100"
              value={campaignId}
              disabled={isArchived}
              onChange={(e) => setCampaignId(e.target.value)}
            >
              <option value="">No campaign</option>
              {(campaignsQuery.data ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <p className="text-xs text-zinc-500">Ties this post to a program for filtering and performance rollups.</p>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Body</label>
            <textarea
              className="min-h-[260px] w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm leading-relaxed text-zinc-900 outline-none ring-indigo-500/30 focus:border-indigo-400 focus:ring-2 dark:border-zinc-800 dark:bg-[#151515] dark:text-zinc-100"
              value={body}
              disabled={isArchived}
              onChange={(e) => setBody(e.target.value)}
            />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Schedule</label>
              <Input
                type="datetime-local"
                value={scheduledAt}
                disabled={isArchived}
                onChange={(e) => setScheduledAt(e.target.value)}
              />
              <p className="text-xs text-zinc-500">When set, status moves to scheduled (unless blocked by workflow).</p>
            </div>
            <div className="rounded-xl border border-dashed border-zinc-200 px-4 py-3 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
              Tone and platform steer the AI system prompt; regenerate anytime without losing manual edits unless you overwrite fields.
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
