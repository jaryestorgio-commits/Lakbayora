create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  category text not null
    check (category in ('course', 'language', 'tourism')),
  summary text not null,
  instructions text not null,
  time_limit_seconds integer not null check (time_limit_seconds >= 60),
  status text not null default 'draft'
    check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.assessment_questions (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments (id) on delete cascade,
  prompt text not null,
  question_type text not null
    check (question_type in ('multiple_choice', 'true_false')),
  options jsonb not null
    check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) > 1),
  position integer not null check (position > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (assessment_id, position)
);

create table public.assessment_answer_keys (
  question_id uuid primary key references public.assessment_questions (id) on delete cascade,
  correct_option integer not null check (correct_option >= 0),
  explanation text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  assessment_id uuid not null references public.assessments (id) on delete cascade,
  status text not null default 'in_progress'
    check (status in ('in_progress', 'submitted')),
  score integer check (score is null or score >= 0),
  max_score integer check (max_score is null or max_score > 0),
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, assessment_id, started_at),
  check (
    (status = 'in_progress'
      and score is null
      and max_score is null
      and submitted_at is null)
    or
    (status = 'submitted'
      and score is not null
      and max_score is not null
      and score <= max_score
      and submitted_at is not null)
  )
);

create table public.assessment_attempt_answers (
  attempt_id uuid not null references public.assessment_attempts (id) on delete cascade,
  question_id uuid not null references public.assessment_questions (id) on delete cascade,
  selected_option integer not null check (selected_option >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (attempt_id, question_id)
);

create index assessments_category_status_idx
  on public.assessments (category, status);
create index assessments_slug_idx
  on public.assessments (slug);
create index assessment_questions_assessment_position_idx
  on public.assessment_questions (assessment_id, position);
create index assessment_attempts_user_submitted_idx
  on public.assessment_attempts (user_id, submitted_at desc);
create index assessment_attempts_assessment_status_idx
  on public.assessment_attempts (assessment_id, status);
create index assessment_attempt_answers_attempt_idx
  on public.assessment_attempt_answers (attempt_id);
create index assessment_attempt_answers_question_idx
  on public.assessment_attempt_answers (question_id);

create function public.set_assessment_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_assessments_updated_at
  before update on public.assessments
  for each row execute function public.set_assessment_updated_at();

create trigger set_assessment_questions_updated_at
  before update on public.assessment_questions
  for each row execute function public.set_assessment_updated_at();

create trigger set_assessment_answer_keys_updated_at
  before update on public.assessment_answer_keys
  for each row execute function public.set_assessment_updated_at();

create trigger set_assessment_attempts_updated_at
  before update on public.assessment_attempts
  for each row execute function public.set_assessment_updated_at();

create trigger set_assessment_attempt_answers_updated_at
  before update on public.assessment_attempt_answers
  for each row execute function public.set_assessment_updated_at();

create function public.validate_assessment_answer_key()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_options_count integer;
begin
  select jsonb_array_length(question.options)
  into v_options_count
  from public.assessment_questions as question
  where question.id = new.question_id;

  if v_options_count is null then
    raise exception 'Question not found';
  end if;
  if new.correct_option >= v_options_count then
    raise exception 'Correct option is outside the question options';
  end if;
  return new;
end;
$$;

create trigger validate_assessment_answer_key_option
  before insert or update on public.assessment_answer_keys
  for each row execute function public.validate_assessment_answer_key();

create function public.validate_assessment_attempt_answer()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_attempt_assessment_id uuid;
  v_question_assessment_id uuid;
  v_options_count integer;
begin
  select attempt.assessment_id
  into v_attempt_assessment_id
  from public.assessment_attempts as attempt
  where attempt.id = new.attempt_id;

  select question.assessment_id, jsonb_array_length(question.options)
  into v_question_assessment_id, v_options_count
  from public.assessment_questions as question
  where question.id = new.question_id;

  if v_attempt_assessment_id is null then
    raise exception 'Assessment attempt not found';
  end if;
  if v_question_assessment_id is null then
    raise exception 'Assessment question not found';
  end if;
  if v_attempt_assessment_id <> v_question_assessment_id then
    raise exception 'Question does not belong to the assessment attempt';
  end if;
  if new.selected_option >= v_options_count then
    raise exception 'Selected option is outside the question options';
  end if;
  return new;
end;
$$;

create trigger validate_assessment_attempt_answer
  before insert or update on public.assessment_attempt_answers
  for each row execute function public.validate_assessment_attempt_answer();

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

alter table public.assessments enable row level security;
alter table public.assessment_questions enable row level security;
alter table public.assessment_answer_keys enable row level security;
alter table public.assessment_attempts enable row level security;
alter table public.assessment_attempt_answers enable row level security;

revoke all on table
  public.assessments,
  public.assessment_questions,
  public.assessment_answer_keys,
  public.assessment_attempts,
  public.assessment_attempt_answers
from public, anon, authenticated;

grant select on table public.assessments to anon, authenticated;
grant select on table public.assessment_questions to anon, authenticated;
grant select on table public.assessment_attempts to authenticated;
grant select on table public.assessment_attempt_answers to authenticated;

grant insert, update, delete on table
  public.assessments,
  public.assessment_questions,
  public.assessment_answer_keys
to authenticated;

create policy "Sprint 7 published assessments are readable"
  on public.assessments
  for select
  to anon, authenticated
  using (status = 'published');

create policy "Sprint 7 published questions are readable"
  on public.assessment_questions
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.assessments as assessment
      where assessment.id = assessment_questions.assessment_id
        and assessment.status = 'published'
    )
  );

