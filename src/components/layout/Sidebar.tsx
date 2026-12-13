import { NavLink } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { LayoutGrid, CalendarDays, Clock, MessageCircle, Settings, CalendarPlus, Store, Bot } from 'lucide-react';
import { Logo } from '../ui/Logo';
import { get } from '../../lib/api';
import type { Bot as BotRecord } from '../../types';

const navItems = [
  { to: '/campaigns', icon: LayoutGrid, label: 'Campaigns' },
  { to: '/daily-appointments', icon: CalendarDays, label: 'Daily Appointment' },
  { to: '/last-30-days', icon: Clock, label: 'Last 30 Days' },
  { to: '/whatsapp', icon: MessageCircle, label: 'WhatsApp', badge: 'Live' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

const BOT_SLOTS = [1, 2, 3, 4, 5];

function sidebarBotName(bots: BotRecord[], slot: number): string {
  const name = (bots.find((bot) => bot.slot === slot)?.name || '').trim();
  return name || `Bot ${slot}`;
}

export function Sidebar() {
  const botsQuery = useQuery<BotRecord[]>({
    queryKey: ['bots'],
    queryFn: () => get<BotRecord[]>('/api/bots'),
  });
  const bots = botsQuery.data ?? [];

  return (
    <aside className="flex flex-col w-64 shrink-0 h-screen bg-[#7F1D1D] text-red-100 sticky top-0 overflow-y-auto border-r border-red-950 select-none shadow-xl">
      {/* Brand Header */}
      <div className="px-6 py-5 border-b border-red-950">
        <Logo theme="dark" size="sm" />
      </div>

      {/* Main nav */}
      <nav className="flex-1 px-3 py-6 space-y-1.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-red-200/70 px-3 mb-2">Navigation</p>
        {navItems.map(({ to, icon: Icon, label, badge }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${
                isActive
                  ? 'bg-red-900 text-white shadow-sm border-l-4 border-red-200'
                  : 'text-red-100/80 hover:bg-red-900/50 hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <div className="flex items-center gap-3">
                  <Icon size={18} className={isActive ? 'text-red-100' : 'text-red-200/80'} />
                  <span>{label}</span>
                </div>
                {badge && (
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    {badge}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}

        <div className="pt-6 mt-4 border-t border-red-950">
          <p className="text-[11px] font-bold uppercase tracking-wider text-red-200/70 px-3 mb-2">Bots</p>
          {BOT_SLOTS.map((slot) => (
            <NavLink
              key={slot}
              to={`/settings/bots/${slot}`}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${
                  isActive
                    ? 'bg-red-900 text-white shadow-sm border-l-4 border-red-200'
                    : 'text-red-100/80 hover:bg-red-900/50 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Bot size={18} className={isActive ? 'text-red-100' : 'text-red-200/80'} />
                  <span className="truncate">{sidebarBotName(bots, slot)}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>

        {/* Calendar section */}
        <div className="pt-6 mt-4 border-t border-red-950">
          <p className="text-[11px] font-bold uppercase tracking-wider text-red-200/70 px-3 mb-2">Calendar & Branch</p>
          <NavLink
            to="/settings/calendars"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${
                isActive
                  ? 'bg-red-900 text-white shadow-sm border-l-4 border-red-200'
                  : 'text-red-100/80 hover:bg-red-900/50 hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <CalendarPlus size={18} className={isActive ? 'text-red-100' : 'text-red-200/80'} />
                <span>Store Branches</span>
              </>
            )}
          </NavLink>
        </div>

        <div className="pt-6 mt-4 border-t border-red-950">
          <p className="text-[11px] font-bold uppercase tracking-wider text-red-200/70 px-3 mb-2">Promotional Stand</p>
          <NavLink
            to="/promotional-stand"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${
                isActive
                  ? 'bg-red-900 text-white shadow-sm border-l-4 border-red-200'
                  : 'text-red-100/80 hover:bg-red-900/50 hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Store size={18} className={isActive ? 'text-red-100' : 'text-red-200/80'} />
                <span>Stand leads</span>
              </>
            )}
          </NavLink>
        </div>
      </nav>

    </aside>
  );
}
