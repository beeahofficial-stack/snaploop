create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  full_name text,
  bio text,
  avatar_url text,
  banner_url text,
  style_prefs jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "profiles readable" on public.profiles for select to authenticated using (true);
create policy "own profile insert" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "own profile update" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  caption text,
  image_url text,
  created_at timestamptz not null default now()
);
grant select, insert, delete on public.posts to authenticated;
grant all on public.posts to service_role;
alter table public.posts enable row level security;
create policy "posts readable" on public.posts for select to authenticated using (true);
create policy "own posts insert" on public.posts for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own posts delete" on public.posts for delete to authenticated using ((select auth.uid()) = user_id);
create index posts_user_created_idx on public.posts(user_id, created_at desc);
create index posts_created_idx on public.posts(created_at desc);

create table public.likes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(user_id, post_id)
);
grant select, insert, delete on public.likes to authenticated;
grant all on public.likes to service_role;
alter table public.likes enable row level security;
create policy "likes readable" on public.likes for select to authenticated using (true);
create policy "own like" on public.likes for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own unlike" on public.likes for delete to authenticated using ((select auth.uid()) = user_id);
create index likes_post_idx on public.likes(post_id);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
grant select, insert, delete on public.comments to authenticated;
grant all on public.comments to service_role;
alter table public.comments enable row level security;
create policy "comments readable" on public.comments for select to authenticated using (true);
create policy "own comment" on public.comments for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own comment delete" on public.comments for delete to authenticated using ((select auth.uid()) = user_id);
create index comments_post_idx on public.comments(post_id, created_at);
create index comments_user_idx on public.comments(user_id);

create table public.follows (
  id uuid primary key default gen_random_uuid(),
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(follower_id, following_id),
  check (follower_id <> following_id)
);
grant select, insert, delete on public.follows to authenticated;
grant all on public.follows to service_role;
alter table public.follows enable row level security;
create policy "follows readable" on public.follows for select to authenticated using (true);
create policy "own follow" on public.follows for insert to authenticated with check ((select auth.uid()) = follower_id);
create policy "own unfollow" on public.follows for delete to authenticated ua((select auth.uid()) = follower_id);
create index follows_following_idx on public.follows(following_id);

create table public.saved_posts (
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
grant select, insert, delete on public.saved_posts to authenticated;
grant all on public.saved_posts to service_role;
alter table public.saved_posts enable row level security;
create policy "own saved select" on public.saved_posts for select to authenticated using ((select auth.uid()) = user_id);
create policy "own saved insert" on public.saved_posts for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own saved delete" on public.saved_posts for delete to authenticated using ((select auth.uid()) = user_id);
create index saved_posts_post_idx on public.saved_posts(post_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('like','comment','follow')),
  post_id uuid references public.posts(id) on delete cascade,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
grant select, update on public.notifications to authenticated;
grant all on public.notifications to service_role;
alter table public.notifications enable row level security;
create policy "own notifications" on public.notifications for select to authenticated using ((select auth.uid()) = recipient_id);
create policy "own notifications update" on public.notifications for update to authenticated using ((select auth.uid()) = recipient_id) with check ((select auth.uid()) = recipient_id);
create index notifications_recipient_idx on public.notifications(recipient_id, created_at desc);
create index notifications_actor_idx on public.notifications(actor_id);
create index notifications_post_idx on public.notifications(post_id);

create table public.game_scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_id text not null,
  score integer not null,
  created_at timestamptz not null default now()
);
grant select, insert on public.game_scores to authenticated;
grant all on public.game_scores to service_role;
alter table public.game_scores enable row level security;
create policy "scores readable" on public.game_scores for select to authenticated using (true);
create policy "own score" on public.game_scores for insert to authenticated with check ((select auth.uid()) = user_id);
create index game_scores_user_idx on public.game_scores(user_id, game_id);
create index game_scores_game_idx on public.game_scores(game_id, score desc);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare base text; uname text; n int := 0;
begin
  base := lower(regexp_replace(coalesce(new.raw_user_meta_data->>'username', split_part(new.email,'@',1), 'user'), '[^a-zA-Z0-9_]', '_', 'g'));
  if length(base) < 3 then base := 'user_' || base; end if;
  uname := left(base, 24);
  while exists(select 1 from public.profiles where username = uname) loop
    n := n + 1; uname := left(base, 20) || n::text;
  end loop;
  insert into public.profiles(id, username, full_name, avatar_url)
  values (new.id, uname, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', uname), new.raw_user_meta_data->>'avatar_url');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.notify_activity() returns trigger
language plpgsql security definer set search_path = public as $$
declare owner uuid;
begin
  if tg_table_name = 'follows' then
    insert into public.notifications(recipient_id, actor_id, type) values (new.following_id, new.follower_id, 'follow');
  else
    select user_id into owner from public.posts where id = new.post_id;
    if owner is not null and owner <> new.user_id then
      insert into public.notifications(recipient_id, actor_id, type, post_id)
      values (owner, new.user_id, case when tg_table_name='likes' then 'like' else 'comment' end, new.post_id);
    end if;
  end if;
  return new;
end $$;
revoke execute on function public.notify_activity() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger likes_notify after insert on public.likes for each row execute function public.notify_activity();
create trigger comments_notify after insert on public.comments for each row execute function public.notify_activity();
create trigger follows_notify after insert on public.follows for each row execute function public.notify_activity();

create policy "media read" on storage.objects for select to authenticated using (bucket_id = 'media');
create policy "media upload own" on storage.objects for insert to authenticated with check (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "media update own" on storage.objects for update to authenticated using (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "media delete own" on storage.objects for delete to authenticated using (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);