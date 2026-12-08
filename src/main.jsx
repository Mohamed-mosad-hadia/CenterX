import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App.jsx';
import './styles/variables.css';
import './styles/global.css';
import './styles/layout.css';
import './styles/components/ui.css';
import './styles/components/students.css';
import './styles/components/modals.css';
import './styles/components/login.css';
import './styles/components/student-dashboard.css';

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
