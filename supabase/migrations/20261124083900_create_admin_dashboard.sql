create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create policy "Admins can view all profiles"
  on public.profiles for select to authenticated
  using (public.is_admin());

create policy "Admins can view tourism categories"
  on public.tourism_categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admins can manage tourism courses"
  on public.tourism_courses for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admins can manage tourism modules"
  on public.tourism_course_modules for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admins can manage tourism lessons"
  on public.tourism_lessons for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admins can view tourism progress"
  on public.tourism_lesson_progress for select to authenticated
  using (public.is_admin());

create policy "Admins can view tourism enrollments"
  on public.tourism_enrollments for select to authenticated
  using (public.is_admin());

create policy "Admins can manage language courses"
  on public.language_courses for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admins can manage language lessons"
  on public.language_lessons for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admins can view language progress"
  on public.language_lesson_progress for select to authenticated
  using (public.is_admin());

create policy "Admins can view language enrollments"
  on public.language_enrollments for select to authenticated
  using (public.is_admin());

create policy "Admins can view language quiz attempts"
  on public.language_quiz_attempts for select to authenticated
  using (public.is_admin());

create policy "Admins can manage destination categories"
  on public.destination_categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admins can manage destinations"
  on public.destinations for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admins can manage scenarios"
  on public.tourism_scenarios for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admins can view simulation attempts"
  on public.tourism_simulation_attempts for select to authenticated
  using (public.is_admin());

create policy "Admins can manage assessments"
  on public.assessments for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admins can manage assessment questions"
  on public.assessment_questions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admins can manage assessment answer keys"
  on public.assessment_answer_keys for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admins can view assessment attempts"
  on public.assessment_attempts for select to authenticated
  using (public.is_admin());

create policy "Admins can view assessment answers"
  on public.assessment_attempt_answers for select to authenticated
  using (public.is_admin());

grant insert, update, delete on table
  public.tourism_categories,
  public.tourism_courses,
  public.tourism_course_modules,
  public.tourism_lessons,
  public.language_courses,
  public.language_lessons,
  public.destination_categories,
  public.destinations,
  public.tourism_scenarios,
  public.assessments,
  public.assessment_questions,
  public.assessment_answer_keys
to authenticated;

grant select on table
  public.tourism_categories,
  public.tourism_courses,
  public.tourism_course_modules,
  public.tourism_lessons,
  public.tourism_lesson_progress,
  public.tourism_enrollments,
  public.language_courses,
  public.language_lessons,
  public.language_lesson_progress,
  public.language_enrollments,
  public.language_quiz_attempts,
  public.destination_categories,
  public.destinations,
  public.tourism_scenarios,
  public.tourism_simulation_attempts,
  public.assessments,
  public.assessment_questions,
  public.assessment_answer_keys,
  public.assessment_attempts,
  public.assessment_attempt_answers
to authenticated;

create function public.admin_dashboard_overview()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end;

  select jsonb_build_object(
    'learners',
      (select count(*) from public.profiles where role = 'learner'),
    'tourism_courses',
      (select count(*) from public.tourism_courses),
    'language_courses',
      (select count(*) from public.language_courses),
    'tourism_lessons',
      (select count(*) from public.tourism_lessons),
    'language_lessons',
      (select count(*) from public.language_lessons),
    'destinations',
      (select count(*) from public.destinations),
    'assessments',
      (select count(*) from public.assessments),
    'scenarios',
      (select count(*) from public.tourism_scenarios)
  ) into v_result;
  return v_result;
end;
$$;

revoke all on function public.admin_dashboard_overview() from public, anon;
grant execute on function public.admin_dashboard_overview() to authenticated;

create function public.admin_list_learners()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end;

  return (
    select coalesce(jsonb_agg(
      jsonb_build_object(
        'id', p.id,
        'full_name', p.full_name,
        'email', p.email,
        'role', p.role,
        'created_at', p.created_at
      )
      order by p.created_at desc
    ), '[]'::jsonb)
    from public.profiles p
  );
end;
$$;

revoke all on function public.admin_list_learners() from public, anon;
grant execute on function public.admin_list_learners() to authenticated;

create function public.admin_recent_activity(p_limit integer default 25)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end;
  p_limit := least(greatest(p_limit, 1), 100);

  return (
    with activity as (
      select p.full_name as learner_name,
             'Tourism lesson completed' as activity,
             tp.completed_at as occurred_at
      from public.tourism_lesson_progress tp
      join public.profiles p on p.id = tp.user_id
      where tp.completed
      union all
      select p.full_name,
             'Language lesson completed',
             lp.completed_at
      from public.language_lesson_progress lp
      join public.profiles p on p.id = lp.user_id
      where lp.completed
      union all
      select p.full_name,
             'Assessment submitted',
             aa.submitted_at
      from public.assessment_attempts aa
      join public.profiles p on p.id = aa.user_id
      where aa.status = 'submitted'
      union all
      select p.full_name,
             'Simulation completed',
             sa.completed_at
      from public.tourism_simulation_attempts sa
      join public.profiles p on p.id = sa.user_id
    )
    select coalesce(jsonb_agg(
      jsonb_build_object(
        'learner_name', learner_name,
        'activity', activity,
        'occurred_at', occurred_at
      )
      order by occurred_at desc
    ), '[]'::jsonb)
    from (
      select * from activity
      where occurred_at is not null
      order by occurred_at desc
      limit p_limit
    ) recent
  );
end;
$$;

revoke all on function public.admin_recent_activity(integer) from public, anon;
grant execute on function public.admin_recent_activity(integer) to authenticated;
