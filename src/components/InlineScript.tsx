'use client';

/**
 * Inline script that runs while the browser parses the server HTML.
 * On client renders it's marked text/plain, since React never executes it there (and warns).
 * See node_modules/next/dist/docs/app/guides/preventing-flash-before-hydration.md
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
