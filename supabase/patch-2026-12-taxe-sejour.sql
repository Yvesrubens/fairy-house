-- Taxe de séjour : tarif par adulte et par nuit (hors TVA), réglable dans
-- Admin → Tarifs. 0 = non appliquée (valeur par défaut tant que le tarif
-- communal n'est pas saisi).
alter table tarifs add column if not exists taxe_sejour_nuit numeric(10,2) not null default 0;
alter table tarifs drop constraint if exists tarifs_taxe_sejour_nuit_check;
alter table tarifs add constraint tarifs_taxe_sejour_nuit_check check (taxe_sejour_nuit >= 0);

-- Réservations : nombre de personnes de moins de 18 ans (exonérées).
alter table reservations add column if not exists minors integer;

notify pgrst, 'reload schema';
