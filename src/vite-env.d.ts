/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_NEWSLETTER_ENDPOINT?: string;
  readonly VITE_WEB3FORMS_ACCESS_KEY?: string;
}

// Self-hosted font packages are CSS only and ship no type declarations; importing them is a side-effect import.
declare module "@fontsource-variable/*";
declare module "@fontsource/*";
