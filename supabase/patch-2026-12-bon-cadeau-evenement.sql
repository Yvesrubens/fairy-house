-- Bons cadeaux « événement » : le bon peut être acheté pour un événement
-- précis (montant = prix de l'inscription, hébergement éventuel compris).
-- event_title est figé à l'achat (imprimé sur le bon, même si l'événement
-- est ensuite renommé ou supprimé).
alter table gift_vouchers add column if not exists event_id uuid references events(id) on delete set null;
alter table gift_vouchers add column if not exists event_title text;

notify pgrst, 'reload schema';
