import { Routes, Route, Navigate } from 'react-router-dom'
import Header from './components/Header'
import Footer from './components/Footer'
import ScrollToTop from './components/ScrollToTop'
import Home from './pages/Home'
import LeLieu from './pages/LeLieu'
import Evenements from './pages/Evenements'
import EvenementDetail from './pages/EvenementDetail'
import EventInscription from './pages/EventInscription'
import Blog from './pages/Blog'
import Intervenants from './pages/Intervenants'
import Contact from './pages/Contact'
import Faq from './pages/Faq'
import BonsCadeaux from './pages/BonsCadeaux'
import BlogArticle from './pages/BlogArticle'
import Reservation from './pages/Reservation'
import Placeholder from './pages/Placeholder'
import { MentionsLegales, CGV, Confidentialite, Cookies } from './pages/Legal'
import { ReservationProvider } from './components/Reservation'
import { ConsentProvider } from './components/consent/ConsentContext'
import CookieBanner from './components/consent/CookieBanner'
import Analytics from './components/consent/Analytics'
import { AuthProvider } from './admin/AuthProvider'
import RequireAdmin from './admin/RequireAdmin'
import AdminLayout from './admin/AdminLayout'
import Login from './admin/pages/Login'
import Dashboard from './admin/pages/Dashboard'
import Reservations from './admin/pages/Reservations'
import Events from './admin/pages/Events'
import Articles from './admin/pages/Articles'
import IntervenantsAdmin from './admin/pages/Intervenants'
import FaqAdmin from './admin/pages/Faq'
import TarifsAdmin from './admin/pages/Tarifs'
import DevisAdmin from './admin/pages/Devis'
import GiftVouchersAdmin from './admin/pages/GiftVouchers'
import Messages from './admin/pages/Messages'
import BedBlocks from './admin/pages/BedBlocks'
import Newsletter from './admin/pages/Newsletter'
import Settings from './admin/pages/Settings'
import SiteContent from './admin/pages/SiteContent'
import Factures from './admin/pages/Factures'

function PublicSite() {
  return (
    <ConsentProvider>
    <ReservationProvider>
      <div className="min-h-screen bg-white">
        <ScrollToTop />
        <Header />
        <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/le-lieu" element={<LeLieu />} />
        <Route path="/evenements" element={<Evenements />} />
        <Route path="/evenements/:slug" element={<EvenementDetail />} />
        <Route path="/evenements/:slug/inscription" element={<EventInscription />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/blog/:slug" element={<BlogArticle />} />
        <Route path="/intervenants" element={<Intervenants />} />
        <Route path="/reserver" element={<Reservation />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/faq" element={<Faq />} />
        <Route path="/bons-cadeaux" element={<BonsCadeaux />} />
        <Route path="/mentions-legales" element={<MentionsLegales />} />
        <Route path="/cgv" element={<CGV />} />
        <Route path="/confidentialite" element={<Confidentialite />} />
        <Route path="/cookies" element={<Cookies />} />
        <Route path="*" element={<Placeholder title="Page introuvable" />} />
      </Routes>
        <Footer />
        <CookieBanner />
        <Analytics />
      </div>
    </ReservationProvider>
    </ConsentProvider>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/admin/login" element={<Login />} />
        <Route
          path="/admin"
          element={
            <RequireAdmin>
              <AdminLayout />
            </RequireAdmin>
          }
        >
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="reservations" element={<Reservations scope="sejour" />} />
          <Route
            path="reservations-evenement"
            element={<Reservations scope="evenement" />}
          />
          <Route path="events" element={<Events />} />
          <Route path="articles" element={<Articles />} />
          <Route path="intervenants" element={<IntervenantsAdmin />} />
          <Route path="faq" element={<FaqAdmin />} />
          <Route path="tarifs" element={<TarifsAdmin />} />
          <Route path="devis" element={<DevisAdmin />} />
          <Route path="bons-cadeaux" element={<GiftVouchersAdmin />} />
          <Route path="messages" element={<Messages />} />
          <Route path="blocage-lits" element={<BedBlocks />} />
          <Route path="newsletter" element={<Newsletter />} />
          <Route path="factures" element={<Factures />} />
          <Route path="settings" element={<Settings />} />
          <Route path="contenu" element={<SiteContent />} />
        </Route>
        <Route path="/*" element={<PublicSite />} />
      </Routes>
    </AuthProvider>
  )
}
