export type DestinationCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
};

export type Destination = {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  country: string;
  region: string | null;
  location: string;
  summary: string;
  attractions: unknown;
  culture: unknown;
  cuisine: unknown;
  travel_tips: unknown;
  safety_info: unknown;
};

export type TourismScenario = {
  id: string;
  title: string;
  slug: string;
  scenario_type:
    | "hotel_front_desk"
    | "guest_complaint"
    | "restaurant_service"
    | "tour_guiding"
    | "travel_booking";
  summary: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  steps: unknown;
};
