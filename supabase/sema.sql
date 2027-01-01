begin;
-- SAHA — Supabase veritabanı şeması, tetikleyiciler, RLS politikaları ve liderlik RPC'si.
-- Supabase SQL Editor'de tekrar çalıştırılabilir (idempotent) olacak şekilde yazılmıştır.

-- 1. Profiller tablosu (auth.users ile 1-1)
create table if not exists public.profiller (
  id uuid primary key references auth.users (id) on delete cascade,
  kullanici_adi text unique not null
    constraint profiller_kullanici_adi_kontrol
    check (kullanici_adi ~ '^[A-Za-z0-9_çÇğĞıİöÖşŞüÜ]{3,20}$'),
  olusturma timestamptz not null default now()
);

-- Türkçe/ASCII ve büyük/küçük harf farkıyla aynı görünen adları ("Çağıl" / "cagil") tek hesapla sınırlar.
create unique index if not exists profiller_kullanici_adi_sade_idx
  on public.profiller (lower(translate(kullanici_adi, 'çÇğĞıIİöÖşŞüÜ', 'ccggiiioossuu')));

-- Yeni auth.users kaydında profili otomatik oluşturan tetikleyici
create or replace function public.yeni_kullanici_profili()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ad text;
begin
  v_ad := btrim(coalesce(new.raw_user_meta_data ->> 'kullanici_adi', ''));

  if v_ad !~ '^[A-Za-z0-9_çÇğĞıİöÖşŞüÜ]{3,20}$' then
    raise exception 'Geçersiz kullanıcı adı' using errcode = 'P0001';
  end if;

  -- @saha.app yalnız e-posta doğrulamasından önce açılmış hesapların iç adresidir.
  if new.email is null or lower(new.email) like '%@saha.app' then
    raise exception 'Geçersiz kayıt' using errcode = 'P0001';
  end if;

  insert into public.profiller (id, kullanici_adi) values (new.id, v_ad);
  return new;
exception
  when unique_violation then
    raise exception 'Bu kullanıcı adı alınmış' using errcode = 'P0001';
end;
$$;

drop trigger if exists trg_auth_users_profil on auth.users;
create trigger trg_auth_users_profil
  after insert on auth.users
  for each row
  execute function public.yeni_kullanici_profili();

-- 2. Kariyerler tablosu
create table if not exists public.kariyerler (
  id uuid primary key default gen_random_uuid(),
  kullanici_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  oyuncu_adi text not null
    constraint kariyerler_oyuncu_adi_kontrol
    check (char_length(btrim(oyuncu_adi)) between 1 and 24),
  son_id text not null
    constraint kariyerler_son_id_kontrol
    check (char_length(btrim(son_id)) > 0),
  son_baslik text not null
    constraint kariyerler_son_baslik_kontrol
    check (char_length(btrim(son_baslik)) > 0),
  yas numeric not null
    constraint kariyerler_yas_kontrol
    check (yas >= 0),
  kart_sayisi integer not null
    constraint kariyerler_kart_sayisi_kontrol
    check (kart_sayisi >= 0),
  koken text not null default '',
  baslangic text not null default '',
  barlar jsonb not null default '{}'::jsonb,
  basarimlar text[] not null default '{}',
  gunluk boolean not null default false,
  favori boolean not null default false,
  "not" text not null default ''
    constraint kariyerler_not_kontrol
    check (char_length("not") <= 280),
  olusturma timestamptz not null default now(),
  guncelleme timestamptz not null default now()
);

create index if not exists idx_kariyerler_kullanici_id
  on public.kariyerler (kullanici_id);

create index if not exists idx_kariyerler_liderlik
  on public.kariyerler (kart_sayisi desc, yas desc, olusturma desc);

-- Güncelleme zamanını yenileyen tetikleyici
create or replace function public.kariyer_guncelleme_zamani()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.guncelleme := now();
  return new;
end;
$$;

