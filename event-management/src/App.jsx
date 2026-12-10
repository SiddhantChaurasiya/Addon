import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ProtectedRoute } from './components/layout/ProtectedRoute'
import { DashboardLayout } from './components/layout/DashboardLayout'

import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { SignupPage } from './pages/SignupPage'
import { PublicEventPage } from './pages/PublicEventPage'
import { RegistrationConfirmationPage } from './pages/RegistrationConfirmationPage'

import { DashboardPage } from './pages/DashboardPage'
import { CreateEventPage } from './pages/CreateEventPage'
import { EventOverviewPage } from './pages/EventOverviewPage'
import { EditEventPage } from './pages/EditEventPage'
import { LandingPageBuilderPage } from './pages/LandingPageBuilderPage'
import { FormBuilderPage } from './pages/FormBuilderPage'
import { TicketCategoriesPage } from './pages/TicketCategoriesPage'
import { ParticipantsPage } from './pages/ParticipantsPage'
import { OrgSettingsPage } from './pages/OrgSettingsPage'
import { NotFoundPage } from './pages/NotFoundPage'

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/event/:slug" element={<PublicEventPage />} />
          <Route
            path="/event/:slug/confirmation/:registrationCode"
            element={<RegistrationConfirmationPage />}
          />

          {/* Protected Organization Routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/events/new" element={<CreateEventPage />} />
              <Route path="/events/:id" element={<EventOverviewPage />} />
              <Route path="/events/:id/edit" element={<EditEventPage />} />
              <Route path="/events/:id/builder" element={<LandingPageBuilderPage />} />
              <Route path="/events/:id/form" element={<FormBuilderPage />} />
              <Route path="/events/:id/tickets" element={<TicketCategoriesPage />} />
              <Route path="/events/:id/participants" element={<ParticipantsPage />} />
              <Route path="/settings" element={<OrgSettingsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
