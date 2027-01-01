-- Güvenlik kuralları sema.sql içine taşındı. Eski betiğin izinleri geri açmasını önle.
do $$ begin raise exception 'Güncel supabase/sema.sql dosyasını çalıştırın'; end $$;
