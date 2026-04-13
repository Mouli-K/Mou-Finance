import { createRoot } from 'react-dom/client';

import App from '@/app/App';
import { initializeSQLite } from '@/sqlite-init';
import '@/index.css';

const rootElement = document.getElementById('root')!;
const root = createRoot(rootElement);

console.log('Main: Initiating secure vault bootstrap...');

initializeSQLite()
  .then(() => {
    console.log('Main: Vault secured and open. Rendering Sanctuary...');
    root.render(<App />);
  })
  .catch((error) => {
    console.error('Main: Critical bootstrap failure!', error);
    root.render(
      <div style={{ padding: '40px', backgroundColor: '#fff', minHeight: '100vh', fontFamily: 'sans-serif' }}>
        <h1 style={{ color: '#dc2626' }}>Sanctuary Entry Denied</h1>
        <p style={{ color: '#4b5563', lineHeight: '1.6' }}>
          We encountered a low-level memory error while opening the SQLite vault.
        </p>
        <div style={{ marginTop: '20px', padding: '20px', backgroundColor: '#f3f4f6', borderRadius: '12px' }}>
          <strong>Error Details:</strong>
          <pre style={{ marginTop: '10px', whiteSpace: 'pre-wrap', fontSize: '12px' }}>
            {error instanceof Error ? error.message : String(error)}
          </pre>
        </div>
        <button 
          onClick={() => window.location.reload()}
          style={{ marginTop: '30px', padding: '12px 24px', backgroundColor: '#0040a1', color: '#fff', border: 'none', borderRadius: '100px', fontWeight: 'bold' }}
        >
          Retry Connection
        </button>
      </div>
    );
  });
