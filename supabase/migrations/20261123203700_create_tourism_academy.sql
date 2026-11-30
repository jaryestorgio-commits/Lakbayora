create table public.tourism_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  created_at timestamptz not null default now()
);

create table public.tourism_courses (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.tourism_categories (id) on delete set null,
  title text not null,
  slug text not null unique,
  summary text,
  description text not null default '',
  level text not null default 'all_levels'
    check (level in ('beginner', 'intermediate', 'advanced', 'all_levels')),
  estimated_minutes integer
    check (estimated_minutes is null or estimated_minutes >= 0),
  status text not null default 'draft'
    check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tourism_course_modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.tourism_courses (id) on delete cascade,
  title text not null,
  description text,
  position integer not null check (position > 0),
  created_at timestamptz not null default now(),
  unique (course_id, position)
);

create table public.tourism_lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.tourism_course_modules (id) on delete cascade,
  title text not null,
  content text not null default '',
  duration_minutes integer
    check (duration_minutes is null or duration_minutes >= 0),
  position integer not null check (position > 0),
  created_at timestamptz not null default now(),
  unique (module_id, position)
);

create table public.tourism_enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  course_id uuid not null references public.tourism_courses (id) on delete cascade,
  enrolled_at timestamptz not null default now(),
  unique (user_id, course_id)
);

create table public.tourism_lesson_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  lesson_id uuid not null references public.tourism_lessons (id) on delete cascade,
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

create index tourism_courses_category_status_idx
  on public.tourism_courses (category_id, status);
create index tourism_course_modules_course_position_idx
  on public.tourism_course_modules (course_id, position);
create index tourism_lessons_module_position_idx
  on public.tourism_lessons (module_id, position);
create index tourism_enrollments_user_course_idx
  on public.tourism_enrollments (user_id, course_id);
create index tourism_lesson_progress_user_completed_idx
  on public.tourism_lesson_progress (user_id, completed);

create function public.set_tourism_course_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_tourism_courses_updated_at
  before update on public.tourism_courses
  for each row execute function public.set_tourism_course_updated_at();

create function public.set_tourism_progress_timestamps()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  if new.completed then
    new.completed_at = coalesce(new.completed_at, now());
  else
    new.completed_at = null;
  end if;
  return new;
end;
$$;

create trigger set_tourism_progress_timestamps
  before insert or update on public.tourism_lesson_progress
  for each row execute function public.set_tourism_progress_timestamps();

alter table public.tourism_categories enable row level security;
alter table public.tourism_courses enable row level security;
alter table public.tourism_course_modules enable row level security;
alter table public.tourism_lessons enable row level security;
alter table public.tourism_enrollments enable row level security;
alter table public.tourism_lesson_progress enable row level security;

revoke all on table
  public.tourism_categories,
  public.tourism_courses,
  public.tourism_course_modules,
  public.tourism_lessons,
  public.tourism_enrollments,
  public.tourism_lesson_progress
from public, anon, authenticated;

grant select on table
  public.tourism_categories,
  public.tourism_courses,
  public.tourism_course_modules
to anon, authenticated;
grant select on table public.tourism_lessons to authenticated;
grant select on table public.tourism_enrollments to authenticated;
grant insert (user_id, course_id) on table public.tourism_enrollments to authenticated;
grant select on table public.tourism_lesson_progress to authenticated;
grant insert (user_id, lesson_id, completed)
  on table public.tourism_lesson_progress to authenticated;
grant update (completed)
  on table public.tourism_lesson_progress to authenticated;

create policy "Published tourism categories are readable"
  on public.tourism_categories
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.tourism_courses as course
      where course.category_id = tourism_categories.id
        and course.status = 'published'
    )
  );

create policy "Published tourism courses are readable"
  on public.tourism_courses
  for select
  to anon, authenticated
  using (status = 'published');

create policy "Published tourism modules are readable"
  on public.tourism_course_modules
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.tourism_courses as course
      where course.id = tourism_course_modules.course_id
        and course.status = 'published'
    )
  );

create policy "Enrolled learners can read tourism lessons"
  on public.tourism_lessons
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.tourism_course_modules as module
      join public.tourism_courses as course
        on course.id = module.course_id
      join public.tourism_enrollments as enrollment
        on enrollment.course_id = course.id
      where module.id = tourism_lessons.module_id
        and course.status = 'published'
        and enrollment.user_id = (select auth.uid())
    )
  );

create policy "Learners can read their own tourism enrollments"
  on public.tourism_enrollments
  for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Learners can enroll in published tourism courses"
  on public.tourism_enrollments
  for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.tourism_courses as course
      where course.id = tourism_enrollments.course_id
        and course.status = 'published'
    )
  );

create policy "Learners can read their own tourism progress"
  on public.tourism_lesson_progress
  for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Learners can complete enrolled tourism lessons"
  on public.tourism_lesson_progress
  for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and completed
    and exists (
      select 1
      from public.tourism_lessons as lesson
      join public.tourism_course_modules as module
        on module.id = lesson.module_id
      join public.tourism_enrollments as enrollment
        on enrollment.course_id = module.course_id
      join public.tourism_courses as course
        on course.id = module.course_id
      where lesson.id = tourism_lesson_progress.lesson_id
        and enrollment.user_id = (select auth.uid())
        and course.status = 'published'
    )
  );

create policy "Learners can update their own tourism completions"
  on public.tourism_lesson_progress
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and completed
    and exists (
      select 1
      from public.tourism_lessons as lesson
      join public.tourism_course_modules as module
        on module.id = lesson.module_id
      join public.tourism_enrollments as enrollment
        on enrollment.course_id = module.course_id
      join public.tourism_courses as course
        on course.id = module.course_id
      where lesson.id = tourism_lesson_progress.lesson_id
        and enrollment.user_id = (select auth.uid())
        and course.status = 'published'
    )
  );
