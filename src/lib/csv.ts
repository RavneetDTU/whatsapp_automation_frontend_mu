import { format } from 'date-fns';
import { STATUS_LABELS } from './leadStatuses';
import type { LeadListItem } from '../types';

export const LEAD_IMPORT_HEADERS = [
  'First name',
  'Last name',
  'Preferred warehouse',
  'Phone number',
  'Email ID',
  'City',
] as const;

function csvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function downloadCsv(filename: string, headers: readonly string[], rows: string[][]): void {
  const csv = [headers, ...rows]
    .map((row) => row.map((cell) => csvCell(String(cell))).join(','))
    .join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function downloadLeadImportTemplate(): void {
  downloadCsv('campaign-leads-template.csv', LEAD_IMPORT_HEADERS, [
    ['Jane', 'Doe', 'Blouberg Branch', '+27 82 123 4567', 'jane@example.com', 'Cape Town'],
  ]);
}

function when(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return format(date, 'MMM d, yyyy HH:mm');
}

/** Appointment slots are stored in the store timezone. Keep that wall clock. */
function slotWhen(value: string | null | undefined): string {
  if (!value) return '';
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (!match) return when(value);
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), Number(match[4]), Number(match[5]));
  return format(date, 'MMM d, yyyy HH:mm');
}

export function downloadLeadsCsv(leads: LeadListItem[]): void {
  const headers = [
    'Name',
    'Phone',
    'Campaign',
    'Created',
    'Status',
    'Branch',
    'Last reply',
    'AI mode',
    'Age',
    'Hearing Loss Stage',
    'Booked at',
    'Appointment',
  ];
  const rows = leads.map((lead) => [
    lead.full_name,
    lead.phone,
    lead.campaign_name ?? 'Direct Inbound',
    when(lead.created_at),
    STATUS_LABELS[lead.status] ?? lead.status,
    (lead.branch ?? '').replace(/ Branch$/, ''),
    when(lead.last_reply_at),
    lead.ai_mode ? 'On' : 'Off',
    lead.age == null ? '' : String(lead.age),
    lead.hearing_loss_stage ?? '',
    when(lead.booked_at),
    slotWhen(lead.appointment),
  ]);
  downloadCsv(`leads-${format(new Date(), 'yyyy-MM-dd')}.csv`, headers, rows);
}
