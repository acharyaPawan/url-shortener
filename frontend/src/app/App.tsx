import { BrowserRouter, Route, Routes } from 'react-router'
import { AppProviders } from './providers/AppProviders.tsx'
import { CreatorPage } from '../pages/creator/CreatorPage.tsx'

export function App() {
  return (
    <AppProviders>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<CreatorPage />} />
        </Routes>
      </BrowserRouter>
    </AppProviders>
  )
}
