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
  created_at timestamptz not null default now()
);

create table public.assessment_questions (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments (id) on delete cascade,
  prompt text not null,
  question_type text not null
    check (question_type in ('multiple_choice', 'true_false')),
  options jsonb not null,
  position integer not null check (position > 0),
  unique (assessment_id, position)
);

create table public.assessment_answer_keys (
  question_id uuid primary key references public.assessment_questions (id) on delete cascade,
  correct_option integer not null check (correct_option >= 0),
  explanation text not null default ''
);

create table public.assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  assessment_id uuid not null references public.assessments (id) on delete cascade,
  status text not null default 'in_progress'
    check (status in ('in_progress', 'submitted')),
  score integer,
  max_score integer,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  unique (user_id, assessment_id, started_at)
);

create table public.assessment_attempt_answers (
  attempt_id uuid not null references public.assessment_attempts (id) on delete cascade,
  question_id uuid not null references public.assessment_questions (id) on delete cascade,
  selected_option integer not null check (selected_option >= 0),
  primary key (attempt_id, question_id)
);

create index assessments_category_status_idx
  on public.assessments (category, status);
create index assessment_questions_assessment_position_idx
  on public.assessment_questions (assessment_id, position);
create index assessment_attempts_user_submitted_idx
  on public.assessment_attempts (user_id, submitted_at desc);
create index assessment_attempt_answers_attempt_idx
  on public.assessment_attempt_answers (attempt_id);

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

create policy "Published assessments are readable"
  on public.assessments for select to anon, authenticated
  using (status = 'published');

create policy "Questions for published assessments are readable"
  on public.assessment_questions for select to anon, authenticated
  using (
    exists (
      select 1 from public.assessments as assessment
      where assessment.id = assessment_questions.assessment_id
        and assessment.status = 'published'
    )
  );

create policy "Learners can read their own assessment attempts"
  on public.assessment_attempts for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Learners can read their own attempt answers"
  on public.assessment_attempt_answers for select to authenticated
  using (
    exists (
      select 1 from public.assessment_attempts as attempt
      where attempt.id = assessment_attempt_answers.attempt_id
        and attempt.user_id = (select auth.uid())
        and attempt.status = 'submitted'
    )
  );

