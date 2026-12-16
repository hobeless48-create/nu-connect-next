import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { PROTOTYPE_DATA_BADGE } from '../../data/mockCampusData';

interface ModalShellProps {
  badge?: string;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  headerActions?: React.ReactNode;
  hideCloseButton?: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

/**
 * Shared modal container: bottom-sheet on mobile (<640px) with 92dvh cap & >=44px touch targets,
 * centered dialog on desktop, and strictly NO backdrop-blur over the canvas.
 */
export const ModalShell: React.FC<ModalShellProps> = ({
  badge = PROTOTYPE_DATA_BADGE,
  title,
  subtitle,
  maxWidthClass = 'max-w-2xl',
  headerActions,
  hideCloseButton = false,
  onClose,
  children,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !hideCloseButton) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hideCloseButton, onClose]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/60 p-0 pt-[env(safe-area-inset-top)] sm:items-center sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget && !hideCloseButton) onClose();
      }}
    >
      <div
        className={`flex max-h-[92dvh] w-full ${maxWidthClass} flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:max-h-[90dvh] sm:rounded-3xl`}
      >
        {/* Mobile Bottom-Sheet Handle */}
        <div className="flex justify-center bg-amber-50/75 pt-2 sm:hidden" aria-hidden="true">
          <span className="h-1.5 w-10 rounded-full bg-slate-300" />
        </div>

        <div className="flex items-start justify-between gap-2 border-b border-slate-100 bg-amber-50/75 px-4 py-3 sm:px-6 sm:py-3.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">{title}</h2>
              <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-white">
                {badge}
              </span>
            </div>
            {subtitle && (
              <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">{subtitle}</p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {headerActions}
            {!hideCloseButton && (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                aria-label="ปิดหน้าต่าง"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
        <div className="overflow-y-auto overscroll-contain p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
          {children}
        </div>
      </div>
    </div>
  );
};
