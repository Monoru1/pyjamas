begin;

-- Keep the existing identity reservation and email-possession requirement.
-- GoTrue confirms the mailbox. Only then can the reserved identity be bound.
create or replace function private.bind_admin_after_email_confirmation()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select 1 from private.authorized_admin_emails a
    where a.reserved_user_id = new.id and a.email = lower(new.email)
  ) then
    perform private.bind_authorized_admins();
  end if;
  return new;
end $$;
revoke all on function private.bind_admin_after_email_confirmation() from public, anon, authenticated;

create or replace trigger bind_admin_after_email_confirmation
after update of email_confirmed_at on auth.users
for each row when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
execute function private.bind_admin_after_email_confirmation();

select * from private.bind_authorized_admins();

commit;
