revoke select on table public.language_lessons from authenticated;
grant select (
  id,
  course_id,
  title,
  slug,
  lesson_type,
  duration_minutes,
  position,
  created_at
) on table public.language_lessons to authenticated;

create or replace function public.get_language_lesson_content(p_lesson_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_content jsonb;
  v_public_questions jsonb;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select lesson.content
  into v_content
  from public.language_lessons as lesson
  join public.language_courses as course on course.id = lesson.course_id
  join public.language_enrollments as enrollment on enrollment.course_id = course.id
  where lesson.id = p_lesson_id
    and course.status = 'published'
    and enrollment.user_id = auth.uid();

  if v_content is null then
    raise exception 'Lesson unavailable';
  end if;

  if jsonb_typeof(v_content -> 'questions') = 'array' then
    select coalesce(
      jsonb_agg(question.value - 'answer' order by question.ordinality),
      '[]'::jsonb
    )
    into v_public_questions
    from jsonb_array_elements(v_content -> 'questions')
      with ordinality as question(value, ordinality);

    v_content := (v_content - 'questions')
      || jsonb_build_object('questions', v_public_questions);
  end if;

  return v_content;
end;
$$;

revoke all on function public.get_language_lesson_content(uuid) from public, anon;
grant execute on function public.get_language_lesson_content(uuid) to authenticated;

revoke insert on table public.language_quiz_attempts from authenticated;

create or replace function public.submit_language_quiz(
  p_lesson_id uuid,
  p_answers jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_content jsonb;
  v_question record;
  v_selected jsonb;
  v_options jsonb;
  v_score integer := 0;
  v_max_score integer := 0;
  v_selected_option integer;
  v_correct_option integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'array' then
    raise exception 'Answers must be an array';
  end if;

  select lesson.content
  into v_content
  from public.language_lessons as lesson
  join public.language_courses as course on course.id = lesson.course_id
  join public.language_enrollments as enrollment on enrollment.course_id = course.id
  where lesson.id = p_lesson_id
    and lesson.lesson_type = 'quiz'
    and course.status = 'published'
    and enrollment.user_id = v_user_id;

  if v_content is null
    or jsonb_typeof(v_content -> 'questions') is distinct from 'array' then
    raise exception 'Quiz unavailable';
  end if;
  if jsonb_array_length(v_content -> 'questions') = 0
    or jsonb_array_length(p_answers) <> jsonb_array_length(v_content -> 'questions') then
    raise exception 'Answer every question before submitting';
  end if;

  for v_question in
    select value, ordinality
    from jsonb_array_elements(v_content -> 'questions')
      with ordinality as question(value, ordinality)
  loop
    v_selected := p_answers -> (v_question.ordinality - 1)::integer;
    v_options := v_question.value -> 'options';
    if jsonb_typeof(v_options) is distinct from 'array'
      or jsonb_typeof(v_selected) is distinct from 'number'
      or (v_selected #>> '{}') !~ '^[0-9]+$'
      or jsonb_typeof(v_question.value -> 'answer') is distinct from 'number'
      or (v_question.value ->> 'answer') !~ '^[0-9]+$' then
      raise exception 'Invalid quiz answer';
    end if;

    v_selected_option := (v_selected #>> '{}')::integer;
    v_correct_option := (v_question.value ->> 'answer')::integer;
    if v_selected_option >= jsonb_array_length(v_options)
      or v_correct_option >= jsonb_array_length(v_options) then
      raise exception 'Invalid quiz answer';
    end if;

    v_max_score := v_max_score + 1;
    if v_selected_option = v_correct_option then
      v_score := v_score + 1;
    end if;
  end loop;

  insert into public.language_quiz_attempts
    (user_id, lesson_id, score, max_score, answers)
  values
    (v_user_id, p_lesson_id, v_score, v_max_score, p_answers);

  return jsonb_build_object('score', v_score, 'max_score', v_max_score);
end;
$$;

revoke all on function public.submit_language_quiz(uuid, jsonb) from public, anon;
grant execute on function public.submit_language_quiz(uuid, jsonb) to authenticated;

revoke insert, update on table public.tourism_simulation_attempts from authenticated;
revoke insert (user_id, scenario_id, score, max_score, choices, completed)
  on table public.tourism_simulation_attempts from authenticated;
revoke update (score, max_score, choices, completed)
  on table public.tourism_simulation_attempts from authenticated;

create or replace function public.submit_tourism_simulation(
  p_scenario_id uuid,
  p_choices jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_steps jsonb;
  v_step record;
  v_choice jsonb;
  v_selected jsonb;
  v_step_max integer;
  v_points integer;
  v_score integer := 0;
  v_max_score integer := 0;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;
  if p_choices is null or jsonb_typeof(p_choices) <> 'array' then
    raise exception 'Choices must be an array';
  end if;

  select scenario.steps
  into v_steps
  from public.tourism_scenarios as scenario
  where scenario.id = p_scenario_id
    and scenario.status = 'published';

  if v_steps is null
    or jsonb_typeof(v_steps) is distinct from 'array' then
    raise exception 'Scenario unavailable';
  end if;
  if jsonb_array_length(v_steps) = 0
    or jsonb_array_length(p_choices) <> jsonb_array_length(v_steps) then
    raise exception 'A choice is required for every scenario step';
  end if;

  for v_step in
    select value, ordinality
    from jsonb_array_elements(v_steps)
      with ordinality as step(value, ordinality)
  loop
    if jsonb_typeof(v_step.value -> 'choices') is distinct from 'array'
      or jsonb_array_length(v_step.value -> 'choices') = 0 then
      raise exception 'Scenario step is invalid';
    end if;

    v_selected := p_choices -> (v_step.ordinality - 1)::integer;
    if jsonb_typeof(v_selected) is distinct from 'number'
      or (v_selected #>> '{}') !~ '^[0-9]+$' then
      raise exception 'Invalid scenario choice';
    end if;

    v_points := null;
    v_step_max := null;
    for v_choice in
      select value
      from jsonb_array_elements(v_step.value -> 'choices')
    loop
      if jsonb_typeof(v_choice -> 'points') is distinct from 'number'
        or (v_choice ->> 'points') !~ '^[0-9]+$' then
        raise exception 'Scenario scoring is invalid';
      end if;
      v_step_max := greatest(
        coalesce(v_step_max, 0),
        (v_choice ->> 'points')::integer
      );
    end loop;

    if (v_selected #>> '{}')::integer >= jsonb_array_length(v_step.value -> 'choices') then
      raise exception 'Invalid scenario choice';
    end if;

    v_choice := v_step.value -> 'choices' -> (v_selected #>> '{}')::integer;
    v_points := (v_choice ->> 'points')::integer;
    v_score := v_score + v_points;
    v_max_score := v_max_score + v_step_max;
  end loop;

  insert into public.tourism_simulation_attempts
    (user_id, scenario_id, score, max_score, choices, completed, completed_at)
  values
    (v_user_id, p_scenario_id, v_score, v_max_score, p_choices, true, now())
  on conflict (user_id, scenario_id) do update
  set score = excluded.score,
      max_score = excluded.max_score,
      choices = excluded.choices,
      completed = true,
      completed_at = now();

  return jsonb_build_object('score', v_score, 'max_score', v_max_score);
end;
$$;

revoke all on function public.submit_tourism_simulation(uuid, jsonb) from public, anon;
grant execute on function public.submit_tourism_simulation(uuid, jsonb) to authenticated;
