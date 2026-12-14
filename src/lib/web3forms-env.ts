// The browser's view of the Web3Forms setting. Kept apart from web3forms.ts because `import.meta.env` only exists inside Vite, and the
// Node server and tests load web3forms.ts directly.
import { parseAccessKey } from "./web3forms.ts";

const configured = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY;

/** The access key baked in when the site was built, or "" when email notification through Web3Forms is off. */
export const web3formsAccessKey = parseAccessKey(configured);

if (import.meta.env.DEV && !web3formsAccessKey && (configured ?? "").trim() !== "") {
  console.warn(
    "VITE_WEB3FORMS_ACCESS_KEY is set but does not look like a Web3Forms access key (letters and digits in groups of 8-4-4-4-12), so email notification through Web3Forms is off.",
  );
}
