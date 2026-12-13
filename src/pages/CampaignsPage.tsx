import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LayoutGrid, Globe2, FileText, Users, Plus, TrendingUp, Sparkles, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { useToast } from '../context/ToastContext';
import { get, patch, post } from '../lib/api';
import type { Bot, Campaign, CampaignSummary } from '../types';
import { ActiveBadge } from '../components/ui/Badge';
import { Toggle } from '../components/ui/Toggle';
import { CardSkeleton } from '../components/ui/Spinner';
import { ErrorState, EmptyState } from '../components/ui/States';
import { TemplatePicker } from '../components/campaigns/TemplatePicker';
import { TemplateSetPicker } from '../components/campaigns/TemplateSetPicker';
import { AppointmentTemplatePicker } from '../components/campaigns/AppointmentTemplatePicker';
import { FollowupSequencePicker } from '../components/campaigns/FollowupSequencePicker';
import { CreateMetaCampaignModal } from '../components/campaigns/CreateMetaCampaignModal';

function MetricCard({
  label,
  value,
  trend,
  icon: Icon,
  badgeBg,
  iconColor,
}: {
  label: string;
  value: string | number;
  trend?: string;
  icon: React.ElementType;
  badgeBg: string;
  iconColor: string;
}) {
  return (
    <div className="card p-5 flex items-start justify-between">
      <div className="space-y-1">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{label}</p>
        <p className="text-2xl font-bold text-slate-900 tracking-tight">{value}</p>
        {trend && (
          <p className="text-xs font-medium text-emerald-600 flex items-center gap-1 mt-1">
            <TrendingUp size={12} />
            {trend}
          </p>
        )}
      </div>
      <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-sm border border-slate-100 ${badgeBg}`}>
        <Icon size={20} className={iconColor} />
      </div>
    </div>
  );
}

// ─── Create Manual Campaign Modal ────────────────────────────────────────────

interface CreateCampaignForm {
  name: string;
  is_active: boolean;
}

function CreateCampaignModal({
  open,
  onClose,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { toast } = useToast();
  const [form, setForm] = useState<CreateCampaignForm>({ name: '', is_active: true });
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSubmitting(true);
    try {
      await post<Campaign>('/api/campaigns', {
        name: form.name.trim(),
        is_active: form.is_active,
      });
      toast('success', 'Campaign created successfully.');
      setForm({ name: '', is_active: true });
      onSuccess();
      onClose();
    } catch (err) {
      toast('error', (err as Error).message ?? 'Failed to create campaign.');
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(15,23,42,0.45)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md border border-slate-200/60"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900">Create Manual Campaign</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Add a custom campaign to track leads manually.
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        {/* Modal Body */}
        <form id="create-campaign-form" onSubmit={handleSubmit} className="px-6 py-5 space-y-5">
          {/* Name */}
          <div className="space-y-1.5">
            <label htmlFor="campaign-name" className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
              Campaign Name <span className="text-red-500">*</span>
            </label>
            <input
              id="campaign-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Durban Walk-In July"
              className="input w-full"
              autoFocus
            />
          </div>

          {/* Auto Mode toggle */}
          <div className="flex items-center justify-between py-3 px-4 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <p className="text-sm font-semibold text-slate-800">Auto Mode</p>
              <p className="text-xs text-slate-500 mt-0.5">
                When on, the AI will automatically message new leads in this campaign.
              </p>
            </div>
            <Toggle
              enabled={form.is_active}
              onChange={(val) => setForm((f) => ({ ...f, is_active: val }))}
              color="emerald"
              label="Toggle Auto Mode"
            />
          </div>
        </form>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary"
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            form="create-campaign-form"
            disabled={submitting || !form.name.trim()}
            className="btn-primary"
          >
            {submitting ? 'Creating…' : 'Create Campaign'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function CampaignsPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [pickerCampaignId, setPickerCampaignId] = useState<string | null>(null);
  const [templateSetCampaignId, setTemplateSetCampaignId] = useState<string | null>(null);
  const [reminderCampaignId, setReminderCampaignId] = useState<string | null>(null);
  const [missedCampaignId, setMissedCampaignId] = useState<string | null>(null);
  const [followupCampaignId, setFollowupCampaignId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createMetaOpen, setCreateMetaOpen] = useState(false);

  const summaryQuery = useQuery<CampaignSummary>({
    queryKey: ['campaigns-summary'],
    queryFn: () => get<CampaignSummary>('/api/campaigns/summary'),
  });

  const campaignsQuery = useQuery<Campaign[]>({
    queryKey: ['campaigns'],
    queryFn: () => get<Campaign[]>('/api/campaigns?limit=100'),
  });

  const botsQuery = useQuery<Bot[]>({
    queryKey: ['bots'],
    queryFn: () => get<Bot[]>('/api/bots'),
  });

  const campaigns = campaignsQuery.data ?? [];
  const bots = botsQuery.data ?? [];
  const totalLeads = summaryQuery.data?.total_leads ?? 0;
  const convertedLeads = summaryQuery.data?.converted_leads ?? 0;
  const conversionRate = totalLeads > 0 ? ((convertedLeads / totalLeads) * 100).toFixed(1) : '0.0';

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Top Header Bar with Breadcrumbs & CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-1">
            <span>Dashboard</span>
            <span>/</span>
            <span className="text-indigo-600">Campaigns Overview</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">AI Lead Campaigns</h1>
          <p className="text-xs text-slate-500 mt-0.5">Meta ad accounts linked to automated Jarvis AI WhatsApp sequences.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            id="create-meta-campaign-btn"
            onClick={() => setCreateMetaOpen(true)}
            className="btn-primary"
          >
            <Plus size={16} />
            Create Meta Campaign
          </button>
          <button
            id="create-manual-campaign-btn"
            onClick={() => setCreateOpen(true)}
            className="btn-secondary"
          >
            <Plus size={16} />
            Create Manual Campaign
          </button>
        </div>
      </div>

      {/* Metric Bar: 4 Elevated White Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryQuery.isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)
        ) : (
          <>
            <MetricCard
              label="Total Campaigns"
              value={summaryQuery.data?.campaign_count ?? 0}
              trend="100% Active"
              icon={LayoutGrid}
              badgeBg="bg-indigo-50"
              iconColor="text-indigo-600"
            />
            <MetricCard
              label="Total Leads"
              value={summaryQuery.data?.total_leads ?? 0}
              trend="+12% this week"
              icon={Users}
              badgeBg="bg-emerald-50"
              iconColor="text-emerald-600"
            />
            <MetricCard
              label="WhatsApp Messages"
              value={summaryQuery.data?.whatsapp_messages_sent ?? 0}
              trend="99.4% Delivered"
              icon={FileText}
              badgeBg="bg-cyan-50"
              iconColor="text-cyan-600"
            />
            <MetricCard
              label="Converted Leads"
              value={`${convertedLeads} (${conversionRate}%)`}
              trend={`${conversionRate}% Conv. Rate`}
              icon={Sparkles}
              badgeBg="bg-amber-50"
              iconColor="text-amber-600"
            />
          </>
        )}
      </div>

      {/* Campaign Cards Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 tracking-tight">Active Meta Campaigns</h2>
          <span className="text-xs text-slate-500 font-medium">{campaigns.length} campaigns connected</span>
        </div>

        {campaignsQuery.isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)}
          </div>
        ) : campaignsQuery.error ? (
          <ErrorState
            message={(campaignsQuery.error as Error).message}
            onRetry={campaignsQuery.refetch}
          />
        ) : campaigns.length === 0 ? (
          <EmptyState
            title="No campaigns connected yet"
            description="Link your Meta ad account in Settings to sync active lead campaigns, or create a manual campaign using the button above."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {campaigns.map((campaign) => (
              <CampaignCard
                key={campaign.id}
                campaign={campaign}
                bots={bots}
                onNavigate={() => navigate(`/campaigns/${campaign.id}/leads`)}
                onTemplateClick={() => setPickerCampaignId(campaign.id)}
                onTemplateSetClick={() => setTemplateSetCampaignId(campaign.id)}
                onReminderClick={() => setReminderCampaignId(campaign.id)}
                onMissedClick={() => setMissedCampaignId(campaign.id)}
                onFollowupClick={() => setFollowupCampaignId(campaign.id)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Template picker modal */}
      {pickerCampaignId && (
        <TemplatePicker
          campaignId={pickerCampaignId}
          open={!!pickerCampaignId}
          onClose={() => setPickerCampaignId(null)}
        />
      )}

      {templateSetCampaignId && (
        <TemplateSetPicker
          campaignId={templateSetCampaignId}
          currentSet={campaigns.find((c) => c.id === templateSetCampaignId)?.template_set ?? []}
          open={!!templateSetCampaignId}
          onClose={() => setTemplateSetCampaignId(null)}
        />
      )}

      {reminderCampaignId && (
        <AppointmentTemplatePicker
          campaignId={reminderCampaignId}
          field="reminder_template_name"
          currentName={campaigns.find((c) => c.id === reminderCampaignId)?.reminder_template_name ?? null}
          title="Reminder template"
          subtitle="Sent by the appointment bot at 10:00 South Africa time the day before the visit."
          open={!!reminderCampaignId}
          onClose={() => setReminderCampaignId(null)}
        />
      )}

      {missedCampaignId && (
        <AppointmentTemplatePicker
          campaignId={missedCampaignId}
          field="missed_appointment_template_name"
          currentName={campaigns.find((c) => c.id === missedCampaignId)?.missed_appointment_template_name ?? null}
          title="Missed appointment template"
          subtitle="Sent only when a person presses the button after the appointment time has passed."
          open={!!missedCampaignId}
          onClose={() => setMissedCampaignId(null)}
        />
      )}

      {followupCampaignId && (
        <FollowupSequencePicker
          campaignId={followupCampaignId}
          followupTemplateName={campaigns.find((c) => c.id === followupCampaignId)?.followup_template_name ?? null}
          finalTemplateName={campaigns.find((c) => c.id === followupCampaignId)?.final_template_name ?? null}
          followupDelayHours={campaigns.find((c) => c.id === followupCampaignId)?.followup_delay_hours ?? 24}
          finalDelayHours={campaigns.find((c) => c.id === followupCampaignId)?.final_delay_hours ?? 24}
          open={!!followupCampaignId}
          onClose={() => setFollowupCampaignId(null)}
        />
      )}

      {/* Create Manual Campaign modal */}
      <CreateCampaignModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSuccess={() => {
          qc.invalidateQueries({ queryKey: ['campaigns'] });
          qc.invalidateQueries({ queryKey: ['campaigns-summary'] });
        }}
      />
      <CreateMetaCampaignModal
        open={createMetaOpen}
        onClose={() => setCreateMetaOpen(false)}
        onSuccess={() => {
          qc.invalidateQueries({ queryKey: ['campaigns'] });
          qc.invalidateQueries({ queryKey: ['campaigns-summary'] });
        }}
      />
    </div>
  );
}

// ─── Campaign Card (toggle removed) ──────────────────────────────────────────

function botLabel(bots: Bot[], slot: number): string {
  const bot = bots.find((item) => item.slot === slot);
  const name = (bot?.name || '').trim();
  return name || `Bot ${slot}`;
}

function CampaignCard({
  campaign, bots, onNavigate, onTemplateClick, onTemplateSetClick, onReminderClick, onMissedClick, onFollowupClick,
}: {
  campaign: Campaign;
  bots: Bot[];
  onNavigate: () => void;
  onTemplateClick: () => void;
  onTemplateSetClick: () => void;
  onReminderClick: () => void;
  onMissedClick: () => void;
  onFollowupClick: () => void;
}) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const templateSet = campaign.template_set ?? [];
  const assignedSlot = campaign.bot_id && campaign.bot_id >= 1 && campaign.bot_id <= 5 ? campaign.bot_id : 1;
  const botMutation = useMutation({
    mutationFn: (bot_id: number) => patch<Campaign>(`/api/campaigns/${campaign.id}`, { bot_id }),
    onSuccess: (_data, bot_id) => {
      qc.invalidateQueries({ queryKey: ['campaigns'] });
      toast('success', `Assigned bot: ${botLabel(bots, bot_id)}`);
    },
    onError: (err: Error) => toast('error', err.message || 'Failed to assign bot.'),
  });
  const botSlots = bots.length === 5 ? bots : [1, 2, 3, 4, 5].map((slot) => bots.find((bot) => bot.slot === slot) ?? { slot, name: `Bot ${slot}` } as Bot);
  return (
    <div
      className="card p-6 flex flex-col gap-5 cursor-pointer hover:border-indigo-300 hover:shadow-elevated transition-all duration-150 group bg-white"
      onClick={onNavigate}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onNavigate()}
      aria-label={`Open ${campaign.name} leads`}
    >
      {/* Top Header Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 flex-1 min-w-0">
          <h3 className="font-bold text-slate-900 text-sm leading-snug truncate group-hover:text-indigo-600 transition-colors">
            {campaign.name}
          </h3>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
            <Globe2 size={13} className={campaign.source === 'meta' ? 'text-indigo-500' : 'text-slate-400'} />
            <span>{campaign.source === 'meta' ? 'Meta' : 'Manual'}</span>
            <span>•</span>
            <span className="font-mono text-[11px] text-slate-400">{campaign.meta_campaign_id}</span>
          </div>
        </div>
        <ActiveBadge active={campaign.is_active} />
      </div>

      <div
        className="space-y-1.5"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Assigned bot
        </label>
        <select
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800"
          value={assignedSlot}
          disabled={botMutation.isPending}
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onChange={(e) => {
            e.stopPropagation();
            const next = Number(e.target.value);
            if (next === assignedSlot) return;
            botMutation.mutate(next);
          }}
          aria-label="Assigned bot"
        >
          {botSlots.map((bot) => (
            <option key={bot.slot} value={bot.slot}>
              {botLabel(bots, bot.slot)}
            </option>
          ))}
        </select>
      </div>

      {/* Template Assignment Picker */}
      <button
        onClick={(e) => { e.stopPropagation(); onTemplateClick(); }}
        className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-all duration-150 flex items-center justify-between ${
          campaign.assigned_template_name
            ? 'border-emerald-200/80 bg-emerald-50/60 text-emerald-800 hover:bg-emerald-100/60'
            : 'border-dashed border-slate-300 text-slate-500 hover:border-indigo-400 hover:text-indigo-600 bg-slate-50/60'
        }`}
        aria-label="Select WhatsApp template"
      >
        <span className="truncate">
          {campaign.assigned_template_name ? `📄 ${campaign.assigned_template_name}` : '+ Assign WhatsApp Template'}
        </span>
        <span className="text-[10px] text-slate-400 font-mono">Change</span>
      </button>

      <button
        onClick={(e) => { e.stopPropagation(); onTemplateSetClick(); }}
        className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-all duration-150 ${
          templateSet.length
            ? 'border-indigo-200/80 bg-indigo-50/50 text-indigo-800 hover:bg-indigo-100/60'
            : 'border-dashed border-slate-300 text-slate-500 hover:border-indigo-400 hover:text-indigo-600 bg-slate-50/60'
        }`}
        aria-label="Manage campaign template set"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="truncate">
            {templateSet.length
              ? `Template set (${templateSet.length}/5)`
              : '+ Assign template set'}
          </span>
          <span className="text-[10px] text-slate-400 font-mono shrink-0">Manage</span>
        </div>
        {templateSet.length > 0 && (
          <p className="mt-1 text-[10px] font-medium text-indigo-700/80 truncate">
            {templateSet.join(', ')}
          </p>
        )}
      </button>

      <button
        onClick={(e) => { e.stopPropagation(); onReminderClick(); }}
        className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-all duration-150 ${
          campaign.reminder_template_name
            ? 'border-indigo-200/80 bg-indigo-50/50 text-indigo-800 hover:bg-indigo-100/60'
            : 'border-dashed border-slate-300 text-slate-500 hover:border-indigo-400 hover:text-indigo-600 bg-slate-50/60'
        }`}
        aria-label="Assign reminder template"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="truncate">
            {campaign.reminder_template_name
              ? `Reminder: ${campaign.reminder_template_name}`
              : '+ Reminder template'}
          </span>
          <span className="text-[10px] text-slate-400 font-mono shrink-0">Change</span>
        </div>
      </button>

      <button
        onClick={(e) => { e.stopPropagation(); onMissedClick(); }}
        className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-all duration-150 ${
          campaign.missed_appointment_template_name
            ? 'border-rose-200/80 bg-rose-50/60 text-rose-800 hover:bg-rose-100/60'
            : 'border-dashed border-slate-300 text-slate-500 hover:border-indigo-400 hover:text-indigo-600 bg-slate-50/60'
        }`}
        aria-label="Assign missed appointment template"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="truncate">
            {campaign.missed_appointment_template_name
              ? `Missed: ${campaign.missed_appointment_template_name}`
              : '+ Missed appointment template'}
          </span>
          <span className="text-[10px] text-slate-400 font-mono shrink-0">Change</span>
        </div>
      </button>

      <button
        onClick={(e) => { e.stopPropagation(); onFollowupClick(); }}
        className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-all duration-150 ${
          campaign.followup_template_name
            ? 'border-amber-200/80 bg-amber-50/60 text-amber-900 hover:bg-amber-100/60'
            : 'border-dashed border-slate-300 text-slate-500 hover:border-indigo-400 hover:text-indigo-600 bg-slate-50/60'
        }`}
        aria-label="Manage follow-up sequence"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="truncate">
            {campaign.followup_template_name
              ? `Follow-up: ${campaign.followup_template_name}`
              : '+ Follow-up sequence'}
          </span>
          <span className="text-[10px] text-slate-400 font-mono shrink-0">
            {campaign.followup_delay_hours ?? 24}h
          </span>
        </div>
        {campaign.followup_template_name && (
          <p className="mt-1 text-[10px] font-medium text-amber-800/80 truncate">
            {campaign.final_template_name
              ? `Final: ${campaign.final_template_name} after ${campaign.final_delay_hours ?? 24}h`
              : 'Final template not set'}
          </p>
        )}
      </button>

      {/* Mini 4-Column Data Grid */}
      <div className="grid grid-cols-4 gap-2 text-center border-y border-slate-100 py-3">
        <div>
          <p className="font-bold text-slate-900 text-sm">{campaign.lead_count}</p>
          <p className="text-[10px] font-semibold text-slate-400 uppercase">Total</p>
        </div>
        <div>
          <p className="font-bold text-slate-900 text-sm">{campaign.messages_sent_count ?? 0}</p>
          <p className="text-[10px] font-semibold text-slate-400 uppercase">Sent</p>
        </div>
        <div>
          <p className="font-bold text-slate-900 text-sm">{campaign.messages_read_count ?? 0}</p>
          <p className="text-[10px] font-semibold text-slate-400 uppercase">Read</p>
        </div>
        <div>
          <p className="font-bold text-emerald-600 text-sm">{campaign.converted_count ?? 0}</p>
          <p className="text-[10px] font-semibold text-slate-400 uppercase">Conv.</p>
        </div>
      </div>

      {/* Footer: date only (Auto Mode toggle removed) */}
      <div className="flex items-center justify-between pt-1">
        <span className="text-[11px] text-slate-400 font-medium">
          Created {format(new Date(campaign.created_at), 'MMM d, yyyy')}
        </span>
        <ActiveBadge active={campaign.is_active} />
      </div>
    </div>
  );
}
