/// <reference types="node" />
// After the client and server builds, use Playwright Chromium or set CHROME_BIN.
// Run vp exec node scripts/check-projects.ts.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { chromium } from 'playwright';

// Render the actual home page without a server, bindings or external requests.
const origin = 'http://localhost';
const dist = resolve('dist');
globalThis.fetch = () => Promise.resolve(Response.json({ success: false }));
const worker = new URL('../server/entry.cloudflare-pages.js', import.meta.url);
const app = (await import(worker.href)) as {
  fetch(request: Request, env: object, context: object): Promise<Response>;
};
const home = await app.fetch(new Request(origin), {}, { waitUntil() {} });
assert.equal(home.status, 200);
const html = await home.text();

const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN,
  args: ['--host-resolver-rules=MAP * ~NOTFOUND', '--renderer-process-limit=2'],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  });
  await page.routeWebSocket(/.*/, () => {});
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === '/')
      return route.fulfill({ contentType: 'text/html', body: html });
    const file = join(dist, url.pathname);
    if (file.startsWith(dist + sep) && existsSync(file))
      return route.fulfill({ path: file });
    return route.abort();
  });
  await page.goto(origin);
  const jump = page.getByRole('link', { name: 'My Projects' });
  assert.equal(
    await jump.evaluate(
      (link) => getComputedStyle(link.parentElement!).animationName
    ),
    'none'
  );
  assert.equal(
    await page
      .locator('html')
      .evaluate((html) => getComputedStyle(html).scrollBehavior),
    'auto'
  );
  await jump.press('Enter');
  await page.waitForURL('**/#projects');

  const next = page.getByRole('button', { name: 'Next project' });
  for (const reducedMotion of ['reduce', 'no-preference'] as const) {
    await page.emulateMedia({ reducedMotion });
    for (const viewport of [
      { width: 568, height: 320 },
      { width: 812, height: 375 },
    ]) {
      await page.setViewportSize(viewport);
      await next.evaluate((button) =>
        button.scrollIntoView({ block: 'start', behavior: 'instant' })
      );
      await next.focus();
      await page.keyboard.press('Tab');
      await page.waitForFunction(
        () => {
          const link = document.activeElement;
          if (!link?.matches('#project-list a')) return false;
          const box = link.getBoundingClientRect();
          return (
            box.top >= 0 &&
            box.bottom <= innerHeight &&
            link.contains(
              document.elementFromPoint(
                box.x + box.width / 2,
                box.y + box.height / 2
              )
            )
          );
        },
        undefined,
        { timeout: 3000 }
      );
    }
  }
} finally {
  await browser.close();
}
// Qwik SSR leaves MessagePorts open in Node after rendering.
process.exit();
