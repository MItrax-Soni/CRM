import React, { useEffect } from 'react';
import { CrmProvider } from './context/CrmContext';
import { useCrm } from './context/useCrm';
import { Sidebar } from './components/Sidebar';
import { TopNav } from './components/TopNav';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { CopilotDrawer } from './components/CopilotDrawer';
import { NewLeadModal } from './components/NewLeadModal';
import { ToastContainer } from './components/ToastContainer';

import { PipelineDashboardView } from './views/PipelineDashboardView';
import { LeadFeedScoringView } from './views/LeadFeedScoringView';
import { MeetingDebriefView } from './views/MeetingDebriefView';
import { ContactDossierCopilotView } from './views/ContactDossierCopilotView';
import { AnalyticsView } from './views/AnalyticsView';
import { SettingsView } from './views/SettingsView';

const MainContent: React.FC = () => {
  const { activeView, selectedContactDeal } = useCrm();

  // Each view starts at the top instead of inheriting the previous view's scroll position.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [activeView]);

  return (
    <main
      className={`ml-72 ${
        activeView === 'copilot' ? 'pt-20 px-4 pb-4 h-screen overflow-hidden' : 'pt-20 px-8 pb-12 min-h-screen overflow-y-auto'
      }`}
    >
      {activeView === 'pipeline' && <PipelineDashboardView />}
      {activeView === 'leads' && <LeadFeedScoringView />}
      {activeView === 'debriefs' && <MeetingDebriefView />}
      {/* Keyed by deal so the composer re-drafts whenever a different account is opened. */}
      {activeView === 'copilot' && <ContactDossierCopilotView key={selectedContactDeal.id} />}
      {activeView === 'analytics' && <AnalyticsView />}
      {activeView === 'settings' && <SettingsView />}
    </main>
  );
};

export function App() {
  return (
    <CrmProvider>
      <div className="bg-background text-on-surface min-h-screen antialiased selection:bg-primary-container selection:text-on-primary-container">
        <Sidebar />
        <TopNav />
        <MainContent />

        <CommandPaletteModal />
        <CopilotDrawer />
        <NewLeadModal />
        <ToastContainer />
      </div>
    </CrmProvider>
  );
}

export default App;
