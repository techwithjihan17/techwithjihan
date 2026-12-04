create or replace function add_editor(p_email text, p_role text) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if not is_owner() then raise exception 'Only an owner can do this'; end if;
  if p_role not in ('owner','editor') then raise exception 'Bad role'; end if;
  insert into admins (user_id, email, role)
    select id, email, p_role from auth.users where lower(email) = lower(p_email)
    on conflict (user_id) do update set role = excluded.role;
  if not found then raise exception 'No account with that email. Ask them to create a staff account first.'; end if;
end $$;
revoke all on function add_editor(text, text) from public, anon;
grant execute on function add_editor(text, text) to authenticated;
