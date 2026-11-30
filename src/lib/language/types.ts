export type LanguageCourse = {
  id: string;
  name: string;
  native_name: string;
  code: string;
  slug: string;
  summary: string | null;
  description: string;
  level: "beginner" | "intermediate" | "advanced" | "all_levels";
  estimated_minutes: number | null;
};

export type LanguageLesson = {
  id: string;
  course_id: string;
  title: string;
  slug: string;
  lesson_type:
    | "vocabulary"
    | "grammar"
    | "pronunciation"
    | "listening"
    | "reading"
    | "writing"
    | "conversation"
    | "quiz";
  content: Record<string, unknown>;
  duration_minutes: number | null;
  position: number;
};
