import { principles } from "../../config/content";

/** The six approved principles as a typographic list: no cards and no numerals, because they are not a sequence. */
export default function PrincipleList() {
  return (
    <ul className="grid gap-x-16 border-b border-white/10 md:grid-cols-2">
      {principles.map((principle) => (
        <li key={principle.title} className="border-t border-white/10 py-7">
          <h3 className="h-card">{principle.title}</h3>
          <p className="copy mt-2">{principle.text}</p>
        </li>
      ))}
    </ul>
  );
}
