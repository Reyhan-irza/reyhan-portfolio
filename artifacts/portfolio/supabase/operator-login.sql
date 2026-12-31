-- Operator login through Supabase Auth, and who may do what with comments,
-- replies and visits. Run it after portfolio-schema.sql. Running it again is
-- safe, and no existing row is changed.
--
-- Anyone can sign up for an account, so being signed in is not enough: only the
-- accounts listed in public.operators manage the site. To add one, create it
-- under Authentication > Users in the dashboard, then run:
--
--   insert into public.operators (user_id, name)
--   select id, 'Reyhan' from auth.users where email = 'you@example.com';

begin;

create table if not exists public.operators (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name varchar(50) not null check (btrim(name) <> '') -- signs the replies
);

-- Start from nothing, so that no older policy or grant stays open unnoticed.
do $$
declare
  old record;
begin
  for old in
    select policyname, tablename from pg_policies
    where schemaname = 'public' and tablename in ('operators', 'comments', 'replies', 'visitors')
  loop
    execute format('drop policy %I on public.%I', old.policyname, old.tablename);
  end loop;
end
$$;

revoke all on public.operators, public.comments, public.replies, public.visitors from anon, authenticated;
alter table public.operators enable row level security;
alter table public.comments enable row level security;
alter table public.replies enable row level security;
alter table public.visitors enable row level security;

-- An account sees only its own line here, and nobody can add one through the API.
grant select on public.operators to authenticated;
create policy operators_read_own on public.operators
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.is_operator() returns boolean
language sql stable set search_path = ''
as $$ select exists (select from public.operators where user_id = (select auth.uid())) $$;

-- Comments: everyone reads and writes them. Visitors fill in two columns only, so
-- they cannot pin or backdate their own. Pinning and deleting is for the operator.
grant select, insert (username, message) on public.comments to anon, authenticated;
grant update (pinned), delete on public.comments to authenticated;
create policy comments_public_read on public.comments
  for select to anon, authenticated using (true);
create policy comments_public_insert on public.comments
  for insert to anon, authenticated with check (not pinned);
create policy comments_operator_pin on public.comments
  for update to authenticated using ((select public.is_operator()));
create policy comments_operator_delete on public.comments
  for delete to authenticated using ((select public.is_operator()));

-- Replies: everyone reads them, the operator writes and deletes them.
grant select on public.replies to anon, authenticated;
grant insert (comment_id, reply_text, admin_name), delete on public.replies to authenticated;
create policy replies_public_read on public.replies
  for select to anon, authenticated using (true);
create policy replies_operator_insert on public.replies
  for insert to authenticated with check ((select public.is_operator()));
create policy replies_operator_delete on public.replies
  for delete to authenticated using ((select public.is_operator()));

-- Visits: the page adds one and shows how many there are. Browser details stay private.
grant select (id, created_at), insert (user_agent) on public.visitors to anon, authenticated;
create policy visitors_public_count on public.visitors
  for select to anon, authenticated using (true);
create policy visitors_public_insert on public.visitors
  for insert to anon, authenticated with check (char_length(user_agent) <= 200);

commit;
