-- Enable RLS
alter table profiles enable row level security;
alter table visits enable row level security;
alter table photos enable row level security;

-- Profiles
create policy "Users manage own profiles"
on profiles for all
using (user_id = auth.uid())
with check (user_id = auth.uid());

-- Visits
create policy "Users manage own visits"
on visits for all
using (
  profile_id in (
    select id from profiles where user_id = auth.uid()
  )
)
with check (
  profile_id in (
    select id from profiles where user_id = auth.uid()
  )
);

-- Photos
create policy "Users manage own photos"
on photos for all
using (
  visit_id in (
    select v.id from visits v
    join profiles p on v.profile_id = p.id
    where p.user_id = auth.uid()
  )
);
