export type ReservationStatus = 'pending' | 'confirmed' | 'cancelled'

export interface Reservation {
  id: string
  reference: string
  client_name: string
  client_email: string
  client_phone: string | null
  type: string
  arrival_date: string
  departure_date: string | null
  guests: number | null
  minors: number | null // dont moins de 18 ans (exonérés de taxe de séjour)
  amount: number
  status: ReservationStatus
  message: string | null
  event_id: string | null
  mode: 'groupe' | 'individuel' | 'sur-mesure' | null
  rooms: { room: string; guests: number }[] | { wholeHouse: true } | null
  beds: number | null
  options: { linge: boolean; pension: boolean } | null
  activities_requested: boolean
  allergies: string | null
  payment_method: 'virement' | 'cb' | 'paypal' | null
  payment_plan: 'once' | 'split' | null
  total_ht: number | null
  vat_rate: number | null
  total_ttc: number | null
  deposit_amount: number | null
  balance_amount: number | null
  balance_due_date: string | null
  confirmation_sent_at: string | null
  // Inscription à un événement
  social_handle: string | null
  emergency_contact: string | null
  diet: string | null
  accommodation_choice: 'tente' | 'chambre' | 'aucun' | null
  shuttle: boolean | null
  consent_reglement: boolean | null
  consent_image: boolean | null
  quote_lines:
    | { designation: string; qty: number; unitPrice: number; vatRate: number; unitPriceTtc?: number }[]
    | null
  vat_breakdown: { rate: number; ht: number; vat: number; ttc: number }[] | null
  // Contact / adresse de facturation distincts (optionnels)
  billing_name: string | null
  billing_email: string | null
  billing_address: string | null
  // Paiement carte (Stripe)
  payment_status: 'unpaid' | 'paid'
  stripe_session_id: string | null
  stripe_payment_intent: string | null
  created_at: string
}

export interface EventRow {
  id: string
  title: string
  slug: string
  description: string | null
  content: string | null
  event_date: string | null
  event_end_date: string | null
  category: string | null
  location: string | null
  image_url: string | null // vignette (cartes)
  banner_image_url: string | null // bandeau de la page événement (facultatif)
  capacity: number | null
  published: boolean
  // Réservation interne (formulaire du site) ou externe (lien partenaire)
  reservation_type: 'interne' | 'externe'
  external_url: string | null
  partner_name: string | null
  // Config tarifaire de l'inscription (nullable ; défauts côté code)
  event_price_ttc: number | null
  accommodation_tente_ttc: number | null
  accommodation_chambre_ttc: number | null
  shuttle_enabled: boolean | null
  shuttle_price_ttc: number | null
  split_payment_enabled: boolean | null
  reglement_texte: string | null
  droits_image_texte: string | null
  // Pour les mails de confirmation / préparation (événements)
  intervenants: string | null
  email_consignes: string | null
  created_at: string
}

export interface Article {
  id: string
  title: string
  slug: string
  excerpt: string | null
  content: string
  image_url: string | null
  published: boolean
  published_at: string | null
  created_at: string
}

export interface Intervenant {
  id: string
  name: string
  domain: string
  bio: string | null
  price: string | null
  website: string | null
  photo_url: string | null
  published: boolean
  created_at: string
}

export interface NewsletterSubscriber {
  id: string
  email: string
  source: string | null
  created_at: string
}

export interface MessageRow {
  id: string
  first_name: string
  last_name: string
  email: string
  phone: string | null
  subject: string | null
  body: string
  read: boolean
  treated: boolean
  archived: boolean
  created_at: string
}

export interface IntervenantDomain {
  id: string
  name: string
  created_at: string
}

export interface Faq {
  id: string
  question: string
  answer: string
  position: number
  published: boolean
  created_at: string
}

export interface OrgSettings {
  id: string
  contact_email: string | null
  contact_phone: string | null
  address: string | null
  siret: string | null
  tva: string | null
  rib_iban: string | null
  rib_bic: string | null
  rib_titulaire: string | null
  total_beds: number | null
  updated_at: string
}

export interface EventCategory {
  id: string
  name: string
  created_at: string
}

export type DocLine = {
  designation: string
  qty: number
  unitPrice: number
  vatRate?: number
  unitPriceTtc?: number
}

export interface FactureRow {
  id: string
  // null tant que la facture est un brouillon (numéro attribué à la finalisation)
  reference: string | null
  status: 'draft' | 'final'
  reservation_id: string | null
  client_name: string | null
  client_email: string | null
  client_address: string | null
  lines: DocLine[]
  total_ht: number
  vat_rate: number
  total_ttc: number
  issued_at: string | null
  due_days: number | null
  note: string | null
  draft_payment: { method: PaymentMethod; paid_at: string } | null
  sent_at: string | null
  created_at: string
  // event_id de la réservation liée (rempli par listFactures) : permet de
  // dispatcher les factures d'événements et celles de séjours.
  reservation_event_id?: string | null
  // Somme des paiements enregistrés (rempli par listFactures).
  paid_amount?: number
}

export interface GiftVoucher {
  id: string
  code: string
  amount: number
  balance: number
  buyer_name: string
  buyer_email: string
  recipient_name: string | null
  message: string | null
  event_id: string | null
  event_title: string | null // bon « événement » (figé à l'achat)
  status: 'pending' | 'active' | 'cancelled'
  paid_at: string | null
  expires_at: string | null
  sent_at: string | null
  created_at: string
}

export interface GiftVoucherUse {
  id: string
  voucher_id: string
  amount: number
  used_at: string
  reservation_ref: string | null
  note: string | null
  created_at: string
}

export interface TarifsRow {
  id: number
  lit_nuit_ttc: number
  linge_ttc: number
  pension_nuit_ttc: number
  maison_nuit_ttc: number
  taxe_sejour_nuit: number
  updated_at: string
}

export interface DevisRow {
  id: string
  // null tant que le devis est un brouillon (numéro attribué à la finalisation)
  reference: string | null
  status: 'draft' | 'final'
  reservation_id: string | null
  client_name: string | null
  client_email: string | null
  lines: DocLine[]
  total_ht: number
  total_ttc: number
  validity_days: number
  note: string | null
  sent_at: string | null
  downloaded_at: string | null
  finalized_at: string | null
  updated_at: string
  created_at: string
}

export type PaymentMethod = 'especes' | 'virement' | 'cb' | 'cheque' | 'autre'

export interface FacturePayment {
  id: string
  facture_id: string
  amount: number
  method: PaymentMethod
  paid_at: string
  note: string | null
  created_at: string
}

export interface BedBlock {
  id: string
  start_date: string
  end_date: string
  beds: number
  label: string | null
  created_at: string
}

export interface SiteContentRow {
  key: string
  value: string | null
  updated_at: string
}
