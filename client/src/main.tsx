import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { trackGlassPointer } from './utils/glass'

// Brilho de vidro que acompanha o ponteiro (mesma lógica do SIO)
trackGlassPointer()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
