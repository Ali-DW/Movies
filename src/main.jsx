import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { createRouter } from './router';
import './styles/index.css';

function isFramedByAnotherPage() {
  try {
    return window.top !== window.self;
  } catch {
    return true; // a cross-origin parent cannot even be inspected
  }
}

const root = document.getElementById('root');

// GitHub Pages cannot send X-Frame-Options or a frame-ancestors CSP header, so the
// production app refuses to run inside another site's frame (clickjacking protection).
// Development is left alone so editor preview panes keep working.
if (import.meta.env.PROD && isFramedByAnotherPage()) {
  const message = document.createElement('p');
  message.style.cssText = 'font: 15px system-ui, sans-serif; padding: 24px; color: inherit;';
  const link = document.createElement('a');
  link.href = window.location.href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = 'Open YML in its own tab';
  link.style.textDecoration = 'underline';
  message.append('For your security, YML does not run inside other websites. ', link, '.');
  root.replaceChildren(message);
} else {
  const router = createRouter();
  createRoot(root).render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  );
}
