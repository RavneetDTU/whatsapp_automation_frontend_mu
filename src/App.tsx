import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { CampaignsPage } from './pages/CampaignsPage';
import { CampaignLeadsPage } from './pages/CampaignLeadsPage';
import { DailyAppointmentsPage } from './pages/DailyAppointmentsPage';
import { LastThirtyDaysPage } from './pages/LastThirtyDaysPage';
import { WhatsAppInboxPage } from './pages/WhatsAppInboxPage';
import { SettingsPage } from './pages/SettingsPage';
import { CalendarsPage } from './pages/CalendarsPage';
import { CalendarConfigPage } from './pages/CalendarConfigPage';
import { BotEditorPage } from './pages/BotEditorPage';
import { PromotionalStandPage } from './pages/PromotionalStandPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/campaigns" element={<CampaignsPage />} />
          <Route path="/campaigns/:id/leads" element={<CampaignLeadsPage />} />
          <Route path="/daily-appointments" element={<DailyAppointmentsPage />} />
          <Route path="/last-30-days" element={<LastThirtyDaysPage />} />
          <Route path="/whatsapp" element={<WhatsAppInboxPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/settings/calendars" element={<CalendarsPage />} />
          <Route path="/settings/calendars/:id" element={<CalendarConfigPage />} />
          <Route path="/settings/bots" element={<Navigate to="/settings/bots/1" replace />} />
          <Route path="/settings/bots/:slot" element={<BotEditorPage />} />
          <Route path="/promotional-stand" element={<PromotionalStandPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/campaigns" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
