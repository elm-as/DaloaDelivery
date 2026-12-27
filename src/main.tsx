import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { SupabaseProvider } from './contexts/SupabaseContext';
import App from './App';
import { ErrorBoundary } from './components/layout/ErrorBoundary';
import StatusPill from './components/layout/StatusPill';
import '@fontsource-variable/figtree/index.css';
import 'leaflet/dist/leaflet.css';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
    <BrowserRouter>
      <SupabaseProvider>
        <App />
        <StatusPill />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              borderRadius: '12px',
              background: '#1F2937',
              color: '#F9FAFB',
              fontSize: '14px',
            },
          }}
        />
      </SupabaseProvider>
    </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>
);
