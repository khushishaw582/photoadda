-- =============================================================================
-- PhotoAdda — Supabase Database & Storage Schema (Live Snapshot)
-- Captured: 2026-12-21 from live Supabase project catalog
-- Safe to commit to GitHub: contains structure & RLS policies only (no keys,
-- passwords, or user data).
--
-- Do NOT run blindly on top of an existing populated DB without reviewing
-- IF NOT EXISTS / DROP POLICY statements first.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. TABLES (public schema)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.profiles (
  id          uuid        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name        text,
  created_at  timestamptz DEFAULT now(),
  avatar_path text
);

CREATE TABLE IF NOT EXISTS public.groups (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text        NOT NULL,
  invite_code text        NOT NULL UNIQUE DEFAULT substr(md5((random())::text), 1, 8),
  created_by  uuid        REFERENCES public.profiles(id),
  created_at  timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.group_members (
  group_id uuid NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  user_id  uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role     text DEFAULT 'member'::text,
  PRIMARY KEY (group_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.photos (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id    uuid        REFERENCES public.groups(id) ON DELETE CASCADE,
  uploader_id uuid        REFERENCES public.profiles(id),
  file_path   text        NOT NULL,
  taken_at    timestamptz,
  created_at  timestamptz DEFAULT now(),
  deleted_at  timestamptz
);

CREATE TABLE IF NOT EXISTS public.favorites (
  user_id    uuid        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  photo_id   uuid        NOT NULL REFERENCES public.photos(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  PRIMARY KEY (user_id, photo_id)
);

-- -----------------------------------------------------------------------------
-- 2. ROW LEVEL SECURITY (enabled on all public tables)
-- -----------------------------------------------------------------------------

ALTER TABLE public.profiles      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.photos        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites     ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 3. FUNCTIONS & RPCs (SECURITY DEFINER with fixed search_path)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
begin
  insert into profiles (id, name) values (new.id, new.raw_user_meta_data->>'name');
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.is_member(gid uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  select exists (select 1 from group_members where group_id = gid and user_id = auth.uid());
$function$;

CREATE OR REPLACE FUNCTION public.create_group(gname text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare gid uuid;
begin
  insert into groups (name, created_by) values (gname, auth.uid()) returning id into gid;
  insert into group_members (group_id, user_id, role) values (gid, auth.uid(), 'admin');
  return gid;
end $function$;

CREATE OR REPLACE FUNCTION public.join_group(code text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare gid uuid;
begin
  select id into gid from groups where invite_code = code;
  if gid is null then raise exception 'Invalid code'; end if;
  insert into group_members (group_id, user_id) values (gid, auth.uid()) on conflict do nothing;
  return gid;
end $function$;

-- Added 2026-12-27: admin-only event deletion (cascades group_members, photos, favorites)
CREATE OR REPLACE FUNCTION public.delete_group(gid uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
begin
  if not exists (
    select 1 from group_members
    where group_id = gid
      and user_id = auth.uid()
      and lower(role) = 'admin'
  ) then
    raise exception 'Only an event admin can delete this event';
  end if;

  delete from groups where id = gid;
end $function$;

REVOKE ALL ON FUNCTION public.delete_group(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.delete_group(uuid) TO authenticated;

-- -----------------------------------------------------------------------------
-- 4. TRIGGERS
-- -----------------------------------------------------------------------------

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 5. STORAGE BUCKETS (both private — never public)
-- -----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars', 'avatars', false, NULL, NULL),
  ('photos',  'photos',  false, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 6. RLS POLICIES — public schema
-- -----------------------------------------------------------------------------

-- profiles
CREATE POLICY "profiles read"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Note: duplicate permissive policy present in live DB (redundant with above)
CREATE POLICY "profiles update own"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid());

-- groups
CREATE POLICY "groups read"
  ON public.groups FOR SELECT
  TO authenticated
  USING (is_member(id));

-- group_members
CREATE POLICY "members read"
  ON public.group_members FOR SELECT
  TO authenticated
  USING (is_member(group_id));

-- photos
CREATE POLICY "photos read"
  ON public.photos FOR SELECT
  TO authenticated
  USING (is_member(group_id));

CREATE POLICY "photos insert"
  ON public.photos FOR INSERT
  TO authenticated
  WITH CHECK (is_member(group_id) AND (uploader_id = auth.uid()));

CREATE POLICY "photos update own"
  ON public.photos FOR UPDATE
  TO authenticated
  USING (uploader_id = auth.uid())
  WITH CHECK (uploader_id = auth.uid());

CREATE POLICY "photos delete own"
  ON public.photos FOR DELETE
  TO authenticated
  USING (uploader_id = auth.uid());

-- favorites (added 2026-12-24)
CREATE POLICY "favorites read own"
  ON public.favorites FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "favorites insert own"
  ON public.favorites FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "favorites delete own"
  ON public.favorites FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- -----------------------------------------------------------------------------
-- 7. RLS POLICIES — storage.objects
-- -----------------------------------------------------------------------------

-- avatars bucket
CREATE POLICY "Authenticated users can read avatars"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'avatars'::text);

CREATE POLICY "Users can upload own avatar"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    (bucket_id = 'avatars'::text)
    AND ((storage.foldername(name))[1] = (auth.uid())::text)
  );

CREATE POLICY "Users can update own avatar"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    (bucket_id = 'avatars'::text)
    AND ((storage.foldername(name))[1] = (auth.uid())::text)
  )
  WITH CHECK (
    (bucket_id = 'avatars'::text)
    AND ((storage.foldername(name))[1] = (auth.uid())::text)
  );

CREATE POLICY "Users can delete own avatar"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    (bucket_id = 'avatars'::text)
    AND ((storage.foldername(name))[1] = (auth.uid())::text)
  );

-- photos bucket
CREATE POLICY "photos read"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    (bucket_id = 'photos'::text)
    AND is_member(((storage.foldername(name))[1])::uuid)
  );

CREATE POLICY "photos upload"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    (bucket_id = 'photos'::text)
    AND is_member(((storage.foldername(name))[1])::uuid)
  );

CREATE POLICY "photos delete own"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    (bucket_id = 'photos'::text)
    AND (owner_id = (auth.uid())::text)
  );

-- -----------------------------------------------------------------------------
-- 8. AUDIT NOTES (observed gaps — NOT applied automatically)
-- -----------------------------------------------------------------------------
-- 1. (Resolved in UI) js/pages/group.js restricts photo "Remove" to the
--    uploader (uploader_id = auth.uid()), matching "photos update own" RLS.
-- 2. Duplicate UPDATE policy on public.profiles ("profiles update own" is
--    redundant with "Users can update own profile").
-- 3. avatars bucket has no file_size_limit or allowed_mime_types yet
--    (unlike photos: 10 MB, image/jpeg|png|webp).
-- 4. profiles read USING (true) & avatars read USING (bucket_id = 'avatars')
--    allow any authenticated user to read another user's name/avatar if they
--    know the ID/path. Can be tightened later to self + fellow group members.
-- 5. photos.group_id is nullable, but INSERT/SELECT policies require
--    is_member(group_id), so My Photos (Personal) uploads remain blocked until
--    explicit personal-photo policies are added.
-- 6. groups.created_by and photos.uploader_id have no ON DELETE rule, which
--    will affect future account deletion.
-- 7. groups.invite_code uses substr(md5(random()::text), 1, 8) (non-CSPRNG,
--    no expiry/rotation).
-- 8. delete_group(gid) RPC is live for admin-only event deletion (cascades DB
--    rows; storage.objects cleanup removes admin-owned files only unless an
--    admin delete policy/Edge Function is added). No UPDATE/DELETE policies
--    exist yet for renaming/leaving events or removing members.
