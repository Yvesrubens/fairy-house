-- Fairy House — patch 2026-12 : brouillons de devis / factures + montant de
-- réservation piloté par le dernier document finalisé. Idempotent.
--
-- Un brouillon n'a PAS de numéro : le numéro (DEV-… / FAC-…) n'est attribué
-- qu'à la finalisation (téléchargement ou envoi), pour garder une numérotation
-- continue, sans trou, côté comptabilité.

-- ------------------------------------------------------------------ Devis
alter table devis alter column reference drop not null;
alter table devis add column if not exists status text not null default 'final';
alter table devis drop constraint if exists devis_status_check;
alter table devis add constraint devis_status_check check (status in ('draft', 'final'));
alter table devis add column if not exists client_address text;
alter table devis add column if not exists note text;
alter table devis add column if not exists finalized_at timestamptz;   -- date de finalisation
alter table devis add column if not exists downloaded_at timestamptz;  -- téléchargé sans envoi
alter table devis add column if not exists updated_at timestamptz not null default now();
-- Les devis existants ont tous été envoyés : finalisés à leur date d'envoi.
update devis set finalized_at = coalesce(sent_at, created_at)
 where status = 'final' and finalized_at is null;

-- --------------------------------------------------------------- Factures
alter table factures alter column reference drop not null;
alter table factures add column if not exists status text not null default 'final';
alter table factures drop constraint if exists factures_status_check;
alter table factures add constraint factures_status_check check (status in ('draft', 'final'));
alter table factures add column if not exists due_days int;
alter table factures add column if not exists note text;
alter table factures add column if not exists draft_payment jsonb;     -- « déjà réglée » mémorisé dans un brouillon
alter table factures add column if not exists sent_at timestamptz;
alter table factures add column if not exists updated_at timestamptz not null default now();

-- ----------------------------------------------------------- Réservations
-- Montant fixé par un devis / une facture : le recalcul automatique du prix
-- (paiement en ligne, devis virement) ne doit plus le remplacer.
alter table reservations add column if not exists price_override boolean not null default false;

notify pgrst, 'reload schema';
