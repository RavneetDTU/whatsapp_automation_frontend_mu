import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ChevronDown, ChevronRight, ChevronUp, Plus, Save, Trash2 } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { del, get, patch, post } from '../lib/api';
import type { Bot, BotChatMessage } from '../types';
import { Spinner } from '../components/ui/Spinner';
import { ErrorState } from '../components/ui/States';

const VALID_SLOTS = [1, 2, 3, 4, 5];

function ensureEmptyStep(steps: string[]): string[] {
  return steps.some((step) => !step.trim()) ? steps : [...steps, ''];
}

export function BotEditorPage() {
  const { slot } = useParams<{ slot: string }>();
  const slotNum = Number(slot);
  const validSlot = VALID_SLOTS.includes(slotNum);

  const { toast } = useToast();
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [persona, setPersona] = useState('');
  const [instructions, setInstructions] = useState('');
  const [steps, setSteps] = useState<string[]>(['']);
  const [basePrompt, setBasePrompt] = useState('');
  const [demoMessage, setDemoMessage] = useState('');
  const [leadName, setLeadName] = useState('Demo patient');
  const [leadPhone, setLeadPhone] = useState('+27820000000');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadBranch, setLeadBranch] = useState('');
  const [leadCampaign, setLeadCampaign] = useState('Demo campaign');
  const [testType, setTestType] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const { data, isLoading, error, refetch } = useQuery<Bot>({
    queryKey: ['bot', slotNum],
    queryFn: () => get<Bot>(`/api/bots/${slotNum}`),
    enabled: validSlot,
  });

  const chatQuery = useQuery<{ messages: BotChatMessage[] }>({
    queryKey: ['bot-chat', slotNum],
    queryFn: () => get<{ messages: BotChatMessage[] }>(`/api/bots/${slotNum}/chat`),
    enabled: validSlot,
  });

  useEffect(() => {
    if (!data) return;
    setName(data.name || '');
    setPersona(data.persona || '');
    setInstructions(data.instructions || '');
    setSteps(ensureEmptyStep(data.steps?.length ? data.steps : ['']));
    setBasePrompt(data.base_prompt || '');
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      patch<Bot>(`/api/bots/${slotNum}`, {
        name,
        persona,
        instructions,
        steps,
        base_prompt: basePrompt,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bot', slotNum] });
      qc.invalidateQueries({ queryKey: ['bots'] });
      toast('success', 'Bot saved.');
    },
    onError: (err: Error) => toast('error', err.message || 'Failed to save bot.'),
  });

  const chatMutation = useMutation({
    mutationFn: () =>
      post<{ reply: string; messages: BotChatMessage[] }>(`/api/bots/${slotNum}/chat`, {
        message: demoMessage,
        lead_name: leadName,
        lead_phone: leadPhone,
        lead_email: leadEmail,
        lead_branch: leadBranch,
        lead_campaign: leadCampaign,
        test_type: testType || undefined,
      }),
    onSuccess: () => {
      setDemoMessage('');
      qc.invalidateQueries({ queryKey: ['bot-chat', slotNum] });
    },
    onError: (err: Error) => toast('error', err.message || 'Demo chat failed.'),
  });

  const clearChatMutation = useMutation({
    mutationFn: () => del(`/api/bots/${slotNum}/chat`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bot-chat', slotNum] });
      toast('success', 'Demo chat cleared.');
    },
    onError: (err: Error) => toast('error', err.message || 'Failed to clear demo chat.'),
  });

  function updateStep(index: number, value: string) {
    setSteps((prev) => {
      const next = [...prev];
      next[index] = value;
      return ensureEmptyStep(next);
    });
  }

  function removeStep(index: number) {
    setSteps((prev) => {
      const next = prev.filter((_, i) => i !== index);
      return ensureEmptyStep(next.length ? next : ['']);
    });
  }

  function moveStep(index: number, direction: number) {
    setSteps((prev) => {
      const next = [...prev];
      const swap = index + direction;
      if (swap < 0 || swap >= next.length) return prev;
      [next[index], next[swap]] = [next[swap], next[index]];
      return next;
    });
  }

  const messages = chatQuery.data?.messages ?? [];

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length, chatMutation.isPending]);

  if (!validSlot) {
    return <Navigate to="/settings/bots/1" replace />;
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error) {
    return <ErrorState message={(error as Error).message} onRetry={refetch} />;
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <div className="flex-1 min-w-0 overflow-y-auto">
      <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-1">
            <Link to="/settings" className="hover:text-slate-700">
              Settings
            </Link>
            <ChevronRight size={13} />
            <span className="text-slate-800 font-medium">{name.trim() || `Bot ${slotNum}`}</span>
          </div>
          <h1 className="text-base font-bold text-slate-800">Bot {slotNum}</h1>
        </div>
        <button
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
          className="btn-primary"
        >
          {saveMutation.isPending ? <Spinner size="sm" /> : <Save size={15} />}
          Save
        </button>
      </div>

      <div className="p-6 space-y-6 max-w-3xl">
        <div>
          <label className="label">Name</label>
          <input
            className="input"
            value={name}
            maxLength={64}
            onChange={(e) => setName(e.target.value)}
            placeholder={`Bot ${slotNum}`}
          />
          <p className="text-xs text-slate-500 mt-1">Shown in the campaign Assigned bot dropdown.</p>
        </div>

        <div>
          <label className="label">Persona</label>
          <textarea
            className="input min-h-[120px]"
            value={persona}
            onChange={(e) => setPersona(e.target.value)}
          />
        </div>

        <div>
          <label className="label">Instructions</label>
          <textarea
            className="input min-h-[180px]"
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
          />
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="label mb-0">Ordered steps</label>
            <button
              type="button"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
              onClick={() => setSteps((prev) => [...prev, ''])}
            >
              <Plus size={14} />
              Add step
            </button>
          </div>
          {steps.map((step, index) => (
            <div key={index} className="flex items-start gap-2">
              <span className="text-xs font-mono text-slate-400 mt-3 w-5">{index + 1}.</span>
              <input
                className="input flex-1"
                value={step}
                onChange={(e) => updateStep(index, e.target.value)}
                placeholder="Step"
              />
              <div className="flex flex-col gap-1 pt-1">
                <button
                  type="button"
                  className="text-slate-400 hover:text-slate-700"
                  onClick={() => moveStep(index, -1)}
                  aria-label="Move step up"
                >
                  <ChevronUp size={14} />
                </button>
                <button
                  type="button"
                  className="text-slate-400 hover:text-slate-700"
                  onClick={() => moveStep(index, 1)}
                  aria-label="Move step down"
                >
                  <ChevronDown size={14} />
                </button>
              </div>
              <button
                type="button"
                className="text-slate-400 hover:text-rose-600 mt-2"
                onClick={() => removeStep(index)}
                aria-label="Remove step"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>

        <details className="card p-4 bg-white">
          <summary className="cursor-pointer text-sm font-semibold text-slate-800">
            Rules every bot follows
          </summary>
          <p className="text-xs text-slate-500 mt-2 mb-3">
            Saving this shared base prompt changes it for every bot.
          </p>
          <textarea
            className="input min-h-[220px]"
            value={basePrompt}
            onChange={(e) => setBasePrompt(e.target.value)}
          />
        </details>

        <div>
          <label className="label">Autofill preview</label>
          <p className="text-xs text-slate-500 mb-2">
            Facts filled at send time. Not stored on the bot.
          </p>
          <pre className="input min-h-[180px] whitespace-pre-wrap text-xs text-slate-700 overflow-auto">
            {data?.autofill_preview || 'No autofill preview.'}
          </pre>
        </div>
      </div>
      </div>

      <aside className="w-[420px] shrink-0 border-l border-slate-200 bg-white flex flex-col min-h-0">
        <div className="px-4 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Test this bot</h2>
            <p className="text-xs text-slate-500">Sandbox for slot {slotNum} only. Bookings are dry-run.</p>
          </div>
          <button
            type="button"
            className="text-xs font-semibold text-rose-600 hover:text-rose-800"
            onClick={() => clearChatMutation.mutate()}
            disabled={clearChatMutation.isPending}
          >
            Clear
          </button>
        </div>
        <div className="px-4 py-3 border-b border-slate-100 grid grid-cols-2 gap-2">
          <input className="input text-xs" value={leadName} onChange={(e) => setLeadName(e.target.value)} placeholder="Lead name" />
          <input className="input text-xs" value={leadPhone} onChange={(e) => setLeadPhone(e.target.value)} placeholder="Phone" />
          <input className="input text-xs" value={leadEmail} onChange={(e) => setLeadEmail(e.target.value)} placeholder="Email" />
          <input className="input text-xs" value={leadBranch} onChange={(e) => setLeadBranch(e.target.value)} placeholder="Branch" />
          <input className="input text-xs" value={leadCampaign} onChange={(e) => setLeadCampaign(e.target.value)} placeholder="Campaign" />
          <input className="input text-xs" value={testType} onChange={(e) => setTestType(e.target.value)} placeholder="Test type" />
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-slate-50/70">
          {messages.length === 0 && !chatMutation.isPending ? (
            <p className="text-xs text-slate-400 mt-6 text-center">
              Send a message to try this bot without touching a real lead.
            </p>
          ) : (
            messages.map((row, index) => (
              <div
                key={`${row.role}-${index}`}
                className={`text-sm rounded-xl px-3 py-2 whitespace-pre-wrap ${
                  row.role === 'user'
                    ? 'bg-indigo-600 text-white ml-8'
                    : 'bg-white border border-slate-200 text-slate-800 mr-8'
                }`}
              >
                <span className={`block text-[10px] font-bold uppercase tracking-wide mb-1 ${
                  row.role === 'user' ? 'text-indigo-100' : 'text-slate-400'
                }`}>
                  {row.role === 'user' ? 'Lead' : 'Bot'}
                </span>
                {row.content}
              </div>
            ))
          )}
          {chatMutation.isPending && (
            <p className="text-xs text-slate-400">Waiting for reply…</p>
          )}
          <div ref={chatEndRef} />
        </div>
        <form
          className="p-4 border-t border-slate-200 flex gap-2 bg-white"
          onSubmit={(e) => {
            e.preventDefault();
            if (!demoMessage.trim()) return;
            chatMutation.mutate();
          }}
        >
          <input
            className="input flex-1"
            value={demoMessage}
            onChange={(e) => setDemoMessage(e.target.value)}
            placeholder="Type a WhatsApp reply to test"
          />
          <button className="btn-primary" disabled={chatMutation.isPending || !demoMessage.trim()}>
            {chatMutation.isPending ? <Spinner size="sm" /> : 'Send'}
          </button>
        </form>
      </aside>
    </div>
  );
}
