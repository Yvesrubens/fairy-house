-- Événements : deuxième image facultative (bandeau de la page événement).
-- image_url reste la vignette des cartes ; sans bandeau, la vignette est utilisée.
alter table events add column if not exists banner_image_url text;

notify pgrst, 'reload schema';
