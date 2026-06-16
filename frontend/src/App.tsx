import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Chat from './pages/Chat'
import Voice from './pages/Voice'
import CRM from './pages/CRM'
import Accounting from './pages/Accounting'
import Invoices from './pages/Invoices'
import Tasks from './pages/Tasks'
import Agents from './pages/Agents'
import MemoryPage from './pages/Memory'
import SettingsPage from './pages/Settings'
import WhatsAppPage from './pages/WhatsApp'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="chat" element={<Chat />} />
          <Route path="voice" element={<Voice />} />
          <Route path="agents" element={<Agents />} />
          <Route path="crm" element={<CRM />} />
          <Route path="accounting" element={<Accounting />} />
          <Route path="invoices" element={<Invoices />} />
          <Route path="tasks" element={<Tasks />} />
          <Route path="whatsapp" element={<WhatsAppPage />} />
          <Route path="memory" element={<MemoryPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
