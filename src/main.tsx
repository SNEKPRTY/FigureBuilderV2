import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';

const params = new URLSearchParams(location.search);
if (params.has('spike')) {
  // The engine spike, only while it lives (src/render/spike/).
  import('./render/spike/spike').then(async ({ runSpike }) => {
    const w = window as any;
    try {
      w.__spike = await runSpike(document.getElementById('root')!);
    } catch (e) {
      w.__spike = { error: String((e as Error)?.stack ?? e) };
    }
  });
} else {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
