runFormatTest(
  {
    importMeta: import.meta,
    snippets: [
      "@defer (prefetch on timer(1s), viewport({threshold:[0,0.5,1]}), immediate) {} @placeholder {<div></div>}",
      "@defer (on viewport({threshold:[0,0.5,1]}), immediate) {} @placeholder {<div></div>}",
      '@defer (when label === "a;b"; prefetch on viewport({rootMargin:"trigger", "trigger":chart}); hydrate never) {}',
      "@defer (on viewport({trigger:chart}); prefetch on viewport({trigger})) {}",
      "@defer (on viewport({threshold:0.5}); on viewport({threshold:0.6})) {}",
      "@defer (hydrate on idle; prefetch on viewport({trigger:el,threshold:0.5}); on timer(1s); prefetch when ready) {}",
    ],
  },
  ["angular"],
  { printWidth: 30 },
);
