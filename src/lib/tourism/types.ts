export type TourismCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
};

export type TourismCourse = {
  id: string;
  category_id: string | null;
  title: string;
  slug: string;
  summary: string | null;
  description: string;
  level: "beginner" | "intermediate" | "advanced" | "all_levels";
  estimated_minutes: number | null;
};

export type TourismModule = {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  position: number;
};

export type TourismLesson = {
  id: string;
  module_id: string;
  title: string;
  content: string;
  duration_minutes: number | null;
  position: number;
};
