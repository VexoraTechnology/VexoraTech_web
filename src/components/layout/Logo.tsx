import { Link } from "react-router";
import { company } from "../../config/company";

const [LEAD = company.name, ...REST] = company.name.split(" ");

/** The Vexora mark with the company name. The mark is decorative because the name beside it carries the meaning. */
export default function Logo({ className = "" }: { readonly className?: string }) {
  return (
    <Link to="/" aria-label={`${company.name} home`} className={`group inline-flex items-center gap-3 ${className}`}>
      <img
        src="/brand/vexora-logo-256.webp"
        alt=""
        width={36}
        height={36}
        className="size-9 rounded-[0.6rem] shadow-[0_0_0_1px_rgb(255_255_255/0.1)] transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
      />
      <span className="font-heading text-lg font-extrabold leading-none tracking-tight">
        {LEAD}
        {REST.length > 0 ? <span className="ml-1.5 font-semibold text-muted">{REST.join(" ")}</span> : null}
      </span>
    </Link>
  );
}
