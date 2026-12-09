import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App';
import './styles/global.css';
import './styles/motion.css';
import './styles/tables.css';
import './styles/modules.css';
import './styles/widgets.css';
import './styles/branding.css';
import './styles/quality.css';
const element = document.getElementById('root');
if (!element) throw new Error('Application root missing');
createRoot(element).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
