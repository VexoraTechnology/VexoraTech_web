import "@fontsource-variable/inter";
import "@fontsource-variable/manrope";
import "@fontsource-variable/figtree";
import "@fontsource/caveat/500.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// Mounts the site in StrictMode (which double-invokes effects in development to surface cleanup bugs) and fails loudly
// without a root element. React replaces the loading mark that index.html puts inside #root.
const container = document.getElementById("root");
if (!container) throw new Error("Root element #root is missing from index.html");

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
