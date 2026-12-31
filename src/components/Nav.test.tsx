import { renderToString } from '@qwik.dev/core/server';
import { QwikRouterMockProvider } from '@qwik.dev/router';
import { expect, test } from 'vite-plus/test';
import { Nav } from './Nav';

test.each([
  ['/', '/'],
  ['/docs/arch-linux-installation/', '/docs'],
  ['/me/music/', '/me'],
])('main navigation starts with site links on %s', async (path, current) => {
  const { html } = await renderToString(
    <QwikRouterMockProvider url={`https://portfolio.test${path}`}>
      <body>
        <Nav />
      </body>
    </QwikRouterMockProvider>
  );
  const nav = html.match(/<nav\b[^>]*>[\s\S]*?<\/nav>/)?.[0] ?? '';
  expect(nav).toMatch(/^<nav\b[^>]*\binert\b/);
  const links = nav.match(/<a\b[^>]*>/g) ?? [];
  const siteLinks = links.slice(0, 3);
  expect(siteLinks.map((tag) => tag.match(/href="([^"]+)"/)?.[1])).toEqual([
    '/',
    '/docs',
    '/me',
  ]);
  const active = links.filter((tag) => tag.includes('aria-current="page"'));
  expect(active).toHaveLength(1);
  expect(active[0]).toContain(`href="${current}"`);
});
