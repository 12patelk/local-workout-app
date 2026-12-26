grant update (session_data) on public.workout_logs to authenticated;
create policy workout_owner_edit_sets on public.workout_logs
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
