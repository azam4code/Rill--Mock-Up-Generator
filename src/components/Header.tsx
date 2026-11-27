import React from 'react';
import { Download } from 'lucide-react';

export type ActiveSection = 'lineup' | 'inspector' | 'specs' | 'prompts';

interface HeaderProps {
  bottleCount: number;
  activeSection: ActiveSection;
  onNavigate: (section: ActiveSection) => void;
  onExportAll: () => void;
  exportProgress: { current: number; total: number } | null;
}

export const Header: React.FC<HeaderProps> = ({
  bottleCount,
  activeSection,
  onNavigate,
  onExportAll,
  exportProgress,
}) => {
  const navItems: { id: ActiveSection; label: string }[] = [
    { id: 'lineup', label: 'Lineup' },
    { id: 'inspector', label: 'Inspector' },
    { id: 'specs', label: 'Brand Specs' },
    { id: 'prompts', label: 'Prompts' },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[#E3E0D8] bg-[#F6F5F1]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-6 py-4">
        <a
          href="#lineup"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('lineup');
          }}
          className="text-lg font-semibold tracking-tight text-[#171816] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1F3A28]"
        >
          rill Studio
        </a>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1F3A28] ${
                  isActive ? 'text-[#171816]' : 'text-[#666862] hover:text-[#171816]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#1F3A28]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onExportAll}
            disabled={exportProgress !== null}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1F3A28] px-4 py-2 text-xs font-medium text-[#F7F6F2] transition-colors duration-150 hover:bg-[#172C1E] disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F3A28]"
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
