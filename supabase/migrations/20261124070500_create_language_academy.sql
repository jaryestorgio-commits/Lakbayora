create table public.language_courses (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  native_name text not null,
  code text not null unique,
  slug text not null unique,
  summary text,
  description text not null default '',
  level text not null default 'beginner'
    check (level in ('beginner', 'intermediate', 'advanced', 'all_levels')),
  estimated_minutes integer check (estimated_minutes is null or estimated_minutes >= 0),
  status text not null default 'draft'
    check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.language_lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.language_courses (id) on delete cascade,
  title text not null,
  slug text not null,
  lesson_type text not null
    check (lesson_type in (
      'vocabulary', 'grammar', 'pronunciation', 'listening',
      'reading', 'writing', 'conversation', 'quiz'
    )),
  content jsonb not null default '{}'::jsonb,
  duration_minutes integer check (duration_minutes is null or duration_minutes >= 0),
  position integer not null check (position > 0),
  created_at timestamptz not null default now(),
  unique (course_id, position),
  unique (course_id, slug)
);

create table public.language_enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  course_id uuid not null references public.language_courses (id) on delete cascade,
  enrolled_at timestamptz not null default now(),
  unique (user_id, course_id)
);

create table public.language_lesson_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  lesson_id uuid not null references public.language_lessons (id) on delete cascade,
  completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id),
  check (
    (completed and completed_at is not null)
    or (not completed and completed_at is null)
  )
);

create table public.language_quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  lesson_id uuid not null references public.language_lessons (id) on delete cascade,
  score integer not null check (score >= 0),
  max_score integer not null check (max_score > 0),
  answers jsonb not null default '[]'::jsonb,
  attempted_at timestamptz not null default now(),
  check (score <= max_score)
);

create index language_courses_status_idx on public.language_courses (status);
create index language_lessons_course_position_idx on public.language_lessons (course_id, position);
create index language_enrollments_user_course_idx on public.language_enrollments (user_id, course_id);
create index language_lesson_progress_user_completed_idx on public.language_lesson_progress (user_id, completed);
create index language_quiz_attempts_user_lesson_idx on public.language_quiz_attempts (user_id, lesson_id);

create function public.set_language_course_updated_at()
returns trigger language plpgsql set search_path = ''
as $$ begin new.updated_at = now(); return new; end; $$;

create trigger set_language_courses_updated_at
  before update on public.language_courses
  for each row execute function public.set_language_course_updated_at();

create function public.set_language_progress_timestamps()
returns trigger language plpgsql set search_path = ''
as $$ begin
  new.updated_at = now();
  if new.completed then new.completed_at = coalesce(new.completed_at, now());
  else new.completed_at = null;
  end if;
  return new;
end; $$;

create trigger set_language_progress_timestamps
  before insert or update on public.language_lesson_progress
  for each row execute function public.set_language_progress_timestamps();

alter table public.language_courses enable row level security;
alter table public.language_lessons enable row level security;
alter table public.language_enrollments enable row level security;
alter table public.language_lesson_progress enable row level security;
alter table public.language_quiz_attempts enable row level security;

revoke all on table
  public.language_courses,
  public.language_lessons,
  public.language_enrollments,
  public.language_lesson_progress,
  public.language_quiz_attempts
from public, anon, authenticated;

grant select on table public.language_courses to anon, authenticated;
grant select on table public.language_lessons to authenticated;
grant select on table public.language_enrollments to authenticated;
grant insert (user_id, course_id) on table public.language_enrollments to authenticated;
grant select on table public.language_lesson_progress to authenticated;
grant insert (user_id, lesson_id, completed) on table public.language_lesson_progress to authenticated;
grant update (completed) on table public.language_lesson_progress to authenticated;
grant select, insert on table public.language_quiz_attempts to authenticated;

create policy "Published language courses are readable"
  on public.language_courses for select to anon, authenticated
  using (status = 'published');

create policy "Enrolled learners can read language lessons"
  on public.language_lessons for select to authenticated
  using (
    exists (
      select 1
      from public.language_courses as course
      join public.language_enrollments as enrollment on enrollment.course_id = course.id
      where course.id = language_lessons.course_id
        and course.status = 'published'
        and enrollment.user_id = (select auth.uid())
    )
  );

create policy "Learners can read their own language enrollments"
  on public.language_enrollments for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Learners can enroll in published language courses"
  on public.language_enrollments for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.language_courses as course
      where course.id = language_enrollments.course_id
        and course.status = 'published'
    )
  );

create policy "Learners can read their own language progress"
  on public.language_lesson_progress for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Learners can complete enrolled language lessons"
  on public.language_lesson_progress for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and completed
    and exists (
      select 1
      from public.language_lessons as lesson
      join public.language_enrollments as enrollment
        on enrollment.course_id = lesson.course_id
      join public.language_courses as course
        on course.id = lesson.course_id
      where lesson.id = language_lesson_progress.lesson_id
        and enrollment.user_id = (select auth.uid())
        and course.status = 'published'
    )
  );

create policy "Learners can update their own language completions"
  on public.language_lesson_progress for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and completed);

create policy "Learners can read their own quiz attempts"
  on public.language_quiz_attempts for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Learners can save their own quiz attempts"
  on public.language_quiz_attempts for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.language_lessons as lesson
      join public.language_enrollments as enrollment
        on enrollment.course_id = lesson.course_id
      where lesson.id = language_quiz_attempts.lesson_id
        and lesson.lesson_type = 'quiz'
        and enrollment.user_id = (select auth.uid())
    )
  );

