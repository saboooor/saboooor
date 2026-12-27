import {
  $,
  component$,
  useOnDocument,
  useOnWindow,
  useSignal,
} from '@qwik.dev/core';
import { useContent, useDocumentHead } from '@qwik.dev/router';
import AlertCircle from 'lucide-icons-qwik/icons/AlertCircle';
import Edit from 'lucide-icons-qwik/icons/Edit';
import Clock from 'lucide-icons-qwik/icons/Clock';
import User from 'lucide-icons-qwik/icons/User';

const formatDate = (value?: string) => {
  if (!value) return;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return;
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

export const OnThisPage = component$(({ source }: { source?: string }) => {
  const { headings } = useContent();
  const contentHeadings = headings?.filter((h) => h.level <= 3) || [];
  const { frontmatter, meta } = useDocumentHead();
  const created = formatDate(frontmatter.date_created as string | undefined);
  const updated = formatDate(frontmatter.last_updated as string | undefined);
  const author = meta.find((m) => m.name === 'author')?.content;
  const activeId = useSignal<string>();
  const updateActive = $(() => {
    const atEnd =
      window.scrollY + window.innerHeight >=
      document.documentElement.scrollHeight - 1;
    const fragment = atEnd ? window.location.hash.slice(1) : '';
    for (let i = contentHeadings.length - 1; i >= 0; i--) {
      const { id } = contentHeadings[i];
      const heading = document.getElementById(id);
      if (!heading) continue;
      const { top } = heading.getBoundingClientRect();
      // A linked heading near the end may not reach the sticky navigation.
      if (top <= 104 || (id === fragment && top < window.innerHeight)) {
        activeId.value = id;
        return;
      }
    }
    activeId.value = undefined;
  });
  useOnDocument('scroll', updateActive);
  useOnWindow('hashchange', updateActive);

  return (
    <aside
      aria-label="Page information"
      class="lum-card lum-grad-bg-gray-900/50 markdown fixed inset-y-24 right-12 z-40 hidden w-1/6 overflow-y-auto overscroll-contain px-4 py-4 wrap-break-word backdrop-blur-lg xl:flex"
    >
      {contentHeadings.length > 0 && (
        <>
          <h6 class="border-b border-gray-700 pb-3">On this page</h6>
          <div class="flex shrink-0 flex-col gap-2">
            {contentHeadings.map((h) => (
              <a
                key={h.id}
                href={`#${h.id}`}
                onClick$={(event, link) => {
                  // Qwik can update the URL without scrolling or firing hashchange.
                  if (
                    !event.metaKey &&
                    !event.ctrlKey &&
                    !event.shiftKey &&
                    !event.altKey
                  )
                    activeId.value = link.hash.slice(1);
                }}
                aria-current={activeId.value === h.id ? 'location' : undefined}
                class={{
                  'lum-btn lum-bg-transparent lum-btn-p-1 justify-start text-left whitespace-normal': true,
                  'text-lum-accent!': activeId.value === h.id,
                  'text-lg font-bold': h.level === 1,
                  'text-base font-medium': h.level === 2,
                  'text-sm': h.level >= 3,
                }}
              >
                {h.text}
              </a>
            ))}
          </div>
        </>
      )}

      <h6 class="border-b border-gray-700 py-3">More</h6>
      <div class="flex shrink-0 flex-col gap-2">
        {source && (
          <a
            class="lum-btn lum-bg-transparent justify-start whitespace-normal"
            href={`https://github.com/saboooor/saboooor/edit/qwik-v2/src/routes${source}`}
            rel="noopener"
            target="_blank"
          >
            <Edit size={20} class="shrink-0" />
            <span>Edit this Page</span>
          </a>
        )}
        <a
          class="lum-btn lum-bg-transparent justify-start whitespace-normal"
          href="https://github.com/saboooor/saboooor/issues/new/choose"
          rel="noopener"
          target="_blank"
        >
          <AlertCircle size={20} class="shrink-0" />
          <span>Create an issue</span>
        </a>
        {author && (
          <div class="text-lum-text-secondary flex items-center gap-2 text-sm">
            <User size={18} class="shrink-0" />
            <span>Created by {author}</span>
          </div>
        )}
        {created && (
          <div class="text-lum-text-secondary flex items-center gap-2 text-sm">
            <Clock size={18} class="shrink-0" />
            <span>
              Created
              <br />
              {created}
            </span>
          </div>
        )}
      </div>
      {updated && updated !== created && (
        <div class="text-lum-text-secondary flex items-center gap-2 text-sm">
          <Clock size={18} class="shrink-0" />
          <span>
            Last updated
            <br />
            {updated}
          </span>
        </div>
      )}
    </aside>
  );
});
