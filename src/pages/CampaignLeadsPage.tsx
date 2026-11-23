import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, Link } from 'react-router-dom';
import { format } from 'date-fns';
import { ChevronRight, Search, FileText, Upload } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { get, patch } from '../lib/api';
import type { Campaign, CampaignLeadsPaginatedResponse, LeadListItem } from '../types';
import { StatusBadge } from '../components/ui/Badge';
import { Toggle } from '../components/ui/Toggle';
import { TableSkeleton } from '../components/ui/Spinner';
import { ErrorState, EmptyState } from '../components/ui/States';
import { Pagination } from '../components/ui/Pagination';
import { LeadModal } from '../components/leads/LeadModal';
import { TemplatePicker } from '../components/campaigns/TemplatePicker';
import { TemplateSetPicker } from '../components/campaigns/TemplateSetPicker';
import { AppointmentTemplatePicker } from '../components/campaigns/AppointmentTemplatePicker';
import { FollowupSequencePicker } from '../components/campaigns/FollowupSequencePicker';
import { CsvImportHelpButton, CsvImportModal } from '../components/campaigns/CsvImportModal';

const LIMIT = 50;

export function CampaignLeadsPage() {
  const { id: campaignId } = useParams<{ id: string }>();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const [selectedLead, setSelectedLead] = useState<string | null>(null);
  const [templateOpen, setTemplateOpen] = useState(false);
  const [templateSetOpen, setTemplateSetOpen] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [missedOpen, setMissedOpen] = useState(false);
  const [followupOpen, setFollowupOpen] = useState(false);
  const [csvOpen, setCsvOpen] = useState(false);

  const campaignQuery = useQuery<Campaign[]>({
    queryKey: ['campaigns'],
    queryFn: () => get<Campaign[]>('/api/campaigns?limit=100'),
  });

  const campaign = campaignQuery.data?.find((c) => c.id === campaignId);

  const leadsQuery = useQuery<CampaignLeadsPaginatedResponse>({
    queryKey: ['campaign-leads', campaignId, offset],
    queryFn: () =>
      get<CampaignLeadsPaginatedResponse>(
        `/api/campaigns/${campaignId}/leads?limit=${LIMIT}&offset=${offset}`,
      ),
    enabled: !!campaignId,
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) =>
      patch(`/api/campaigns/${id}`, { is_active }),
    onMutate: async ({ id, is_active }) => {
      await qc.cancelQueries({ queryKey: ['campaigns'] });
      const prev = qc.getQueryData<Campaign[]>(['campaigns']);
      qc.setQueryData<Campaign[]>(['campaigns'], (old) =>
        old?.map((c) => (c.id === id ? { ...c, is_active } : c)),
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(['campaigns'], ctx.prev);
      toast('error', 'Failed to update Auto Message.');
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['campaigns'] }),
  });


  const filtered = (leadsQuery.data?.items ?? []).filter((l) =>
    `${l.full_name} ${l.phone}`.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="p-6 space-y-5">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <Link to="/campaigns" className="hover:text-slate-700">Campaigns</Link>
        <ChevronRight size={14} />
        <span className="text-slate-800 font-medium truncate">{campaign?.name ?? '...'}</span>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-bold text-slate-800 truncate">
          {campaign?.name ? `${campaign.name} — Leads` : 'Campaign Leads'}
        </h1>
        <div className="flex items-center gap-3 shrink-0 flex-wrap justify-end">
          {campaign && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-600">Auto Message</span>
              <Toggle
                enabled={campaign.is_active}
                onChange={(val) => toggleMutation.mutate({ id: campaign.id, is_active: val })}
                label="Toggle Auto Message"
              />
            </div>
          )}
          <div className="flex items-center">
            <button
              onClick={() => setCsvOpen(true)}
              className="btn-secondary"
            >
              <Upload size={15} />
              Upload CSV
            </button>
            <CsvImportHelpButton />
          </div>
          <button
            onClick={() => setTemplateOpen(true)}
            className="btn-secondary"
          >
            <FileText size={15} />
            Select Template
          </button>
          <button
            onClick={() => setTemplateSetOpen(true)}
            className="btn-secondary"
          >
            <FileText size={15} />
            Template set ({(campaign?.template_set ?? []).length}/5)
          </button>
          <button
            onClick={() => setReminderOpen(true)}
            className="btn-secondary"
          >
            <FileText size={15} />
            {campaign?.reminder_template_name ? `Reminder: ${campaign.reminder_template_name}` : 'Reminder template'}
          </button>
          <button
            onClick={() => setMissedOpen(true)}
            className="btn-secondary"
          >
            <FileText size={15} />
            {campaign?.missed_appointment_template_name
              ? `Missed: ${campaign.missed_appointment_template_name}`
              : 'Missed appointment'}
          </button>
          <button
            onClick={() => setFollowupOpen(true)}
            className="btn-secondary"
          >
            <FileText size={15} />
            Follow-up sequence
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          placeholder="Search by name or phone…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input pl-9"
        />
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {['Name', 'Phone', 'Status', 'Date'].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leadsQuery.isLoading ? (
                <tr><td colSpan={4}><TableSkeleton rows={8} cols={4} /></td></tr>
              ) : leadsQuery.error ? (
                <tr><td colSpan={4}><ErrorState message={(leadsQuery.error as Error).message} onRetry={leadsQuery.refetch} /></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={4}><EmptyState title="No leads found" description="No leads match your search." /></td></tr>
              ) : (
                filtered.map((lead) => (
                  <LeadRow
                    key={lead.id}
                    lead={lead}
                    onClick={() => setSelectedLead(lead.id)}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
        {leadsQuery.data && (
          <Pagination
            total={leadsQuery.data.total}
            limit={LIMIT}
            offset={offset}
            onPageChange={setOffset}
          />
        )}
      </div>

      {/* Lead modal */}
      {selectedLead && (
        <LeadModal
          leadId={selectedLead}
          open={!!selectedLead}
          onClose={() => setSelectedLead(null)}
        />
      )}

      {/* Template picker */}
      {campaignId && (
        <TemplatePicker
          campaignId={campaignId}
          open={templateOpen}
          onClose={() => setTemplateOpen(false)}
        />
      )}
      {campaignId && (
        <TemplateSetPicker
          campaignId={campaignId}
          currentSet={campaign?.template_set ?? []}
          open={templateSetOpen}
          onClose={() => setTemplateSetOpen(false)}
        />
      )}
      {campaignId && (
        <AppointmentTemplatePicker
          campaignId={campaignId}
          field="reminder_template_name"
          currentName={campaign?.reminder_template_name ?? null}
          title="Reminder template"
          subtitle="Sent by the appointment bot at 10:00 South Africa time the day before the visit."
          open={reminderOpen}
          onClose={() => setReminderOpen(false)}
        />
      )}
      {campaignId && (
        <AppointmentTemplatePicker
          campaignId={campaignId}
          field="missed_appointment_template_name"
          currentName={campaign?.missed_appointment_template_name ?? null}
          title="Missed appointment template"
          subtitle="Sent only when a person presses the button after the appointment time has passed."
          open={missedOpen}
          onClose={() => setMissedOpen(false)}
        />
      )}
      {campaignId && (
        <FollowupSequencePicker
          campaignId={campaignId}
          followupTemplateName={campaign?.followup_template_name ?? null}
          finalTemplateName={campaign?.final_template_name ?? null}
          followupDelayHours={campaign?.followup_delay_hours ?? 24}
          finalDelayHours={campaign?.final_delay_hours ?? 24}
          open={followupOpen}
          onClose={() => setFollowupOpen(false)}
        />
      )}
      {campaignId && (
        <CsvImportModal
          campaignId={campaignId}
          autoMessage={Boolean(campaign?.is_active)}
          assignedTemplateName={campaign?.assigned_template_name ?? null}
          open={csvOpen}
          onClose={() => setCsvOpen(false)}
        />
      )}
    </div>
  );
}

function LeadRow({ lead, onClick }: {
  lead: LeadListItem; onClick: () => void;
}) {
  return (
    <tr
      className="hover:bg-slate-50 cursor-pointer transition-colors"
      onClick={onClick}
    >
      <td className="px-4 py-3 font-medium text-slate-800">{lead.full_name}</td>
      <td className="px-4 py-3 text-slate-600">{lead.phone}</td>
      <td className="px-4 py-3"><StatusBadge status={lead.status} /></td>
      <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">
        {format(new Date(lead.created_at), 'MMM d, yyyy')}
      </td>
    </tr>
  );
}
