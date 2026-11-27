import React from 'react';
import { Download, Plus, RotateCcw } from 'lucide-react';
import type { ExportResolution } from '../utils/mockupGeometry';

export type GalleryLayout = 'focus' | 'grid' | 'lineup' | 'group' | 'hero';

interface HeaderProps {
  bottleCount: number;
  layout: GalleryLayout;
  onChangeLayout: (layout: GalleryLayout) => void;
  onOpenAddBottle: () => void;
  onResetAll: () => void;
  onExportAll: () => void;
  exportProgress: { current: number; total: number } | null;
  exportResolution: ExportResolution;
}

export const Header: React.FC<HeaderProps> = ({
  bottleCount,
  layout,
  onChangeLayout,
  onOpenAddBottle,
  onResetAll,
  onExportAll,
  exportProgress,
  exportResolution,
}) => {
  const modes: { id: GalleryLayout; label: string }[] = [
    { id: 'focus', label: 'Bottle View' },
    { id: 'grid', label: `Grid (${bottleCount})` },
    { id: 'lineup', label: 'Lineup' },
    { id: 'group', label: 'Group Scene' },
    { id: 'hero', label: 'Hero & Social' },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[#E3E0D8] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-13 max-w-[1920px] items-center justify-between gap-4 px-4 sm:px-5">
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="#studio-stage"
            onClick={(e) => {
              e.preventDefault();
              onChangeLayout('focus');
            }}
            className="text-base font-semibold tracking-tight text-[#171816] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1F3A28]"
          >
            rill Studio
          </a>
          <span
            aria-hidden="true"
            className="hidden h-4 w-px bg-[#E2DFD6] xl:inline-block"
          />
          <span className="hidden text-xs text-[#666862] xl:inline whitespace-nowrap font-mono tabular-nums">
            {bottleCount} Vessels · {exportResolution.toUpperCase()}
          </span>
        </div>

        <nav
          aria-label="Studio workspace views"
          className="hidden md:flex items-center rounded-lg bg-[#F2F0EA] p-0.5"
        >
          {modes.map((m) => {
            const active = layout === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onChangeLayout(m.id)}
                aria-pressed={active}
                className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  active
                    ? 'bg-white text-[#171816] shadow-xs'
                    : 'text-[#666862] hover:text-[#171816]'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAddBottle}
            className="inline-flex items-center gap-1 rounded-lg border border-[#DFDCD3] bg-white px-2.5 py-1.5 text-xs font-medium text-[#171816] transition-colors hover:bg-[#F5F4F0] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Add Bottle</span>
          </button>

          <button
            type="button"
            onClick={onResetAll}
            title="Reset studio settings"
            aria-label="Reset studio settings"
            className="inline-flex items-center gap-1 rounded-lg border border-[#DFDCD3] bg-white px-2.5 py-1.5 text-xs font-medium text-[#5C5E58] transition-colors hover:text-[#171816] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={onExportAll}
            disabled={exportProgress !== null}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F3A28] px-3 py-1.5 text-xs font-medium text-[#F7F6F2] transition-colors duration-150 hover:bg-[#172C1E] disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F3A28]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {exportProgress
                ? `Exporting ${exportProgress.current}/${exportProgress.total}`
                : `Export All (${bottleCount})`}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
