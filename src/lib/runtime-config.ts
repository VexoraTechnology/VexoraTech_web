export interface RuntimeFeatures {
  readonly newsletter: boolean;
  readonly web3forms: boolean;
}

const DEFAULT_FEATURES: RuntimeFeatures = {
  newsletter: false,
  web3forms: false,
};

/**
 * Reads non-secret boolean runtime feature flags injected by the server into `<meta name="vexora-features" ...>`.
 * Never carries API keys, endpoints, or secrets.
 */
export function getRuntimeFeatures(): RuntimeFeatures {
  if (typeof document === "undefined") return DEFAULT_FEATURES;
  const content = document.querySelector('meta[name="vexora-features"]')?.getAttribute("content");
  if (!content) return DEFAULT_FEATURES;
  const params = new URLSearchParams(content);
  return {
    newsletter: params.get("newsletter") === "1",
    web3forms: params.get("web3forms") === "1",
  };
}