create policy "Sprint 7 admins manage assessments"
  on public.assessments
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Sprint 7 admins manage questions"
  on public.assessment_questions
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Sprint 7 admins manage answer keys"
  on public.assessment_answer_keys
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Sprint 7 learners read their own attempts"
  on public.assessment_attempts
  for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Sprint 7 learners read submitted attempt answers"
  on public.assessment_attempt_answers
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.assessment_attempts as attempt
      where attempt.id = assessment_attempt_answers.attempt_id
        and attempt.user_id = (select auth.uid())
        and attempt.status = 'submitted'
    )
  );

create policy "Sprint 7 admins read attempts"
  on public.assessment_attempts
  for select
  to authenticated
  using (public.is_admin());

create policy "Sprint 7 admins read attempt answers"
  on public.assessment_attempt_answers
  for select
  to authenticated
  using (public.is_admin());

create function public.start_assessment(p_assessment_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attempt_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if not exists (
    select 1
    from public.assessments
    where id = p_assessment_id
      and status = 'published'
  ) then
    raise exception 'Assessment unavailable';
  end if;

  select attempt.id into v_attempt_id
  from public.assessment_attempts as attempt
  where attempt.user_id = auth.uid()
    and attempt.assessment_id = p_assessment_id
    and attempt.status = 'in_progress'
  order by attempt.started_at desc
  limit 1;

  if v_attempt_id is null then
    insert into public.assessment_attempts (user_id, assessment_id)
    values (auth.uid(), p_assessment_id)
    returning id into v_attempt_id;
  end if;

  return v_attempt_id;
end;
$$;

revoke all on function public.start_assessment(uuid) from public, anon;
grant execute on function public.start_assessment(uuid) to authenticated;

create function public.submit_assessment(
  p_assessment_id uuid,
  p_attempt_id uuid,
  p_answers jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attempt public.assessment_attempts%rowtype;
  v_assessment public.assessments%rowtype;
  v_question record;
  v_answer jsonb;
  v_selected integer;
  v_score integer := 0;
  v_max_score integer := 0;
  v_option_count integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select attempt.* into v_attempt
  from public.assessment_attempts as attempt
  where attempt.id = p_attempt_id
    and attempt.assessment_id = p_assessment_id
    and attempt.user_id = auth.uid();

  if v_attempt.id is null then
    raise exception 'Attempt not found';
  end if;
  if v_attempt.status = 'submitted' then
    raise exception 'Attempt already submitted';
  end if;

  select assessment.* into v_assessment
  from public.assessments as assessment
  where assessment.id = p_assessment_id
    and assessment.status = 'published';

  if v_assessment.id is null then
    raise exception 'Assessment unavailable';
  end if;
  if extract(epoch from (now() - v_attempt.started_at))
       > v_assessment.time_limit_seconds + 30 then
    raise exception 'Assessment time has expired';
  end if;
  if jsonb_typeof(p_answers) <> 'array' then
    raise exception 'Answers must be an array';
  end if;

  for v_question in
    select question.id, question.options
    from public.assessment_questions as question
    where question.assessment_id = p_assessment_id
    order by question.position
  loop
    v_max_score := v_max_score + 1;
    v_answer := null;

    select element into v_answer
    from jsonb_array_elements(p_answers) as element
    where
      case
        when jsonb_typeof(element) = 'object'
          and element ? 'question_id'
          and element ->> 'question_id' ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
        then (element ->> 'question_id')::uuid = v_question.id
        else false
      end
    limit 1;

    if v_answer is null then
      raise exception 'A question was not answered';
    end if;
    if not (v_answer ? 'selected_option')
       or (v_answer ->> 'selected_option') !~ '^[0-9]+$' then
      raise exception 'Invalid selected answer';
    end if;

    v_selected := (v_answer ->> 'selected_option')::integer;
    v_option_count := jsonb_array_length(v_question.options);

    if v_selected < 0 or v_selected >= v_option_count then
      raise exception 'Invalid selected answer';
    end if;

    insert into public.assessment_attempt_answers
      (attempt_id, question_id, selected_option)
    values (p_attempt_id, v_question.id, v_selected);

    if exists (
      select 1
      from public.assessment_answer_keys as answer_key
      where answer_key.question_id = v_question.id
        and answer_key.correct_option = v_selected
    ) then
      v_score := v_score + 1;
    end if;
  end loop;

  update public.assessment_attempts
  set status = 'submitted',
      score = v_score,
      max_score = v_max_score,
      submitted_at = now()
  where id = p_attempt_id
    and user_id = auth.uid();

  return jsonb_build_object(
    'attempt_id', p_attempt_id,
    'score', v_score,
    'max_score', v_max_score
  );
end;
$$;

revoke all on function public.submit_assessment(uuid, uuid, jsonb) from public, anon;
grant execute on function public.submit_assessment(uuid, uuid, jsonb) to authenticated;

create function public.get_assessment_review(p_attempt_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attempt public.assessment_attempts%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select attempt.* into v_attempt
  from public.assessment_attempts as attempt
  where attempt.id = p_attempt_id
    and attempt.user_id = auth.uid()
    and attempt.status = 'submitted';

  if v_attempt.id is null then
    raise exception 'Submitted attempt not found';
  end if;

  return (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'question_id', question.id,
          'position', question.position,
          'prompt', question.prompt,
          'options', question.options,
          'selected_option', answer.selected_option,
          'correct_option', answer_key.correct_option,
          'explanation', answer_key.explanation
        )
        order by question.position
      ),
      '[]'::jsonb
    )
    from public.assessment_attempt_answers as answer
    join public.assessment_questions as question
      on question.id = answer.question_id
    join public.assessment_answer_keys as answer_key
      on answer_key.question_id = question.id
    where answer.attempt_id = p_attempt_id
  );
end;
$$;

revoke all on function public.get_assessment_review(uuid) from public, anon;
grant execute on function public.get_assessment_review(uuid) to authenticated;
