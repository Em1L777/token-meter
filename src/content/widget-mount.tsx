import React from 'react';
import ReactDOM from 'react-dom/client';
import { TokenMeterWidget } from '../components/widget/TokenMeterWidget';
import tailwindCss from '../styles/globals.css?inline';
import { WidgetMetrics } from '../types/widget';

const HOST_ELEMENT_ID = 'tokenmeter-shadow-host';

export class WidgetController {
  private host: HTMLDivElement;
  private root: ReactDOM.Root;
  private currentMetrics: WidgetMetrics;
  private onModelChange: (modelId: string) => void;

  constructor(
    initialMetrics: WidgetMetrics,
    onModelChange: (modelId: string) => void
  ) {
    this.currentMetrics = initialMetrics;
    this.onModelChange = onModelChange;

    // Удаляем старый экземпляр при повторной инициализации
    const existing = document.getElementById(HOST_ELEMENT_ID);
    if (existing) {
      existing.remove();
    }

    this.host = document.createElement('div');
    this.host.id = HOST_ELEMENT_ID;

    const shadowRoot = this.host.attachShadow({ mode: 'open' });

    // Адаптируем переменные Tailwind v4 для работы внутри Shadow DOM
    const scopedCss = tailwindCss.replace(/:root\b/g, ':host, :root');
    const styleEl = document.createElement('style');
    styleEl.textContent = scopedCss;
    shadowRoot.appendChild(styleEl);

    const mountPoint = document.createElement('div');
    shadowRoot.appendChild(mountPoint);

    document.body.appendChild(this.host);

    this.root = ReactDOM.createRoot(mountPoint);
    this.render();
  }

  public update(metrics: WidgetMetrics): void {
    this.currentMetrics = metrics;
    this.render();
  }

  public destroy(): void {
    this.root.unmount();
    this.host.remove();
  }

  private render(): void {
    this.root.render(
      <React.StrictMode>
        <TokenMeterWidget
          metrics={this.currentMetrics}
          onModelChange={this.onModelChange}
        />
      </React.StrictMode>
    );
  }
}