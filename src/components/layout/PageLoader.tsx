// Shown while a page's code loads. It sits inside <main>, so the header and footer stay put and navigation never blanks the screen.
export default function PageLoader() {
  return (
    <div role="status" aria-live="polite" className="grid min-h-[70vh] place-items-center">
      <img src="/brand/vexora-logo-256.webp" alt="" width={64} height={64} className="pulse-gold size-16 rounded-2xl" />
      <span className="sr-only">Loading page</span>
    </div>
  );
}
