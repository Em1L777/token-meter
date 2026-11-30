import React, { useEffect, useRef, useState } from 'react';
import { WidgetMetrics, WidgetPosition, WidgetUIState } from '../../types/widget';
import { CompactWidget } from './CompactWidget';
import { ExpandedWidget } from './ExpandedWidget';

const UI_STATE_STORAGE_KEY = 'tokenmeter_widget_ui_state';
const DRAG_THRESHOLD_PX = 4;

interface TokenMeterWidgetProps {
  metrics: WidgetMetrics;
  onModelChange: (modelId: string) => void;
}

export const TokenMeterWidget: React.FC<TokenMeterWidgetProps> = ({
  metrics,
  onModelChange,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [position, setPosition] = useState<WidgetPosition | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isDark, setIsDark] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setIsDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    isDragging: boolean;
    hasMoved: boolean;
    startX: number;
    startY: number;
    initialLeft: number;
    initialTop: number;
  }>({
    isDragging: false,
    hasMoved: false,
    startX: 0,
    startY: 0,
    initialLeft: 0,
    initialTop: 0,
  });

  // Загружаем сохранённую позицию и состояние (свёрнут/развёрнут)
  useEffect(() => {
    if (typeof chrome === 'undefined' || !chrome.storage?.local) {
      setIsLoaded(true);
      return;
    }

    chrome.storage.local.get(UI_STATE_STORAGE_KEY, (result) => {
      const saved = result[UI_STATE_STORAGE_KEY] as WidgetUIState | undefined;
      if (saved) {
        setIsExpanded(Boolean(saved.isExpanded));
        if (saved.position) {
          setPosition(clampPosition(saved.position.x, saved.position.y));
        }
      }
      setIsLoaded(true);
    });
  }, []);

  // Сохраняем UI-состояние в chrome.storage.local
  const persistState = (nextExpanded: boolean, nextPosition: WidgetPosition | null) => {
    if (typeof chrome === 'undefined' || !chrome.storage?.local) return;
    const payload: WidgetUIState = {
      isExpanded: nextExpanded,
      position: nextPosition,
    };
    chrome.storage.local.set({ [UI_STATE_STORAGE_KEY]: payload });
  };

  // Не даём виджету уехать за границы окна браузера
  const clampPosition = (x: number, y: number): WidgetPosition => {
    const rect = containerRef.current?.getBoundingClientRect();
    const width = rect?.width ?? 140;
    const height = rect?.height ?? 44;
    const margin = 12;

    const maxX = Math.max(margin, window.innerWidth - width - margin);
    const maxY = Math.max(margin, window.innerHeight - height - margin);

    return {
      x: Math.min(Math.max(margin, x), maxX),
      y: Math.min(Math.max(margin, y), maxY),
    };
  };

  // Пересчитываем границы при изменении размера окна браузера
  useEffect(() => {
    const handleResize = () => {
      setPosition((prev) => (prev ? clampPosition(prev.x, prev.y) : null));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Игнорируем клик по селекту или кнопкам внутри карточки (кроме компактной кнопки)
    const target = e.target as HTMLElement;
    if (target.closest('select') || (isExpanded && !target.closest('[data-drag-handle="true"]'))) {
      return;
    }

    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    dragStateRef.current = {
      isDragging: true,
      hasMoved: false,
      startX: e.clientX,
      startY: e.clientY,
      initialLeft: rect.left,
      initialTop: rect.top,
    };

    const handlePointerMove = (moveEvent: PointerEvent) => {
      if (!dragStateRef.current.isDragging) return;

      const dx = moveEvent.clientX - dragStateRef.current.startX;
      const dy = moveEvent.clientY - dragStateRef.current.startY;

      if (Math.abs(dx) > DRAG_THRESHOLD_PX || Math.abs(dy) > DRAG_THRESHOLD_PX) {
        dragStateRef.current.hasMoved = true;
      }

      if (dragStateRef.current.hasMoved) {
        const nextPos = clampPosition(
          dragStateRef.current.initialLeft + dx,
          dragStateRef.current.initialTop + dy
        );
        setPosition(nextPos);
      }
    };

    const handlePointerUp = () => {
      if (dragStateRef.current.isDragging && dragStateRef.current.hasMoved) {
        setPosition((currentPos) => {
          persistState(isExpanded, currentPos);
          return currentPos;
        });
      }
      dragStateRef.current.isDragging = false;
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  const handleExpand = () => {
    // Если пользователь перетаскивал плашку, не открываем карточку при отпускании мыши
    if (dragStateRef.current.hasMoved) {
      dragStateRef.current.hasMoved = false;
      return;
    }
    setIsExpanded(true);
    persistState(true, position);
  };

  const handleCollapse = () => {
    setIsExpanded(false);
    persistState(false, position);
  };

  if (!isLoaded) return null;

  // По умолчанию размещаем в правом нижнем углу, если пользователь ещё не двигал виджет
  const style: React.CSSProperties = position
    ? { left: `${position.x}px`, top: `${position.y}px` }
    : { right: '20px', bottom: '20px' };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      style={style}
      className={`fixed z-[2147483647] font-sans antialiased ${isDark ? 'dark' : ''}`}
    >
      {isExpanded ? (
        <ExpandedWidget
          metrics={metrics}
          onModelChange={onModelChange}
          onCollapse={handleCollapse}
        />
      ) : (
        <CompactWidget
          totalCostEur={metrics.totalCostEur}
          hasWarning={Boolean(metrics.domWarning)}
          onExpand={handleExpand}
        />
      )}
    </div>
  );
};