create function public.start_assessment(p_assessment_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attempt_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not exists (
    select 1 from public.assessments
    where id = p_assessment_id and status = 'published'
  ) then raise exception 'Assessment unavailable'; end if;

  select id into v_attempt_id
  from public.assessment_attempts
  where user_id = auth.uid()
    and assessment_id = p_assessment_id
    and status = 'in_progress'
  order by started_at desc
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
  v_answer record;
  v_selected integer;
  v_score integer := 0;
  v_max_score integer := 0;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;

  select * into v_attempt
  from public.assessment_attempts
  where id = p_attempt_id
    and assessment_id = p_assessment_id
    and user_id = auth.uid();
  if v_attempt.id is null then raise exception 'Attempt not found'; end if;
  if v_attempt.status = 'submitted' then raise exception 'Attempt already submitted'; end if;

  select * into v_assessment
  from public.assessments
  where id = p_assessment_id and status = 'published';
  if v_assessment.id is null then raise exception 'Assessment unavailable'; end if;
  if extract(epoch from (now() - v_attempt.started_at)) > v_assessment.time_limit_seconds + 30
  then raise exception 'Assessment time has expired'; end if;

  if jsonb_typeof(p_answers) <> 'array' then raise exception 'Answers must be an array'; end if;

  for v_question in
    select q.id, q.position
    from public.assessment_questions q
    where q.assessment_id = p_assessment_id
    order by q.position
  loop
    v_max_score := v_max_score + 1;
    select value into v_answer
    from jsonb_array_elements(p_answers)
    where (value ->> 'question_id')::uuid = v_question.id;

    if v_answer.value is null then raise exception 'A question was not answered'; end if;
    v_selected := (v_answer.value ->> 'selected_option')::integer;
    if v_selected is null or v_selected < 0 then raise exception 'Invalid selected answer'; end if;
    if v_selected >= coalesce((
      select jsonb_array_length(q.options)
      from public.assessment_questions q
      where q.id = v_question.id
    ), 0) then raise exception 'Invalid selected answer'; end if;

    insert into public.assessment_attempt_answers
      (attempt_id, question_id, selected_option)
    values (p_attempt_id, v_question.id, v_selected);

    if exists (
      select 1 from public.assessment_answer_keys k
      where k.question_id = v_question.id
        and k.correct_option = v_selected
    ) then v_score := v_score + 1; end if;
  end loop;

  update public.assessment_attempts
  set status = 'submitted',
      score = v_score,
      max_score = v_max_score,
      submitted_at = now()
  where id = p_attempt_id;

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
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select * into v_attempt
  from public.assessment_attempts
  where id = p_attempt_id
    and user_id = auth.uid()
    and status = 'submitted';
  if v_attempt.id is null then raise exception 'Submitted attempt not found'; end if;

  return (
    select jsonb_agg(
      jsonb_build_object(
        'question_id', q.id,
        'position', q.position,
        'prompt', q.prompt,
        'options', q.options,
        'selected_option', a.selected_option,
        'correct_option', k.correct_option,
        'explanation', k.explanation
      )
      order by q.position
    )
    from public.assessment_attempt_answers a
    join public.assessment_questions q on q.id = a.question_id
    join public.assessment_answer_keys k on k.question_id = q.id
    where a.attempt_id = p_attempt_id
  );
end;
$$;

revoke all on function public.get_assessment_review(uuid) from public, anon;
grant execute on function public.get_assessment_review(uuid) to authenticated;

insert into public.assessments
  (title, slug, category, summary, instructions, time_limit_seconds, status)
values
  ('Tourism Knowledge Check', 'tourism-knowledge-check', 'tourism',
   'Assess foundational tourism and hospitality knowledge.',
   'Choose one answer for each question. You have 10 minutes. Answers are scored automatically after submission.',
   600, 'published'),
  ('Language Learning Foundation', 'language-learning-foundation', 'language',
   'Assess basic language-learning strategies and study habits.',
   'Choose one answer for each item. You have 8 minutes. Correct answers and explanations appear after submission.',
   480, 'published'),
  ('Tourism Course Foundation', 'tourism-course-foundation', 'course',
   'Review core concepts for tourism course learning.',
   'Complete all questions within 12 minutes. The timer starts when you begin the assessment.',
   720, 'published');

insert into public.assessment_questions
  (assessment_id, prompt, question_type, options, position)
select assessment.id, q.prompt, q.question_type, q.options, q.position
from public.assessments assessment
cross join lateral (
  values
    ('A responsible tourism professional should first verify a guest concern before offering a solution.', 'true_false',
     '["True","False"]'::jsonb, 1),
    ('Which action best supports cultural respect at a destination?', 'multiple_choice',
     '["Ignore local customs","Ask before entering restricted or sacred places","Photograph residents without permission","Collect natural items as souvenirs"]'::jsonb, 2),
    ('If official travel conditions change, learners should rely on the latest official guidance rather than assume old information remains accurate.', 'true_false',
     '["True","False"]'::jsonb, 3),
    ('Which response is strongest during a guest complaint?', 'multiple_choice',
     '["Listen, clarify the issue, and offer a realistic policy-based option","Argue that the guest is mistaken","Promise any outcome to end the conversation","Blame an unavailable colleague"]'::jsonb, 4)
) as q(prompt, question_type, options, position)
where assessment.slug = 'tourism-knowledge-check';

insert into public.assessment_answer_keys
  (question_id, correct_option, explanation)
select q.id,
  case q.position
    when 1 then 0
    when 2 then 1
    when 3 then 0
    else 0
  end,
  case q.position
    when 1 then 'Verification prevents assumptions and leads to a more accurate resolution.'
    when 2 then 'Permission and respect help protect host communities and sensitive places.'
    when 3 then 'Official conditions can change, so current verified guidance matters.'
    else 'Active listening plus realistic, policy-based action is a professional recovery response.'
  end
from public.assessment_questions q
join public.assessments a on a.id = q.assessment_id
where a.slug = 'tourism-knowledge-check';

insert into public.assessment_questions
  (assessment_id, prompt, question_type, options, position)
select assessment.id, q.prompt, q.question_type, q.options, q.position
from public.assessments assessment
cross join lateral (
  values
    ('Regular spaced practice generally supports language retention.', 'true_false',
     '["True","False"]'::jsonb, 1),
    ('Which activity best tests whether you can use a sentence pattern?', 'multiple_choice',
     '["Writing an original sentence","Reading the rule once","Looking at a flashcard without answering","Skipping examples"]'::jsonb, 2),
    ('Pronunciation practice only requires speaking as quickly as possible.', 'true_false',
     '["True","False"]'::jsonb, 3),
    ('What is a strong listening practice method?', 'multiple_choice',
     '["Record the main idea and key details","Guess that every word was understood","Skip unfamiliar phrases","Avoid replaying difficult sections"]'::jsonb, 4)
) as q(prompt, question_type, options, position)
where assessment.slug = 'language-learning-foundation';

insert into public.assessment_answer_keys
  (question_id, correct_option, explanation)
select q.id,
  case q.position
    when 1 then 0
    when 2 then 0
    when 3 then 1
    else 0
  end,
  case q.position
    when 1 then 'Spacing practice over time helps recall and transfer.'
    when 2 then 'Producing an original example demonstrates active use.'
    when 3 then 'Clear, repeatable pronunciation practice is more useful than rushing.'
    else 'Noting meaning and details is a measurable listening strategy.'
  end
from public.assessment_questions q
join public.assessments a on a.id = q.assessment_id
where a.slug = 'language-learning-foundation';

insert into public.assessment_questions
  (assessment_id, prompt, question_type, options, position)
select assessment.id, q.prompt, q.question_type, q.options, q.position
from public.assessments assessment
cross join lateral (
  values
    ('A tourism course should separate real source information from personal opinion.', 'true_false',
     '["True","False"]'::jsonb, 1),
    ('Which is the best first step in a front-desk reservation problem?', 'multiple_choice',
     '["Verify the guest name and booking channel","Change a room immediately","Assume there is no reservation","Publicly discuss another guest"]'::jsonb, 2),
    ('The same destination guidance always applies without considering official updates.', 'true_false',
     '["True","False"]'::jsonb, 3),
    ('Which action is best for documenting course learning?', 'multiple_choice',
     '["Record completed lessons and verified assessment attempts","Estimate progress from memory","Count unread lessons as complete","Share another learner score"]'::jsonb, 4)
) as q(prompt, question_type, options, position)
where assessment.slug = 'tourism-course-foundation';

insert into public.assessment_answer_keys
  (question_id, correct_option, explanation)
select q.id,
  case q.position
    when 1 then 0
    when 2 then 0
    when 3 then 1
    else 0
  end,
  case q.position
    when 1 then 'Good study practice distinguishes evidence from opinion.'
    when 2 then 'Verification is the safest and most accurate first step.'
    when 3 then 'Travel conditions and official guidance can change.'
    else 'Only verifiable records should represent completed learning.'
  end
from public.assessment_questions q
join public.assessments a on a.id = q.assessment_id
where a.slug = 'tourism-course-foundation';
