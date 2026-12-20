import React, { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import type {
  ViewType,
  Deal,
  DealStage,
  CrmFieldUpdate,
  ActionItem,
  TelemetrySignal,
  NotificationItem,
  CopilotMessage,
  PlatformSettings,
  Toast,
  ToastType,
} from '../types';
import {
  initialDeals,
  initialCrmUpdates,
  initialActionItems,
  initialTelemetry,
  initialNotifications,
  initialSettings,
  initialCopilotMessages,
} from '../data/seed';
import { usePersistentState, clearPersistedState } from '../lib/storage';
import { generateCopilotReply } from '../lib/copilot';
import { formatCurrency } from '../lib/format';
import { CrmContext, type NewDeal, type NewTelemetry } from './useCrm';

let idCounter = 0;
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(idCounter++).toString(36)}`;

const STAGE_FROM_TEXT: [RegExp, DealStage][] = [
  [/won|closed/i, 'Closed Won'],
  [/contract|negotiat|signature|msa/i, 'Contract Sent'],
  [/proposal|eval|technical/i, 'Proposal'],
  [/qualif|discovery/i, 'Qualified'],
  [/risk|stall/i, 'At Risk'],
];

const stageFromText = (text: string): DealStage | undefined =>
  STAGE_FROM_TEXT.find(([pattern]) => pattern.test(text))?.[1];

const celebrate = (particleCount = 80) => confetti({ particleCount, spread: 70, origin: { y: 0.65 } });

export const CrmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeView, setActiveView] = usePersistentState<ViewType>('activeView', 'pipeline');
  const [deals, setDeals] = usePersistentState<Deal[]>('deals', initialDeals);
  const [crmUpdates, setCrmUpdates] = usePersistentState<CrmFieldUpdate[]>('crmUpdates', initialCrmUpdates);
  const [actionItems, setActionItems] = usePersistentState<ActionItem[]>('actionItems', initialActionItems);
  const [telemetrySignals, setTelemetrySignals] = usePersistentState<TelemetrySignal[]>('telemetry', initialTelemetry);
  const [notifications, setNotifications] = usePersistentState<NotificationItem[]>('notifications', initialNotifications);
  const [copilotMessages, setCopilotMessages] = usePersistentState<CopilotMessage[]>('copilotMessages', initialCopilotMessages);
  const [settings, setSettings] = usePersistentState<PlatformSettings>('settings', initialSettings);
  const [selectedDealId, setSelectedDealId] = usePersistentState<string>('selectedDealId', 'horizon-cloud-labs');

  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isCopilotDrawerOpen, setIsCopilotDrawerOpen] = useState(false);
  const [isNewLeadModalOpen, setIsNewLeadModalOpen] = useState(false);
  const [isCopilotTyping, setIsCopilotTyping] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Deals are read inside delayed callbacks (copilot replies), so keep a ref to the latest list.
  const dealsRef = useRef(deals);
  useEffect(() => {
    dealsRef.current = deals;
  }, [deals]);

  const selectedContactDeal = deals.find((d) => d.id === selectedDealId) ?? deals[0] ?? initialDeals[0];

  // ---------------------------------------------------------------- toasts
  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = 'purple') => {
      const id = newId('toast');
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      window.setTimeout(() => removeToast(id), 4000);
    },
    [removeToast]
  );

  // ------------------------------------------------------------- telemetry
  const logTelemetry = useCallback(
    (signal: NewTelemetry) => {
      setTelemetrySignals((prev) => [{ ...signal, id: newId('t'), timestamp: 'Just now' }, ...prev].slice(0, 50));
    },
    [setTelemetrySignals]
  );

  const pushNotification = useCallback(
    (item: Omit<NotificationItem, 'id' | 'time' | 'read'>) => {
      setNotifications((prev) => [{ ...item, id: newId('n'), time: 'Just now', read: false }, ...prev].slice(0, 30));
    },
    [setNotifications]
  );

  // ----------------------------------------------------------------- deals
  const addDeal = (dealData: NewDeal) => {
    const deal: Deal = { ...dealData, id: newId('deal') };
    setDeals((prev) => [deal, ...prev]);
    logTelemetry({
      type: 'email',
      title: 'Opportunity Created',
      description: `${deal.company} added to pipeline at ${deal.dealValueFormatted} (${deal.stage}).`,
      confidence: `${deal.winProbability}%`,
      icon: 'add_business',
      color: 'secondary',
    });
    showToast(`Lead created for ${deal.company}. Win probability: ${deal.winProbability}%`, 'success');
    celebrate(60);
  };

  const updateDeal = (id: string, updates: Partial<Deal>) => {
    setDeals((prev) => prev.map((d) => (d.id === id ? { ...d, ...updates } : d)));
  };

  const deleteDeal = (id: string) => {
    const deal = deals.find((d) => d.id === id);
    if (!deal) return;
    if (deals.length <= 1) {
      showToast('The pipeline needs at least one deal.', 'warning');
      return;
    }
    setDeals((prev) => prev.filter((d) => d.id !== id));
    showToast(`${deal.company} removed from the pipeline.`, 'info');
  };

  const moveDealStage = (id: string, stage: DealStage) => {
    const deal = deals.find((d) => d.id === id);
    if (!deal || deal.stage === stage) return;

    const updates: Partial<Deal> = { stage };
    if (stage === 'Closed Won') {
      Object.assign(updates, {
        winProbability: 100,
        healthScore: Math.max(deal.healthScore, 95),
        statusType: 'accelerating',
        category: undefined,
        velocity: 'Closed',
        prescribedAction: 'Schedule onboarding kickoff',
      } satisfies Partial<Deal>);
    } else if (stage === 'At Risk') {
      Object.assign(updates, {
        statusType: 'risk',
        category: 'at_risk',
        colorClass: 'error',
        winProbability: Math.min(deal.winProbability, 45),
      } satisfies Partial<Deal>);
    } else {
      const baseline: Record<string, number> = { Qualified: 55, Proposal: 70, 'Contract Sent': 85 };
      Object.assign(updates, {
        statusType: 'accelerating',
        category: stage === 'Contract Sent' ? 'contract_sent' : deal.category === 'at_risk' ? 'high_intent' : deal.category,
        colorClass: deal.colorClass === 'error' ? 'secondary' : deal.colorClass,
        winProbability:
          deal.stage === 'Closed Won' || deal.stage === 'At Risk'
            ? baseline[stage]
            : Math.max(deal.winProbability, baseline[stage] ?? deal.winProbability),
      } satisfies Partial<Deal>);
    }
    updateDeal(id, updates);

    logTelemetry({
      type: stage === 'At Risk' ? 'security' : 'email',
      title: 'Stage Changed',
      description: `${deal.company} moved from ${deal.stage} to ${stage}.`,
      icon: stage === 'Closed Won' ? 'emoji_events' : 'swap_horiz',
      color: stage === 'At Risk' ? 'error' : 'tertiary',
    });

    if (stage === 'Closed Won') {
      pushNotification({
        title: 'Deal Closed Won',
        message: `${deal.company} signed for ${formatCurrency(deal.dealValue)}.`,
        type: 'success',
        linkView: 'analytics',
      });
      showToast(`${deal.company} closed won! ${deal.dealValueFormatted} added to bookings.`, 'success');
      celebrate(120);
    } else {
      showToast(`${deal.company} moved to ${stage}.`, stage === 'At Risk' ? 'warning' : 'info');
    }
  };

  // ------------------------------------------------------------ CRM updates
  const toggleCrmUpdateApproval = (id: string) => {
    setCrmUpdates((prev) => prev.map((u) => (u.id === id ? { ...u, approved: !u.approved } : u)));
  };

  const updateCrmUpdateValue = (id: string, value: string) => {
    setCrmUpdates((prev) => prev.map((u) => (u.id === id ? { ...u, neuralUpdate: value } : u)));
  };

  const approveAllCrmUpdates = () => {
    setCrmUpdates((prev) => prev.map((u) => ({ ...u, approved: true })));

    const updates: Partial<Deal> = {};
    for (const u of crmUpdates) {
      if (/stage/i.test(u.field)) {
        const stage = stageFromText(u.neuralUpdate);
        if (stage) updates.stage = stage;
      } else if (/value|arr|amount/i.test(u.field)) {
        const amount = parseInt(u.neuralUpdate.replace(/[^0-9]/g, ''), 10);
        if (amount > 0) {
          updates.dealValue = amount;
          updates.dealValueFormatted = u.neuralUpdate.trim().startsWith('$') ? u.neuralUpdate.trim() : formatCurrency(amount);
        }
      } else if (/close date/i.test(u.field)) {
        updates.velocity = `Target close ${u.neuralUpdate}`;
      }
    }
    updateDeal('horizon-cloud-labs', updates);

    logTelemetry({
      type: 'zoom',
      title: 'CRM Fields Synchronized',
      description: `${crmUpdates.length} debrief-derived field updates written to Horizon Cloud Labs.`,
      confidence: '99%',
      icon: 'sync',
      color: 'tertiary',
    });
    showToast(`All ${crmUpdates.length} CRM modifications approved and synchronized into the live pipeline.`, 'success');
    celebrate();
  };

  // ----------------------------------------------------------- action items
  const toggleActionItem = (id: string) => {
    setActionItems((prev) => prev.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item)));
  };

  const dispatchActionItem = (id: string, message?: string) => {
    const item = actionItems.find((i) => i.id === id);
    if (!item) return;
    setActionItems((prev) => prev.map((i) => (i.id === id ? { ...i, completed: true } : i)));
    showToast(message ?? `Dispatched: ${item.title}`, message ? 'success' : 'purple');
    logTelemetry({
      type: 'email',
      title: 'Action Item Dispatched',
      description: `${item.title}: delivered on behalf of ${item.assignee}.`,
      confidence: '99%',
      icon: item.actionType === 'calendar' ? 'event' : 'send',
      color: 'tertiary',
    });
  };

  // --------------------------------------------------------- notifications
  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  // --------------------------------------------------------------- copilot
  const sendCopilotMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setCopilotMessages((prev) => [...prev, { id: newId('msg'), sender: 'user', text: trimmed, timestamp: time }]);
    setIsCopilotTyping(true);

    window.setTimeout(() => {
      const reply = generateCopilotReply(trimmed, dealsRef.current);
      setCopilotMessages((prev) => [...prev, { id: newId('msg'), sender: 'copilot', text: reply, timestamp: time }]);
      setIsCopilotTyping(false);
    }, 650);
  };

  const clearCopilotChat = () => setCopilotMessages(initialCopilotMessages);

  // ----------------------------------------------------------------- misc
  const setSelectedContactDeal = (deal: Deal) => setSelectedDealId(deal.id);

  const updateSettings = (next: PlatformSettings) => setSettings(next);

  const resetDemoData = () => {
    clearPersistedState();
    setDeals(initialDeals);
    setCrmUpdates(initialCrmUpdates);
    setActionItems(initialActionItems);
    setTelemetrySignals(initialTelemetry);
    setNotifications(initialNotifications);
    setCopilotMessages(initialCopilotMessages);
    setSettings(initialSettings);
    setSelectedDealId('horizon-cloud-labs');
    showToast('Demo workspace restored to its original sample data.', 'success');
  };

  // Global keyboard shortcuts: Ctrl/⌘+K toggles the palette, Escape closes the top overlay.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((open) => !open);
        return;
      }
      if (e.key === 'Escape') {
        if (isCommandPaletteOpen) setIsCommandPaletteOpen(false);
        else if (isNewLeadModalOpen) setIsNewLeadModalOpen(false);
        else if (isCopilotDrawerOpen) setIsCopilotDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCommandPaletteOpen, isNewLeadModalOpen, isCopilotDrawerOpen]);

  return (
    <CrmContext.Provider
      value={{
        activeView,
        setActiveView,
        deals,
        addDeal,
        updateDeal,
        deleteDeal,
        moveDealStage,
        crmUpdates,
        toggleCrmUpdateApproval,
        updateCrmUpdateValue,
        approveAllCrmUpdates,
        actionItems,
        toggleActionItem,
        dispatchActionItem,
        telemetrySignals,
        logTelemetry,
        notifications,
        markNotificationRead,
        markAllNotificationsRead,
        isCommandPaletteOpen,
        setIsCommandPaletteOpen,
        isCopilotDrawerOpen,
        setIsCopilotDrawerOpen,
        isNewLeadModalOpen,
        setIsNewLeadModalOpen,
        toasts,
        showToast,
        removeToast,
        copilotMessages,
        isCopilotTyping,
        sendCopilotMessage,
        clearCopilotChat,
        selectedContactDeal,
        setSelectedContactDeal,
        settings,
        updateSettings,
        resetDemoData,
      }}
    >
      {children}
    </CrmContext.Provider>
  );
};
