import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initAutoPwaUpdates } from './utils/pwaUpdater';
import { applyStoredAppTextScale } from './utils/textSize';

applyStoredAppTextScale();
initAutoPwaUpdates();

createRoot(document.getElementById('root')!).render(<App />);
