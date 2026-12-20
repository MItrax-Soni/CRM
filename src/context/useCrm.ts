import { createContext, useContext } from 'react';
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

export type NewDeal = Omit<Deal, 'id'>;
export type NewTelemetry = Omit<TelemetrySignal, 'id' | 'timestamp'>;

export interface CrmContextType {
  activeView: ViewType;
  setActiveView: (view: ViewType) => void;

  deals: Deal[];
  addDeal: (deal: NewDeal) => void;
  updateDeal: (id: string, updates: Partial<Deal>) => void;
  deleteDeal: (id: string) => void;
  moveDealStage: (id: string, stage: DealStage) => void;

  crmUpdates: CrmFieldUpdate[];
  toggleCrmUpdateApproval: (id: string) => void;
  updateCrmUpdateValue: (id: string, value: string) => void;
  approveAllCrmUpdates: () => void;

  actionItems: ActionItem[];
  toggleActionItem: (id: string) => void;
  dispatchActionItem: (id: string, message?: string) => void;

  telemetrySignals: TelemetrySignal[];
  logTelemetry: (signal: NewTelemetry) => void;

  notifications: NotificationItem[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  isCommandPaletteOpen: boolean;
  setIsCommandPaletteOpen: (open: boolean) => void;
  isCopilotDrawerOpen: boolean;
  setIsCopilotDrawerOpen: (open: boolean) => void;
  isNewLeadModalOpen: boolean;
  setIsNewLeadModalOpen: (open: boolean) => void;

  toasts: Toast[];
  showToast: (message: string, type?: ToastType) => void;
  removeToast: (id: string) => void;

  copilotMessages: CopilotMessage[];
  isCopilotTyping: boolean;
  sendCopilotMessage: (text: string) => void;
  clearCopilotChat: () => void;

  selectedContactDeal: Deal;
  setSelectedContactDeal: (deal: Deal) => void;

  settings: PlatformSettings;
  updateSettings: (settings: PlatformSettings) => void;

  resetDemoData: () => void;
}

export const CrmContext = createContext<CrmContextType | undefined>(undefined);

export const useCrm = (): CrmContextType => {
  const context = useContext(CrmContext);
  if (!context) {
    throw new Error('useCrm must be used within a CrmProvider');
  }
  return context;
};
