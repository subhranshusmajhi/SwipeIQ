import { createRoot, hydrateRoot } from 'react-dom/client'
import './styles/global.css'
import './styles/brand.css'
import './styles/hybrid.css'
import App from './App'

const root = document.getElementById('root')

if (!root) {
  throw new Error('SwipeIQ could not find its application root.')
}

const initialPath = typeof window !== 'undefined' ? window.location.pathname : '/'

if (root.firstElementChild) {
  hydrateRoot(root, <App initialPath={initialPath} />)
} else {
  createRoot(root).render(<App initialPath={initialPath} />)
}
