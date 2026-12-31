import { component$, Slot, useComputed$, useSignal } from '@qwik.dev/core';
import { routeLoader$, useLocation } from '@qwik.dev/router';
import { DocsSidebar } from '~/components/docs/SideBar';
import { Breadcrumbs } from '~/components/docs/Breadcrumbs';
import Contributors from '~/components/docs/Contributors';
import { OnThisPage } from '~/components/docs/ThisPage';
import { buildMenu, type SidebarState } from '~/components/docs';

type MDX = {
  title: string;
  description?: string;
  keywords?: string | string[];
  contributors?: string[];
  /** MM-DD-YYYY */
  date_created?: string;
  /** MM-DD-YYYY */
  last_updated?: string;
};

export type MarkdownItems = Record<string, MDX & { source?: string }>;

export const getMarkdownItems = async () => {
  const guides = import.meta.glob<{ frontmatter?: MDX }>(
    '/src/routes/docs/**/index.{md,mdx}'
  );
  const pages: MarkdownItems = {};
  await Promise.all(
    Object.entries(guides).map(async ([file, load]) => {
      const source = file.replace('/src/routes', '');
      if (source.startsWith('/docs/extras/')) return;
      const { frontmatter } = await load();
      if (!frontmatter) return;
      const path = source.replace(/index\.mdx?$/, '');
      pages[path] = {
        title: frontmatter.title,
        description: frontmatter.description,
        keywords: frontmatter.keywords,
        contributors: frontmatter.contributors,
        date_created: frontmatter.date_created,
        last_updated: frontmatter.last_updated,
        source,
      };
    })
  );
  return pages;
};

export const useMarkdownItems = routeLoader$(() => getMarkdownItems());

export default component$(() => {
  const sideMenuOpen = useSignal<SidebarState>(false);
  const pages = useMarkdownItems();
  const items = useComputed$(() => buildMenu(pages.value));
  const { url } = useLocation();
  const pathname = url.pathname.replace(/\/?$/, '/');
  const page = pages.value[pathname];

  return (
    <div class="min-h-dvh lg:pl-[calc(100%/6+3rem)] xl:pr-[calc(100%/6+3rem)]">
      <DocsSidebar
        key={pathname}
        sideMenuOpen={sideMenuOpen}
        items={items.value}
        pages={pages.value}
        pathname={pathname}
      />
      <Breadcrumbs
        key={pathname}
        sideMenuOpen={sideMenuOpen}
        items={items.value}
        pathname={pathname}
      />
      <main class="markdown mx-auto w-full max-w-4xl min-w-0 px-4 pt-24 pb-24 sm:px-6">
        <article class="docs-content min-w-0 wrap-break-word [&_h1]:scroll-mt-24! [&_h2]:scroll-mt-24! [&_h3]:scroll-mt-24! [&_h4]:scroll-mt-24! [&_pre]:max-w-full [&_pre]:overflow-x-auto">
          <h1 class="border-b border-gray-700 pb-4 text-center font-bold">
            {page?.title ?? 'Docs'}
          </h1>
          <Slot />
          <Contributors />
        </article>
      </main>
      <OnThisPage key={pathname} source={page?.source} />
    </div>
  );
});
