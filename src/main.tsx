import { createRoot, hydrateRoot } from 'react-dom/client';
import './styles/global.css';
import App from './App';

const root = document.getElementById('root');

if (!root) {
  throw new Error('Triptych could not find its application root.');
}

if (root.firstElementChild) {
  hydrateRoot(root, <App />);
} else {
  createRoot(root).render(<App />);
}
