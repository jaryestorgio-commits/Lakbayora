"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { TourismCategory, TourismCourse } from "@/lib/tourism/types";

export function TourismCatalog({
  categories,
  courses,
}: {
  categories: TourismCategory[];
  courses: TourismCourse[];
}) {
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const categoryNames = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  );

  const filteredCourses = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();

    return courses.filter((course) => {
      const matchesCategory =
        categoryId === "all" || course.category_id === categoryId;
      const text = [
        course.title,
        course.summary ?? "",
        course.description,
        course.level,
        course.category_id ? categoryNames.get(course.category_id) ?? "" : "",
      ]
        .join(" ")
        .toLocaleLowerCase();

      return matchesCategory && (!normalizedSearch || text.includes(normalizedSearch));
    });
  }, [categoryId, categoryNames, courses, search]);

  return (
    <div>
      <section className="rounded-3xl bg-[#102A43] px-6 py-10 text-white sm:px-10 sm:py-14">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#B9E6DC]">
          LAKBAYORA / Tourism Academy
        </p>
        <h1 className="mt-4 max-w-3xl text-3xl font-extrabold leading-tight sm:text-5xl">
          Tourism knowledge for meaningful journeys.
        </h1>
        <p className="mt-4 max-w-2xl leading-7 text-slate-200">
          Browse published courses in tourism, hospitality, and destination
          experiences. Enrolled learners can continue through course lessons.
        </p>
      </section>

      <section aria-label="Tourism courses" className="mt-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-[#087F72]">
              Course catalog
            </p>
            <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
              Explore tourism courses
            </h2>
          </div>
          <label className="w-full lg:max-w-sm">
            <span className="sr-only">Search tourism courses</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search courses"
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-[#087F72] focus:ring-2 focus:ring-[#087F72]/20"
            />
          </label>
        </div>

        <div
          aria-label="Filter by course category"
          className="mt-5 flex gap-2 overflow-x-auto pb-2"
        >
          <CategoryFilter
            active={categoryId === "all"}
            onClick={() => setCategoryId("all")}
          >
            All categories
          </CategoryFilter>
          {categories.map((category) => (
            <CategoryFilter
              key={category.id}
              active={categoryId === category.id}
              onClick={() => setCategoryId(category.id)}
            >
              {category.name}
            </CategoryFilter>
          ))}
        </div>

        {filteredCourses.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <h3 className="text-lg font-bold">
              {courses.length === 0
                ? "No published tourism courses yet"
                : "No courses match your filters"}
            </h3>
            <p className="mx-auto mt-2 max-w-xl leading-6 text-slate-600">
              {courses.length === 0
                ? "The catalog will show courses after real course content is added and published in Supabase."
                : "Try another search term or category. Course data is never filled with sample entries."}
            </p>
            {courses.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCategoryId("all");
                }}
                className="mt-5 rounded-lg border border-[#087F72] px-4 py-2 font-semibold text-[#087F72] hover:bg-[#E5F5F1]"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredCourses.map((course) => (
              <article
                key={course.id}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="flex flex-wrap gap-2">
                  {course.category_id && categoryNames.has(course.category_id) && (
                    <span className="rounded-full bg-[#E5F5F1] px-3 py-1 text-xs font-semibold text-[#087F72]">
                      {categoryNames.get(course.category_id)}
                    </span>
                  )}
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize text-slate-600">
                    {course.level.replaceAll("_", " ")}
                  </span>
                </div>
                <h3 className="mt-5 text-xl font-bold">{course.title}</h3>
                <p className="mt-3 flex-1 leading-7 text-slate-600">
                  {course.summary || course.description || "Course overview not provided."}
                </p>
                <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <span className="text-sm text-slate-500">
                    {course.estimated_minutes === null
                      ? "Duration not set"
                      : `${course.estimated_minutes} min`}
                  </span>
                  <Link
                    href={`/tourism/${course.slug}`}
                    className="inline-flex items-center gap-2 font-semibold text-[#087F72] hover:underline"
                  >
                    Course details
                    <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function CategoryFilter({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
        active
          ? "bg-[#087F72] text-white"
          : "border border-slate-300 bg-white text-slate-700 hover:border-[#087F72] hover:text-[#087F72]"
      }`}
    >
      {children}
    </button>
  );
}
