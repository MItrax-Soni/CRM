import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useCrm } from '../context/useCrm';
import type { ViewType } from '../types';

interface PaletteItem {
  id: string;
  group: 'Ask Copilot' | 'Actions' | 'Navigate' | 'Accounts';
  label: string;
  hint?: string;
  icon: string;
  badge?: string;
  run: () => void;
}

const NAV_TARGETS: { view: ViewType; label: string; icon: string }[] = [
  { view: 'pipeline', label: 'Pipeline & Pulse dashboard', icon: 'insights' },
  { view: 'leads', label: 'Deals & Intelligence', icon: 'handshake' },
  { view: 'copilot', label: 'Copilot & Accounts workspace', icon: 'smart_toy' },
  { view: 'debriefs', label: 'Meeting Debriefs', icon: 'record_voice_over' },
  { view: 'analytics', label: 'Analytics', icon: 'monitoring' },
  { view: 'settings', label: 'Settings', icon: 'settings' },
];

export const CommandPaletteModal: React.FC = () => {
  const { isCommandPaletteOpen } = useCrm();
  // Mounting the body only while open resets the query and selection each time.
  return isCommandPaletteOpen ? <PaletteBody /> : null;
};

const PaletteBody: React.FC = () => {
  const {
    setIsCommandPaletteOpen,
    deals,
    setActiveView,
    setSelectedContactDeal,
    setIsCopilotDrawerOpen,
    setIsNewLeadModalOpen,
    sendCopilotMessage,
  } = useCrm();

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const close = () => setIsCommandPaletteOpen(false);

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim().toLowerCase();
    const matches = (text: string) => !q || text.toLowerCase().includes(q);
    const result: PaletteItem[] = [];

    if (q) {
      result.push({
        id: 'ask',
        group: 'Ask Copilot',
        label: `Ask Copilot: "${query.trim()}"`,
        icon: 'auto_awesome',
        run: () => {
          sendCopilotMessage(query.trim());
          setIsCopilotDrawerOpen(true);
        },
      });
    }

    const actions: PaletteItem[] = [
      {
        id: 'new-lead',
        group: 'Actions',
        label: 'Create new lead opportunity',
        icon: 'add_circle',
        run: () => setIsNewLeadModalOpen(true),
      },
      {
        id: 'q3',
        group: 'Actions',
        label: 'Ask Copilot for the revenue gap strategy',
        icon: 'auto_awesome',
        run: () => {
          sendCopilotMessage('Run the Q3 revenue gap and pacing analysis.');
          setIsCopilotDrawerOpen(true);
        },
      },
      {
        id: 'risk',
        group: 'Actions',
        label: 'Which deals are at risk?',
        icon: 'warning',
        run: () => {
          sendCopilotMessage('Which deals are stalled or at risk?');
          setIsCopilotDrawerOpen(true);
        },
      },
    ];
    result.push(...actions.filter((a) => matches(a.label)));

    result.push(
      ...NAV_TARGETS.filter((n) => matches(n.label)).map<PaletteItem>((n) => ({
        id: `nav-${n.view}`,
        group: 'Navigate',
        label: n.label,
        icon: n.icon,
        run: () => setActiveView(n.view),
      }))
    );

    result.push(
      ...deals
        .filter((d) => matches(d.company) || matches(d.champion) || matches(d.sector))
        .slice(0, 8)
        .map<PaletteItem>((d) => ({
          id: `deal-${d.id}`,
          group: 'Accounts',
          label: d.company,
          hint: `${d.champion} · ${d.dealValueFormatted}`,
          icon: d.initials,
          badge: `${d.winProbability}% · ${d.stage}`,
          run: () => {
            setSelectedContactDeal(d);
            setActiveView('copilot');
          },
        }))
    );

    return result;
  }, [query, deals, sendCopilotMessage, setActiveView, setIsCopilotDrawerOpen, setIsNewLeadModalOpen, setSelectedContactDeal]);

  const selected = Math.min(activeIndex, Math.max(items.length - 1, 0));

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${selected}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [selected]);

  const runItem = (item: PaletteItem | undefined) => {
    if (!item) return;
    close();
    item.run();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((selected + 1) % Math.max(items.length, 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((selected - 1 + items.length) % Math.max(items.length, 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      runItem(items[selected]);
    }
  };

  let lastGroup = '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4 bg-black/70 backdrop-blur-md animate-in"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="w-full max-w-2xl rounded-2xl bg-surface-container-high border border-outline-variant/40 shadow-2xl overflow-hidden glass-panel-elevated animate-zoom-in"
      >
        <div className="flex items-center px-4 py-3.5 border-b border-white/10 gap-3">
          <span className="material-symbols-outlined text-secondary text-xl">search</span>
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Type a command, search accounts, or ask Copilot..."
            aria-label="Search commands"
            className="w-full bg-transparent text-on-surface placeholder:text-outline text-base focus:outline-none focus:ring-0 border-none p-0"
          />
          <button
            type="button"
            onClick={close}
            className="px-2 py-0.5 rounded bg-surface-container text-xs font-mono text-outline border border-white/10 hover:text-white"
          >
            ESC
          </button>
        </div>

        <div ref={listRef} className="max-h-96 overflow-y-auto p-2">
          {items.length === 0 && (
            <div className="px-3 py-8 text-center text-sm text-outline">No matches. Try another search.</div>
          )}
          {items.map((item, index) => {
            const showHeader = item.group !== lastGroup;
            lastGroup = item.group;
            const isActive = index === selected;
            return (
              <React.Fragment key={item.id}>
                {showHeader && (
                  <div className="px-3 pt-3 pb-1.5 text-[11px] font-mono uppercase tracking-wider text-outline">{item.group}</div>
                )}
                <button
                  type="button"
                  data-index={index}
                  onMouseMove={() => setActiveIndex(index)}
                  onClick={() => runItem(item)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm transition-colors ${
                    isActive ? 'bg-surface-container text-primary' : 'text-on-surface'
                  }`}
                >
                  {item.group === 'Accounts' ? (
                    <span className="w-8 h-8 rounded-lg bg-surface-container-lowest border border-white/10 flex items-center justify-center font-bold text-xs text-primary shrink-0">
                      {item.icon}
                    </span>
                  ) : (
                    <span className={`material-symbols-outlined text-lg ${isActive ? 'text-primary' : 'text-outline'}`}>{item.icon}</span>
                  )}
                  <span className="flex-1 min-w-0">
                    <span className="block font-medium truncate">{item.label}</span>
                    {item.hint && <span className="block text-xs text-outline truncate">{item.hint}</span>}
                  </span>
                  {item.badge && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-surface-container-lowest text-tertiary font-mono whitespace-nowrap">
                      {item.badge}
                    </span>
                  )}
                  {isActive && <span className="text-xs text-outline font-mono">↵</span>}
                </button>
              </React.Fragment>
            );
          })}
        </div>

        <div className="px-4 py-2 bg-surface-container-lowest/80 border-t border-white/5 flex items-center justify-between text-xs text-outline font-mono">
          <span>↑ ↓ to navigate · ↵ to select</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
};
