import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initAutoPwaUpdates } from './utils/pwaUpdater';

initAutoPwaUpdates();

createRoot(document.getElementById('root')!).render(<App />);