drop trigger if exists trg_kariyerler_guncelleme on public.kariyerler;
create trigger trg_kariyerler_guncelleme
  before update on public.kariyerler
  for each row
  execute function public.kariyer_guncelleme_zamani();

-- 3. Row Level Security (RLS)
alter table public.profiller enable row level security;
alter table public.kariyerler enable row level security;

drop policy if exists "kariyerler_select_kendi" on public.kariyerler;
create policy "kariyerler_select_kendi"
  on public.kariyerler
  for select
  to authenticated
  using (kullanici_id = (select auth.uid()));

drop policy if exists "kariyerler_insert_kendi" on public.kariyerler;
drop policy if exists "kariyerler_update_kendi" on public.kariyerler;
create policy "kariyerler_update_kendi"
  on public.kariyerler
  for update
  to authenticated
  using (kullanici_id = (select auth.uid()))
  with check (kullanici_id = (select auth.uid()));

drop policy if exists "kariyerler_delete_kendi" on public.kariyerler;
create policy "kariyerler_delete_kendi"
  on public.kariyerler
  for delete
  to authenticated
  using (kullanici_id = (select auth.uid()));

-- 4. Liderlik RPC fonksiyonu (en uzun 10 kariyer)
alter table public.kariyerler add column if not exists dogrulandi boolean not null default false;
create schema if not exists saha_private;
revoke all on schema saha_private from public, anon;
grant usage on schema saha_private to authenticated;
create or replace function saha_private.liderlik()
returns table (
  kullanici_adi text,
  oyuncu_adi text,
  yas numeric,
  kart_sayisi integer,
  son_baslik text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.kullanici_adi,
    k.oyuncu_adi,
    k.yas,
    k.kart_sayisi,
    k.son_baslik
  from public.kariyerler k
  join public.profiller p on p.id = k.kullanici_id
  where k.dogrulandi and auth.uid() is not null
  order by k.kart_sayisi desc, k.yas desc, k.olusturma desc
  limit 10;
$$;

revoke all on function saha_private.liderlik() from public, anon;
grant execute on function saha_private.liderlik() to authenticated;

create or replace function public.liderlik()
returns table (
  kullanici_adi text,
  oyuncu_adi text,
  yas numeric,
  kart_sayisi integer,
  son_baslik text
)
language sql
stable
security invoker
set search_path = ''
as $$
  select * from saha_private.liderlik();
$$;

revoke all on function public.liderlik() from public, anon;
grant execute on function public.liderlik() to authenticated;
grant usage on schema public to authenticated, service_role;
revoke all on public.kariyerler, public.profiller from public, anon, authenticated;
revoke insert (oyuncu_adi, son_id, son_baslik, yas, kart_sayisi, koken, baslangic, barlar, basarimlar, gunluk, "not")
  on public.kariyerler from authenticated;
grant select on public.profiller to authenticated;
grant select, delete on public.kariyerler to authenticated;
grant update (oyuncu_adi, "not", favori) on public.kariyerler to authenticated;
grant insert, select on public.kariyerler to service_role;

-- 1-2. Değer ve boyut sınırları
-- CHECK kısıtı alt sorgu içeremez; jsonb ve dizi denetimi bu yüzden fonksiyonda.
-- ---------------------------------------------------------------------------
create or replace function public.barlar_gecerli(b jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(b) = 'object'
     and not exists (
       select 1
       from jsonb_each(b) as e
       where e.key not in ('yetenek', 'fitness', 'itibar', 'para')
          or jsonb_typeof(e.value) <> 'number'
          or (e.value #>> '{}')::numeric not between 0 and 100
     );
$$;

create or replace function public.basarimlar_gecerli(b text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(cardinality(b), 0) <= 30
     and not exists (select 1 from unnest(b) as x where char_length(x) not between 1 and 40);
$$;

-- Oyun 8 yaşında başlar, kart başına 1/3 yıl, 38'de emeklilik: en fazla ~90 kart.
alter table public.kariyerler drop constraint if exists kariyerler_yas_kontrol;
alter table public.kariyerler add constraint kariyerler_yas_kontrol check (yas between 8 and 40);

alter table public.kariyerler drop constraint if exists kariyerler_kart_sayisi_kontrol;
alter table public.kariyerler add constraint kariyerler_kart_sayisi_kontrol check (kart_sayisi between 1 and 100);

alter table public.kariyerler drop constraint if exists kariyerler_koken_kontrol;
alter table public.kariyerler add constraint kariyerler_koken_kontrol check (koken in ('tr', 'br', 'de'));

alter table public.kariyerler drop constraint if exists kariyerler_metin_boyu_kontrol;
alter table public.kariyerler add constraint kariyerler_metin_boyu_kontrol check (
  char_length(son_id) <= 60 and char_length(son_baslik) <= 80 and char_length(baslangic) <= 40
);

alter table public.kariyerler drop constraint if exists kariyerler_barlar_kontrol;
alter table public.kariyerler add constraint kariyerler_barlar_kontrol check (public.barlar_gecerli(barlar));

alter table public.kariyerler drop constraint if exists kariyerler_basarimlar_kontrol;
alter table public.kariyerler add constraint kariyerler_basarimlar_kontrol check (public.basarimlar_gecerli(basarimlar));

-- ---------------------------------------------------------------------------
-- 4. Kota: 10 dakikada en fazla 10, toplamda en fazla 1000 kariyer.
-- Bir kariyer dakikalar sürer; daha sıkı kayıt bir betiğin işidir.
-- Ayrıca sahiplik ve zaman damgası burada zorla konur (GRANT'ın arkasında ikinci kat).
-- ---------------------------------------------------------------------------
create or replace function public.kariyer_ekleme_kontrol()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if current_setting('role') <> 'service_role' or new.dogrulandi is not true then
    raise exception 'Doğrulanmış kayıt gerekli' using errcode = '42501';
  end if;
  new.favori := false;
  new.olusturma := now();
  new.guncelleme := now();

  if new.kullanici_id is null then
    raise exception 'Oturum gerekli' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(new.kullanici_id::text, 0));
  if (select count(*) from public.kariyerler
      where kullanici_id = new.kullanici_id
        and olusturma > now() - interval '10 minutes') >= 10 then
    raise exception 'Çok sık kayıt, biraz bekleyin' using errcode = 'P0001';
  end if;

  if (select count(*) from public.kariyerler where kullanici_id = new.kullanici_id) >= 1000 then
    raise exception 'Kariyer kotası doldu' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_kariyer_ekleme_kontrol on public.kariyerler;
create trigger trg_kariyer_ekleme_kontrol
  before insert on public.kariyerler
  for each row execute function public.kariyer_ekleme_kontrol();

-- ---------------------------------------------------------------------------
drop policy if exists "profiller_update_kendi" on public.profiller;
revoke insert, update, delete on public.profiller from authenticated;

drop policy if exists "profiller_select_authenticated" on public.profiller;
drop policy if exists "profiller_select_kendi" on public.profiller;
create policy "profiller_select_kendi"
  on public.profiller
  for select
  to authenticated
  using (id = (select auth.uid()));

revoke execute on function public.kariyer_ekleme_kontrol() from public, anon, authenticated;
revoke execute on function public.yeni_kullanici_profili() from public, anon, authenticated;
revoke execute on function public.kariyer_guncelleme_zamani() from public, anon, authenticated;
revoke execute on function public.barlar_gecerli(jsonb) from public, anon;
revoke execute on function public.basarimlar_gecerli(text[]) from public, anon;
grant execute on function public.barlar_gecerli(jsonb) to authenticated, service_role;
grant execute on function public.basarimlar_gecerli(text[]) to authenticated, service_role;

commit;