insert into public.language_courses
  (name, native_name, code, slug, summary, description, estimated_minutes, status)
values
  ('English', 'English', 'en', 'english', 'Build practical English vocabulary and conversation skills.', 'Practice greetings, common phrases, sentence patterns, reading, writing, and self-directed listening prompts.', 240, 'published'),
  ('Filipino', 'Filipino', 'fil', 'filipino', 'Learn everyday Filipino for communication and travel.', 'Build a foundation in Filipino vocabulary, grammar, pronunciation, reading, writing, and practical conversation.', 240, 'published'),
  ('Cebuano', 'Cebuano', 'ceb', 'cebuano', 'Learn practical Cebuano for conversations in Cebu and Mindanao.', 'Practice essential Cebuano words, sentence patterns, listening prompts, reading, writing, and speaking activities.', 240, 'published'),
  ('Japanese', '日本語', 'ja', 'japanese', 'Explore Japanese basics in writing, speech, and grammar.', 'Learn introductory Japanese vocabulary and grammar, with reading and pronunciation guides for beginners.', 300, 'published'),
  ('Korean', '한국어', 'ko', 'korean', 'Start with useful Korean words and everyday sentences.', 'Practice hangul, vocabulary, grammar, guided reading, writing, listening prompts, and conversation.', 300, 'published'),
  ('Mandarin Chinese', '普通话', 'zh', 'mandarin-chinese', 'Build Mandarin pronunciation, vocabulary, and sentence foundations.', 'Practice pinyin, tones, common words, sentence patterns, reading, writing, and guided listening.', 300, 'published'),
  ('Spanish', 'Español', 'es', 'spanish', 'Learn everyday Spanish for travel and conversation.', 'Practice essential Spanish vocabulary, grammar, pronunciation, reading, writing, and conversational phrases.', 240, 'published'),
  ('French', 'Français', 'fr', 'french', 'Develop basic French communication skills.', 'Learn common vocabulary and grammar with guided pronunciation, reading, writing, listening prompts, and conversation.', 240, 'published'),
  ('German', 'Deutsch', 'de', 'german', 'Learn practical German for everyday situations.', 'Practice German vocabulary, grammar, pronunciation, reading, writing, listening prompts, and speaking.', 240, 'published');

insert into public.language_lessons
  (course_id, title, slug, lesson_type, content, duration_minutes, position)
select
  course.id,
  lesson.title,
  course.slug || '-' || lesson.slug,
  lesson.lesson_type,
  lesson.content,
  lesson.minutes,
  lesson.position
from public.language_courses as course
cross join lateral (
  values
    ('Essential vocabulary', 'essential-vocabulary', 'vocabulary', jsonb_build_object('instructions', 'Review the terms below and write each meaning in your own words.', 'prompt', 'Create one personal sentence using at least three words or phrases from this lesson.'), 20, 1),
    ('Sentence and grammar basics', 'grammar-basics', 'grammar', jsonb_build_object('instructions', 'Study the subject–verb structure and identify which word changes in each example.', 'prompt', 'Write three original sentences using the pattern studied in this lesson.'), 25, 2),
    ('Pronunciation guide', 'pronunciation-guide', 'pronunciation', jsonb_build_object('instructions', 'Use a written syllable guide and repeat slowly. This text-only lesson does not contain or pretend to provide generated audio.', 'prompt', 'Write a slow, syllable-by-syllable guide for two words you want to practice.'), 20, 3),
    ('Listening practice prompt', 'listening-practice', 'listening', jsonb_build_object('instructions', 'Use a free external recording or trusted classroom audio source of your choice. Record the main idea, two details, and one unknown phrase.', 'prompt', 'Do not claim completion based only on reading the transcript. Complete listening practice with a real source.'), 25, 4),
    ('Reading exercise', 'reading-exercise', 'reading', jsonb_build_object('instructions', 'Read a short public-domain or free learning text in this language. Identify its main idea, three details, and one unfamiliar phrase.', 'prompt', 'Summarize the text in two or three complete sentences.'), 20, 5),
    ('Writing exercise', 'writing-exercise', 'writing', jsonb_build_object('instructions', 'Write a short introduction using complete sentences. Include your name, location, and one interest.', 'prompt', 'Revise the paragraph once for clarity and once for accuracy.'), 20, 6),
    ('Conversation practice', 'conversation-practice', 'conversation', jsonb_build_object('instructions', 'Practice with a partner or record yourself speaking naturally. Use a greeting, one question, and a closing line.', 'prompt', 'Write a four-turn mini-dialogue before speaking it aloud.'), 25, 7),
    ('Knowledge check', 'knowledge-check', 'quiz', jsonb_build_object(
      'instructions', 'Answer all questions. Results are saved only for the signed-in learner.',
      'questions', jsonb_build_array(
        jsonb_build_object('prompt', 'What is the best first step when learning a new language?', 'options', jsonb_build_array('Practice useful phrases regularly', 'Memorize every dictionary entry', 'Skip reading and writing'), 'answer', 0),
        jsonb_build_object('prompt', 'Which activity helps reinforce correct sentence structure?', 'options', jsonb_build_array('Only watching advertisements', 'Writing and checking original sentences', 'Avoiding feedback'), 'answer', 1),
        jsonb_build_object('prompt', 'For pronunciation practice, what is most useful?', 'options', jsonb_build_array('A slow, repeatable guide', 'Ignoring unfamiliar sounds', 'Using a different language every time'), 'answer', 0)
      )
    ), 15, 8)
) as lesson(title, slug, lesson_type, content, minutes, position)
where course.status = 'published';
