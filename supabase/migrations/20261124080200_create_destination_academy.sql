create table public.destination_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  created_at timestamptz not null default now()
);

create table public.destinations (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.destination_categories (id) on delete set null,
  name text not null,
  slug text not null unique,
  country text not null default 'Philippines',
  region text,
  location text not null,
  summary text not null,
  attractions jsonb not null default '[]'::jsonb,
  culture jsonb not null default '[]'::jsonb,
  cuisine jsonb not null default '[]'::jsonb,
  travel_tips jsonb not null default '[]'::jsonb,
  safety_info jsonb not null default '[]'::jsonb,
  status text not null default 'draft'
    check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tourism_scenarios (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  scenario_type text not null
    check (scenario_type in (
      'hotel_front_desk', 'guest_complaint', 'restaurant_service',
      'tour_guiding', 'travel_booking'
    )),
  summary text not null,
  difficulty text not null default 'beginner'
    check (difficulty in ('beginner', 'intermediate', 'advanced')),
  steps jsonb not null,
  status text not null default 'draft'
    check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now()
);

create table public.tourism_simulation_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  scenario_id uuid not null references public.tourism_scenarios (id) on delete cascade,
  score integer not null check (score >= 0),
  max_score integer not null check (max_score > 0),
  choices jsonb not null default '[]'::jsonb,
  completed boolean not null default true,
  completed_at timestamptz not null default now(),
  unique (user_id, scenario_id)
);

create index destinations_category_status_idx
  on public.destinations (category_id, status);
create index tourism_scenarios_status_type_idx
  on public.tourism_scenarios (status, scenario_type);
create index tourism_simulation_attempts_user_idx
  on public.tourism_simulation_attempts (user_id, scenario_id);

create function public.set_destination_updated_at()
returns trigger language plpgsql set search_path = ''
as $$ begin new.updated_at = now(); return new; end; $$;

create trigger set_destinations_updated_at
  before update on public.destinations
  for each row execute function public.set_destination_updated_at();

alter table public.destination_categories enable row level security;
alter table public.destinations enable row level security;
alter table public.tourism_scenarios enable row level security;
alter table public.tourism_simulation_attempts enable row level security;

revoke all on table
  public.destination_categories,
  public.destinations,
  public.tourism_scenarios,
  public.tourism_simulation_attempts
from public, anon, authenticated;

grant select on table public.destination_categories to anon, authenticated;
grant select on table public.destinations to anon, authenticated;
grant select on table public.tourism_scenarios to anon, authenticated;
grant select on table public.tourism_simulation_attempts to authenticated;
grant insert (user_id, scenario_id, score, max_score, choices, completed)
  on table public.tourism_simulation_attempts to authenticated;
grant update (score, max_score, choices, completed)
  on table public.tourism_simulation_attempts to authenticated;

create policy "Published destination categories are readable"
  on public.destination_categories for select to anon, authenticated
  using (
    exists (
      select 1 from public.destinations
      where destinations.category_id = destination_categories.id
        and destinations.status = 'published'
    )
  );

create policy "Published destinations are readable"
  on public.destinations for select to anon, authenticated
  using (status = 'published');

create policy "Published scenarios are readable"
  on public.tourism_scenarios for select to anon, authenticated
  using (status = 'published');

create policy "Learners can read their own simulation attempts"
  on public.tourism_simulation_attempts for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Learners can save their own published scenario attempts"
  on public.tourism_simulation_attempts for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and completed
    and exists (
      select 1 from public.tourism_scenarios as scenario
      where scenario.id = tourism_simulation_attempts.scenario_id
        and scenario.status = 'published'
    )
  );

create policy "Learners can update their own published scenario attempts"
  on public.tourism_simulation_attempts for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and completed
    and exists (
      select 1 from public.tourism_scenarios as scenario
      where scenario.id = tourism_simulation_attempts.scenario_id
        and scenario.status = 'published'
    )
  );

insert into public.destination_categories (name, slug, description) values
  ('Island and beach', 'island-and-beach', 'Coastal destinations, beaches, and island landscapes'),
  ('City and culture', 'city-and-culture', 'Urban heritage, museums, food, and local traditions'),
  ('Mountain and nature', 'mountain-and-nature', 'Highlands, trekking areas, volcanoes, and natural scenery'),
  ('Heritage and pilgrimage', 'heritage-and-pilgrimage', 'Historic districts and cultural or religious landmarks');

