'use client';

import { clsx } from 'clsx';
import { type ReactNode, useState } from 'react';

export type RankingTab = {
  label: string;
  /** The table, rendered on the server; this component only decides which one is visible. */
  table: ReactNode;
};

/** The overall and per-category rankings list the same restaurants, so they share one slot behind tabs. */
export function RankingTabs({ tabs }: { tabs: RankingTab[] }) {
  const [selected, setSelected] = useState(0);
  const current = tabs[selected] ?? tabs[0];

  return (
    <div className="space-y-3">
      {tabs.length > 1 ? (
        <div className="-mx-4 -my-1 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
          <div role="tablist" aria-label="Rangliste" className="inline-flex gap-1 rounded-full border bg-card p-1 shadow-xs">
            {tabs.map((tab, index) => (
              <button
                key={tab.label}
                type="button"
                role="tab"
                aria-selected={index === selected}
                onClick={() => setSelected(index)}
                className={clsx(
                  'relative touch-target rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors',
                  index === selected ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <div role="tabpanel">{current.table}</div>
    </div>
  );
}
