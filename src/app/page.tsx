
import Link from "next/link";
import type { ReactNode } from "react";

const learningAreas = [
  {
    id: "tourism-academy",
    icon: "book" as const,
    title: "Tourism Academy",
    description:
      "Build your knowledge in tourism management, hospitality, travel operations, and sustainable tourism.",
  },
  {
    id: "language-academy",
    icon: "languages" as const,
    title: "Language Academy",
    description:
      "Learn local and international languages through vocabulary, grammar, listening, and conversation.",
  },
  {
    id: "destination-academy",
    icon: "pin" as const,
    title: "Destination Academy",
    description:
      "Explore Philippine destinations, culture, heritage, attractions, and tourism experiences.",
  },
];

type IconName = "arrow" | "book" | "globe" | "graduate" | "languages" | "pin";

function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  const iconPaths: Record<IconName, ReactNode> = {
    arrow: <path d="M5 12h14m-7-7 7 7-7 7" />,
    book: (
      <>
        <path d="M12 7v14" />
        <path d="M3 18V5a2 2 0 0 1 2-2h3a4 4 0 0 1 4 4 4 4 0 0 1 4-4h3a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-4a3 3 0 0 0-3 2 3 3 0 0 0-3-2H5a2 2 0 0 1-2-2Z" />
      </>
    ),
    globe: (
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z" />
      </>
    ),
    graduate: (
      <>
        <path d="m2 10 10-5 10 5-10 5-10-5Z" />
        <path d="M6 12v5c3.5 3 8.5 3 12 0v-5m4-2v6" />
      </>
    ),
    languages: (
      <>
        <path d="m5 8 6 6m-7 0 6-6 2-3M2 5h12M7 2h1m8 11 4 9m-4-9-4 9m1-3h6" />
      </>
    ),
    pin: (
      <>
        <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {iconPaths[name]}
    </svg>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen bg-[#F5F7FA] text-[#102A43]">
      <header className="border-b border-slate-200 bg-white">
        <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-3 px-6 py-5">
          <Link href="/" className="text-2xl font-extrabold tracking-tight">
            LAKBAY<span className="text-[#087F72]">ORA</span>
          </Link>

          <div className="order-3 flex w-full items-center justify-center gap-5 text-xs font-medium sm:gap-8 sm:text-sm md:order-none md:w-auto">
            <Link href="#about" className="hover:text-[#087F72]">
              About
            </Link>
            <Link href="#academies" className="hover:text-[#087F72]">
              Academies
            </Link>
            <Link href="#features" className="hover:text-[#087F72]">
              Features
            </Link>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/login"
              className="rounded-lg px-3 py-2 text-sm font-semibold hover:text-[#087F72]"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="rounded-lg bg-[#087F72] px-4 py-3 text-sm font-semibold text-white hover:bg-[#06685F] sm:px-5"
            >
              Sign up
            </Link>
          </div>
        </nav>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 md:grid-cols-2 md:py-28">
        <div>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-[#E5F5F1] px-4 py-2 text-sm font-semibold text-[#087F72]">
            <Icon name="globe" size={16} />
            Global Tourism & Language Academy
          </div>

          <h1 className="max-w-2xl text-5xl font-extrabold leading-tight tracking-tight md:text-6xl">
            Learn Beyond Borders.
            <span className="block text-[#087F72]">
              Grow Without Limits.
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
            Discover tourism, explore destinations, and develop language
            skills through one accessible learning platform.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-xl bg-[#087F72] px-6 py-4 font-semibold text-white transition hover:bg-[#06685F]"
            >
              Start learning
              <Icon name="arrow" size={18} />
            </Link>

            <Link
              href="#academies"
              className="rounded-xl border border-slate-300 bg-white px-6 py-4 font-semibold hover:border-[#087F72] hover:text-[#087F72]"
            >
              Explore academies
            </Link>
          </div>

          <p className="mt-6 text-sm text-slate-500">
            Free learning access. Learn at your own pace.
          </p>
        </div>

        <div className="relative">
          <div className="rounded-3xl bg-[#102A43] p-8 text-white shadow-xl md:p-10">
            <div className="mb-10 flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-300">
                  Your learning journey
                </p>
                <h2 className="mt-2 text-2xl font-bold">
                  Explore. Learn. Grow.
                </h2>
              </div>
              <Icon name="graduate" size={42} />
            </div>

            <div className="space-y-4">
              {[
                "Tourism knowledge",
                "Foreign language skills",
                "Destination discovery",
              ].map((item, index) => (
                <div
                  key={item}
                  className="flex items-center gap-4 rounded-xl bg-white/10 p-4"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#087F72] font-bold">
                    {index + 1}
                  </div>
                  <span className="font-medium">{item}</span>
                </div>
              ))}
            </div>

            <div className="mt-10 border-t border-white/20 pt-6">
              <p className="text-sm leading-6 text-slate-300">
                One platform. Multiple learning pathways. A world of
                opportunities.
              </p>
            </div>
          </div>
          <div className="absolute -bottom-4 -right-4 -z-10 h-32 w-32 rounded-full bg-[#D6A64F]/30 blur-2xl" />
        </div>
      </section>

      <section id="about" className="bg-white px-6 py-20">
        <div className="mx-auto max-w-4xl text-center">
          <p className="font-semibold uppercase tracking-widest text-[#087F72]">
            About LAKBAYORA
          </p>
          <h2 className="mt-4 text-3xl font-bold md:text-4xl">
            Education for a more connected world.
          </h2>
          <p className="mt-6 leading-8 text-slate-600">
            LAKBAYORA brings tourism education and comprehensive language
            learning together. It supports students and tourism professionals
            in developing knowledge and skills for a global environment.
          </p>
        </div>
      </section>

      <section id="academies" className="px-6 py-20">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <p className="font-semibold uppercase tracking-widest text-[#087F72]">
              Learning pathways
            </p>
            <h2 className="mt-3 text-3xl font-bold md:text-4xl">
              Explore our academies
            </h2>
            <p className="mt-4 text-slate-600">
              Develop practical knowledge and skills through structured learning.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {learningAreas.map((area) => {
              return (
                <article
                  id={area.id}
                  key={area.title}
                  className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-[#E5F5F1] text-[#087F72]">
                    <Icon name={area.icon} size={28} />
                  </div>

                  <h3 className="text-xl font-bold">{area.title}</h3>
                  <p className="mt-3 leading-7 text-slate-600">
                    {area.description}
                  </p>

                  <Link
                    href={
                      area.id === "tourism-academy"
                        ? "/tourism"
                        : area.id === "language-academy"
                          ? "/language"
                          : "/destinations"
                    }
                    className="mt-6 inline-flex items-center gap-2 font-semibold text-[#087F72]"
                  >
                    {area.id === "tourism-academy"
                      ? "Browse courses"
                      : area.id === "language-academy"
                        ? "Choose a language"
                        : "Explore destinations"}
                    <Icon name="arrow" size={16} />
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section id="features" className="bg-[#E5F5F1] px-6 py-16">
        <div className="mx-auto max-w-5xl text-center">
          <h2 className="text-3xl font-bold">
            Your journey starts with learning.
          </h2>
          <p className="mx-auto mt-4 max-w-2xl leading-7 text-slate-600">
            Study at your own pace, build your knowledge, and prepare for
            opportunities in tourism and beyond.
          </p>
        </div>
      </section>

      <footer className="bg-[#102A43] px-6 py-10 text-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 md:flex-row">
          <div>
            <p className="text-xl font-extrabold">
              LAKBAY<span className="text-[#D6A64F]">ORA</span>
            </p>
            <p className="mt-2 text-sm text-slate-300">
              Learn Beyond Borders. Grow Without Limits.
            </p>
          </div>
          <p className="text-sm text-slate-300">
            © 2026 LAKBAYORA. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}
