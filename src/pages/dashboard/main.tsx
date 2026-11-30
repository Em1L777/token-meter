import React from 'react';
import ReactDOM from 'react-dom/client';
import '../../styles/globals.css';

function App() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6 text-center">
        <h1 className="text-xl font-semibold text-emerald-400">TokenMeter</h1>
        <p className="mt-2 text-sm text-zinc-400">Этап 1: сборка и Dashboard работают.</p>
      </div>
    </main>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);