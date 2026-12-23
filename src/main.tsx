import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from '@/App';
import { migrateLegacyDatabase } from '@/db/db';
import '@/index.css';

registerSW({ immediate: true });

async function boot() {
  try {
    await migrateLegacyDatabase();
  } catch (err) {
    // Never block startup on a migration hiccup — the app opens with whatever
    // is in the current store (old data still intact in the legacy DB).
    console.warn('Noisequit: legacy data migration skipped', err);
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}

void boot();
