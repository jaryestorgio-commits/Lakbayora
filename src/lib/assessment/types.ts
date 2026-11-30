export type Assessment = {
  id: string;
  title: string;
  slug: string;
  category: "course" | "language" | "tourism";
  summary: string;
  instructions: string;
  time_limit_seconds: number;
};

export type AssessmentQuestion = {
  id: string;
  prompt: string;
  question_type: "multiple_choice" | "true_false";
  options: string[];
  position: number;
};
