import { globalLabels } from "../../config/content";
import { projectCategoryLabels, type Project } from "../../config/projects";
import AppLink from "../ui/AppLink";
import Icon from "../ui/Icon";
import StatusBadge from "../ui/StatusBadge";
import ProductPlate from "./ProductPlate";

// "F.R.I.D.A.Y. – The Trading Desk" is too long to set large on a plate, so only the part before the dash is used there.
function plateLabel(name: string): string {
  return name.split(/\s[–-]\s/)[0] ?? name;
}

/** A portfolio entry. The technology line appears only when verified technologies are listed, and the link only when a details page exists. */
export default function ProjectCard({ project }: { readonly project: Project }) {
  const heading = (
    <h2 className="h-card mt-3">
      {project.detailsUrl ? (
        <AppLink
          href={project.detailsUrl}
          aria-label={`${globalLabels.viewDetails}: ${project.name}`}
          className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-gold-light"
        >
          {project.name}
        </AppLink>
      ) : (
        project.name
      )}
    </h2>
  );

  return (
    <article className="group relative">
      <ProductPlate name={plateLabel(project.name)} image={project.image} className={project.detailsUrl ? "group-hover:border-gold/45" : undefined} />
      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
        <StatusBadge label={project.status} highlight={project.status === "Available"} />
        <span className="text-sm text-muted">{projectCategoryLabels[project.category]}</span>
      </div>
      {heading}
      <p className="copy mt-2 text-[0.95rem]">{project.description}</p>
      {project.technologies.length > 0 ? (
        <p className="mt-3 text-sm text-muted/90">
          <span className="sr-only">Technologies: </span>
          {project.technologies.join(", ")}
        </p>
      ) : null}
      {project.detailsUrl ? (
        <span aria-hidden="true" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-gold-light">
          {globalLabels.viewDetails}
          <Icon
            name="chevron"
            className="size-4 transition-transform duration-300 motion-reduce:transition-none hoverable:group-hover:translate-x-1"
          />
        </span>
      ) : null}
    </article>
  );
}