insert into public.destinations
  (category_id, name, slug, country, region, location, summary, attractions, culture, cuisine, travel_tips, safety_info, status)
select category.id, destination.name, destination.slug, 'Philippines', destination.region, destination.location,
  destination.summary, destination.attractions, destination.culture, destination.cuisine,
  destination.tips, destination.safety, 'published'
from public.destination_categories category
join lateral (
  values
    ('Island and beach', 'Palawan', 'palawan', 'Mimaropa', 'Puerto Princesa and northern Palawan',
      'An island province known for limestone landscapes, clear bays, protected lagoons, and community-based coastal tourism.',
      '["Puerto Princesa Underground River","El Nido limestone coves","Coron lakes and shipwreck areas","Honda Bay"]'::jsonb,
      '["Respect protected-area visitor limits","Support community tourism programs","Ask before photographing residents"]'::jsonb,
      '["Tamilok","Fresh seafood","Chicken inasal"]'::jsonb,
      '["Check permit and weather requirements","Carry small environmental fees","Use registered boats and guides"]'::jsonb,
      '["Observe marine protected-area rules","Do not touch coral or wildlife","Follow coast guard advisories"]'::jsonb),
    ('Island and beach', 'Boracay', 'boracay', 'Western Visayas', 'Malay, Aklan',
      'A compact island destination with famous beaches, a walkable station layout, and a wide range of water activities.',
      '["White Beach","Puka Shell Beach","Bulabog Beach","Mount Luho viewpoint"]'::jsonb,
      '["Ati-Atihan is celebrated in nearby Aklan","Local businesses rely heavily on tourism"]'::jsonb,
      '["Seafood","Chori burger","Local Aklanon dishes"]'::jsonb,
      '["Confirm activity operator credentials","Carry a refillable bottle","Use designated entry and exit areas"]'::jsonb,
      '["Check swimming conditions","Keep valuables secure","Follow local environmental and fire rules"]'::jsonb),
    ('City and culture', 'Intramuros', 'intramuros', 'National Capital Region', 'Manila',
      'The historic walled district of Manila, known for Spanish-era architecture and museums.',
      '["Fort Santiago","San Agustin Church","Casa Manila","Baluarte de San Diego"]'::jsonb,
      '["Intramuros reflects layered Philippine colonial and national history","Museum and heritage etiquette includes quiet conduct"]'::jsonb,
      '["Crispy kare-kare","Bibingka","Tsamcha and Filipino cafe dishes"]'::jsonb,
      '["Wear comfortable shoes","Schedule outdoor visits during cooler hours","Confirm museum operating days"]'::jsonb,
      '["Stay alert around busy roads","Use authorized rides and transport","Keep water and identification accessible"]'::jsonb),
    ('City and culture', 'Vigan', 'vigan', 'Ilocos Region', 'Ilocos Sur',
      'A UNESCO-listed heritage city where preserved streetscapes, crafts, and Ilocano traditions remain visible.',
      '["Calle Crisologo","Vigan Cathedral","Syquia Mansion","Hidden Garden"]'::jsonb,
      '["Ilocano language and family traditions remain active","Traditional crafts include pottery and weaving"]'::jsonb,
      '["Vigan longganisa","Bagnet","Empanada","Pinakbet"]'::jsonb,
      '["Book heritage tours with local guides","Respect resident homes","Buy crafts from established artisan groups"]'::jsonb,
      '["Watch for cobblestone walking conditions","Follow heat advisories","Keep clear of horse-drawn carriage routes"]'::jsonb),
    ('Mountain and nature', 'Banaue', 'banaue', 'Cordillera Administrative Region', 'Ifugao',
      'A highland municipality associated with Ifugao rice terraces and living cultural landscapes.',
      '["Banaue Rice Terraces viewpoints","Batad Rice Terraces","Local weaving communities","Nearby mountain trails"]'::jsonb,
      '["Rice terraces are maintained by local communities","Ask permission before entering fields or private areas"]'::jsonb,
      '["Pinikpikan","Inlagim","Mountain vegetables"]'::jsonb,
      '["Use accredited local guides","Pack layers and rain protection","Do not leave litter on trails"]'::jsonb,
      '["Trails can be slippery","Conditions may change quickly","Respect cultural restrictions around sacred sites"]'::jsonb),
    ('Mountain and nature', 'Mount Apo', 'mount-apo', 'Soccsksargen', 'Davao and Cotabato provinces',
      'A major protected mountain area noted for biodiversity and multi-day trekking, subject to official route rules.',
      '["Mount Apo summit","Lake Venado","Mandaya and Bagobo areas","Highland forest ecosystems"]'::jsonb,
      '["The mountain is significant to Indigenous communities","Local protocols vary by trail and host community"]'::jsonb,
      '["Highland produce","Mindanao coffee","Regional grilled dishes"]'::jsonb,
      '["Use official trail authorities","Arrange a qualified guide","Check closure and permit information before travel"]'::jsonb,
      '["Altitude and weather require preparation","Do not camp outside approved areas","Carry communications and emergency supplies"]'::jsonb),
    ('Heritage and pilgrimage', 'Cebu City', 'cebu-city', 'Central Visayas', 'Cebu',
      'A historic urban center where religious heritage, markets, and modern tourism intersect.',
      '["Magellan''s Cross","Basilica Minore del Santo Niño","Fort San Pedro","Museo Sugbo"]'::jsonb,
      '["Sinulog is a major religious and cultural festival","Cebuano language and hospitality traditions are central"]'::jsonb,
      '["Cebu lechon","Puso","Danggit","Tuslob-buwa"]'::jsonb,
      '["Verify opening hours and dress codes","Use reputable guides","Plan extra time for dense traffic"]'::jsonb,
      '["Use pedestrian crossings","Secure belongings in crowded areas","Observe crowd and transport advisories"]'::jsonb)
) as destination(category_name, name, slug, region, location, summary, attractions, culture, cuisine, tips, safety)
  on category.name = destination.category_name;

