import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { lazy, Suspense } from 'react'
import { queryClient } from './queryClient'
import { Shell } from './Shell'
import { NoServerBanner } from './NoServerBanner'
import { Skeleton } from '@/components/Skeleton'

const OrganizationsPage = lazy(() => import('@/features/organizations/OrganizationsPage'))
const OrganizationPage = lazy(() => import('@/features/organizations/OrganizationPage'))
const ContactsPage = lazy(() => import('@/features/contacts/ContactsPage'))
const ContactPage = lazy(() => import('@/features/contacts/ContactPage'))
const DealsPage = lazy(() => import('@/features/deals/DealsPage'))
const DealPage = lazy(() => import('@/features/deals/DealPage'))

function Placeholder({ name }: { name: string }) {
  return <div style={{ padding: 24, fontSize: 24, fontWeight: 700 }}>{name}</div>
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <NoServerBanner />
        <Shell>
          <Suspense fallback={<Skeleton />}>
            <Routes>
              <Route path="/" element={<Placeholder name="Dashboard" />} />
              <Route path="/organizations" element={<OrganizationsPage />} />
              <Route path="/organizations/:id" element={<OrganizationPage />} />
              <Route path="/contacts" element={<ContactsPage />} />
              <Route path="/contacts/:id" element={<ContactPage />} />
              <Route path="/deals" element={<DealsPage />} />
              <Route path="/deals/:id" element={<DealPage />} />
              <Route path="/pipeline" element={<Placeholder name="Pipeline" />} />
            </Routes>
          </Suspense>
        </Shell>
      </BrowserRouter>
      <Toaster richColors position="bottom-right" />
    </QueryClientProvider>
  )
}
