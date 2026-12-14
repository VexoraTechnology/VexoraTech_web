import { useSearchParams } from "react-router";
import ProjectCard from "../components/cards/ProjectCard";
import CTASection from "../components/sections/CTASection";
import EmptyState from "../components/ui/EmptyState";
import PageHero from "../components/ui/PageHero";
import { homeContent, projectsPageContent } from "../config/content";
import { filterProjects, getPublicProjects, projectCategories } from "../config/projects";
import { cn } from "../lib/utils";

const FILTER_PARAM = "category";

export default function Projects() {
  const [params, setParams] = useSearchParams();
  const all = getPublicProjects();
  const requested = params.get(FILTER_PARAM);
  // Only a known category counts, so a stale or hand-edited address falls back to showing everything.
  const active = projectCategories.find((category) => category.id === requested)?.id ?? "";
  const visible = filterProjects(all, active);
  const { cta } = homeContent;

  const choose = (id: string) => {
    const next = new URLSearchParams(params);
    if (id) next.set(FILTER_PARAM, id);
    else next.delete(FILTER_PARAM);
    setParams(next, { replace: true });
  };

  const filters = [{ id: "", label: projectsPageContent.filterAll }, ...projectCategories];

  return (
    <>
      <PageHero eyebrow={projectsPageContent.eyebrow} heading={projectsPageContent.heading} text={projectsPageContent.text} />

      <section aria-label="Projects" className="pb-[clamp(4.5rem,9vw,8rem)]">
        <div className="container-page">
          <div role="group" aria-label="Filter projects by category" className="mb-12 flex flex-wrap gap-2.5">
            {filters.map((filter) => {
              const pressed = filter.id === active;
              return (
                <button
                  key={filter.id || "all"}
                  type="button"
                  aria-pressed={pressed}
                  onClick={() => choose(filter.id)}
                  className={cn(
                    "min-h-11 cursor-pointer rounded-full border px-4 text-[0.9375rem] font-medium transition-colors",
                    pressed
                      ? "border-gold bg-gold text-ink"
                      : "border-white/15 text-muted hover:border-gold/60 hover:text-fg",
                  )}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>

          <p role="status" className="sr-only">
            {visible.length === 1 ? "1 project shown" : `${visible.length} projects shown`}
          </p>

          {visible.length > 0 ? (
            <div className="grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
              {visible.map((project) => (
                <ProjectCard key={project.slug} project={project} />
              ))}
            </div>
          ) : (
            <EmptyState heading={projectsPageContent.emptyHeading} text={projectsPageContent.emptyText}>
              <button type="button" onClick={() => choose("")} className="btn btn-primary">
                {projectsPageContent.emptyAction}
              </button>
            </EmptyState>
          )}
        </div>
      </section>

      <div className="section-alt">
        <CTASection heading={cta.heading} text={cta.text} primary={cta.primary} secondary={cta.secondary} />
      </div>
    </>
  );
}
