import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import Eoyr2026Page from '../src/Eoyr2026Page'
import { ThemeProvider } from './theme'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <Eoyr2026Page />
    </ThemeProvider>
  </StrictMode>,
)
