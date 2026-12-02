import React, { useEffect, useRef, useState } from 'react';
import { StoredConversation } from '../../types/conversation';
import { ModelPricing } from '../../types/pricing';
import {
  buildExportReportCsv,
  downloadTextFile,
  formatReportFilename,
  serializeExportReportJson,
} from '../../utils/export-report';

interface ExportReportDropdownProps {
  conversations: StoredConversation[];
  models: ModelPricing[];
  totalMessages: number;
}

export const ExportReportDropdown: React.FC<ExportReportDropdownProps> = ({
  conversations,
  models,
  totalMessages,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const hasData = conversations.length > 0 && totalMessages > 0;

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleExportJson = () => {
    if (!hasData) return;
    const now = Date.now();
    const content = serializeExportReportJson(conversations, models, now);
    downloadTextFile(
      content,
      formatReportFilename('json', now),
      'application/json;charset=utf-8'
    );
    setIsOpen(false);
  };

  const handleExportCsv = () => {
    if (!hasData) return;
    const now = Date.now();
    const content = buildExportReportCsv(conversations, models, now);
    downloadTextFile(
      content,
      formatReportFilename('csv', now),
      'text/csv;charset=utf-8'
    );
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        disabled={!hasData}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        title={hasData ? 'Export usage report' : 'No data to export'}
        className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
      >
        <span>{hasData ? 'Export' : 'No data to export'}</span>
        {hasData && (
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="currentColor"
            className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400"
          >
            <path
              fillRule="evenodd"
              d="M4.22 6.22a.75.75 0 0 1 1.06 0L8 8.94l2.72-2.72a.75.75 0 1 1 1.06 1.06l-3.25 3.25a.75.75 0 0 1-1.06 0L4.22 7.28a.75.75 0 0 1 0-1.06Z"
              clipRule="evenodd"
            />
          </svg>
        )}
      </button>

      {isOpen && hasData && (
        <div
          role="menu"
          aria-label="Export report format"
          className="absolute right-0 z-20 mt-2 w-44 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-lg dark:border-zinc-800 dark:bg-zinc-900"
        >
          <button
            type="button"
            role="menuitem"
            onClick={handleExportJson}
            className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 cursor-pointer dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <span>Export as JSON</span>
            <span className="font-mono text-[10px] text-zinc-400">.json</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={handleExportCsv}
            className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 cursor-pointer dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <span>Export as CSV</span>
            <span className="font-mono text-[10px] text-zinc-400">.csv</span>
          </button>
        </div>
      )}
    </div>
  );
};