insert into public.tourism_scenarios
  (title, slug, scenario_type, summary, difficulty, steps, status)
values
  ('The Late Check-In', 'hotel-late-check-in', 'hotel_front_desk',
   'A guest arrives after a delayed flight and expects a reserved room.',
   'beginner',
   '[
    {"prompt":"A guest arrives without a reservation confirmation and says the room was booked last night. What should you do first?","choices":[{"text":"Ask for the guest name and booking channel, then verify the reservation.","points":3,"feedback":"Correct. Verification protects the guest and prevents duplicate or incorrect bookings."},{"text":"Tell the guest it may be a scam and refuse service.","points":0,"feedback":"This is unnecessarily confrontational and does not help resolve the issue."},{"text":"Check in any available room before confirming the reservation.","points":1,"feedback":"Assignment should wait until the booking is verified and payment terms are clear."}],"explanation":"Privacy, reservation verification, and calm communication come first."},
    {"prompt":"The room is confirmed but is not ready. Which response is strongest?","choices":[{"text":"Admit the delay, explain options, and confirm luggage assistance.","points":3,"feedback":"Correct. Be transparent and offer practical, guest-focused options."},{"text":"Blame housekeeping and make the guest wait without an update.","points":0,"feedback":"Blaming staff does not restore confidence or keep the guest informed."},{"text":"Offer an unrelated upgrade at a higher future charge.","points":1,"feedback":"Only discuss an upgrade clearly, with consent and exact costs."}],"explanation":"Empathy plus concrete options is the best recovery approach."}
   ]'::jsonb, 'published'),
  ('Complaint About a Room', 'guest-room-complaint', 'guest_complaint',
   'A guest reports noise and inadequate room conditions.',
   'intermediate',
   '[
    {"prompt":"The guest is upset and says the room is unusable. What should you do?","choices":[{"text":"Listen, acknowledge impact, clarify details, and offer an inspection or alternative room.","points":3,"feedback":"Correct. Active listening and concrete resolution steps build trust."},{"text":"Argue that the hotel has limited rooms.","points":0,"feedback":"This dismisses the concern and increases conflict."},{"text":"Apologize repeatedly without changing or checking anything.","points":1,"feedback":"Apology helps, but it needs a supported next action."}],"explanation":"Document the issue and focus on a timely remedy."},
    {"prompt":"An alternative room is not immediately available. What is appropriate?","choices":[{"text":"Explain the constraint, provide realistic timing, and offer an approved interim service.","points":3,"feedback":"Correct. Communicate clearly and stay within property policy."},{"text":"Promise an unavailable room solely to end the conversation.","points":0,"feedback":"Never make promises that staff cannot fulfill."},{"text":"Direct the guest to complain through social media.","points":0,"feedback":"The concern should be handled privately and professionally."}],"explanation":"A realistic update and approved service are more useful than a rushed promise."}
   ]'::jsonb, 'published'),
  ('Rush Hour Service', 'restaurant-rush-hour', 'restaurant_service',
   'A restaurant is busy and an allergy-sensitive guest has just arrived.',
   'beginner',
   '[
    {"prompt":"The guest states a severe allergy. What is the first priority?","choices":[{"text":"Notify the server and kitchen clearly and follow the restaurant allergy process.","points":3,"feedback":"Correct. Clear communication and policy-based handling support safety."},{"text":"Assure the guest everything is allergen-free without checking.","points":0,"feedback":"Never promise safety without confirming ingredients and preparation."},{"text":"Suggest the guest select from the menu without detail.","points":1,"feedback":"The guest needs a clear menu review and kitchen communication."}],"explanation":"Safety requires accurate information and trained staff verification."},
    {"prompt":"The kitchen has a delay. How should service respond?","choices":[{"text":"Give an honest time update and keep the guest informed.","points":3,"feedback":"Correct. Calm updates reduce uncertainty while the team resolves the issue."},{"text":"Ignore the guest until the order arrives.","points":0,"feedback":"Silence can worsen frustration and perceived indifference."},{"text":"Blame a colleague in front of the guest.","points":0,"feedback":"Address team concerns privately and maintain guest-facing professionalism."}],"explanation":"Professional service includes honest updates and discretion."}
   ]'::jsonb, 'published'),
  ('Heritage Walk Orientation', 'heritage-walk-guiding', 'tour_guiding',
   'You are guiding a mixed-experience group in a sensitive heritage district.',
   'intermediate',
   '[
    {"prompt":"A group member is distracted near the edge of a busy pedestrian route. What do you do?","choices":[{"text":"Pause the group, move to a safer location, and briefly restate the route rules.","points":3,"feedback":"Correct. Safety and clear instruction come before continuing the commentary."},{"text":"Continue talking because the guest is an adult.","points":0,"feedback":"Guides remain responsible for basic group safety and awareness."},{"text":"Publicly embarrass the guest.","points":0,"feedback":"Private, respectful correction is more effective and professional."}],"explanation":"A guide manages safety without humiliating participants."},
    {"prompt":"Guests want to enter a resident-only courtyard. How should you respond?","choices":[{"text":"Explain that access is restricted and offer an approved viewpoint or alternative.","points":3,"feedback":"Correct. Respect for local residents is essential to responsible guiding."},{"text":"Enter because other tours appear to be inside.","points":0,"feedback":"Following others does not establish permission or local appropriateness."},{"text":"Secretly lead the group inside and avoid the subject.","points":0,"feedback":"This ignores privacy and property boundaries."}],"explanation":"Responsible guiding protects visitors and host communities."}
   ]'::jsonb, 'published'),
  ('Family Travel Rebooking', 'family-travel-rebooking', 'travel_booking',
   'A family needs to change a domestic booking after a verified schedule disruption.',
   'advanced',
   '[
    {"prompt":"What information should be verified before changing the booking?","choices":[{"text":"Traveler names, booking reference, disruption evidence, fare rules, and consent.","points":3,"feedback":"Correct. Verification and consent prevent unauthorized or costly changes."},{"text":"Only the lead traveler first name.","points":0,"feedback":"Insufficient verification can expose the booking to errors or misuse."},{"text":"Change everything first and explain later.","points":1,"feedback":"Changes need accurate records and the traveler should approve the final option."}],"explanation":"Accuracy and informed consent are essential in booking changes."},
    {"prompt":"The available alternative is more expensive. What should you do?","choices":[{"text":"Present the exact difference, available options, and obtain approval before payment.","points":3,"feedback":"Correct. Transparent pricing and consent support ethical service."},{"text":"Charge the booking automatically.","points":0,"feedback":"An extra charge should not be applied without authorization."},{"text":"Hide the difference and promise a later refund.","points":0,"feedback":"Do not hide costs or promise outcomes outside confirmed policy."}],"explanation":"Clear pricing protects both the traveler and the travel professional."}
   ]'::jsonb, 'published');
