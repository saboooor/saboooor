import { $, component$, useOnDocument, useSignal } from '@qwik.dev/core';
import { Link, useLocation } from '@qwik.dev/router';
import Menu from 'lucide-icons-qwik/icons/Menu';
import Socials from './Socials';
import Balloon from 'lucide-icons-qwik/icons/Balloon';
import Book from 'lucide-icons-qwik/icons/Book';
import Home from 'lucide-icons-qwik/icons/Home';

export const Nav = component$(() => {
  const loc = useLocation();
  const opened = useSignal(false);
  const trigger = useSignal<HTMLButtonElement>();
  const menu = useSignal<HTMLElement>();

  useOnDocument(
    'click',
    $((event) => {
      if (!opened.value || !(event.target instanceof Element)) return;
      if (!event.target.closest('#site-menu') || event.target.closest('a')) {
        opened.value = false;
      }
    })
  );

  return (
    <div
      id="site-menu"
      onKeyDown$={(event) => {
        if (opened.value && event.key === 'Escape') {
          opened.value = false;
          trigger.value?.focus();
        }
      }}
      onFocusOut$={(event, element) => {
        if (
          event.relatedTarget instanceof Node &&
          !element.contains(event.relatedTarget)
        ) {
          opened.value = false;
        }
      }}
      class="fixed right-4 bottom-4 z-100 md:top-4 md:bottom-auto"
      style={{
        '--lum-border-radius': '1.2rem',
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-label={opened.value ? 'Close navigation' : 'Open navigation'}
        aria-expanded={opened.value}
        aria-controls="site-navigation"
        class="lum-btn lum-grad-bg-gray-900/50 mt-2 p-2 backdrop-blur-lg sm:p-4 md:mt-0"
        onClick$={() => {
          // A short window may have scrolled past all the site links.
          if (!opened.value)
            menu.value?.scrollTo({ top: 0, behavior: 'instant' });
          opened.value = !opened.value;
        }}
      >
        <Menu size={32} />
      </button>
      <nav
        ref={menu}
        id="site-navigation"
        aria-label="Main navigation"
        inert={!opened.value}
        class={{
          'absolute right-0 bottom-full flex max-h-[calc(100dvh-7rem)] flex-col gap-1 overflow-y-auto overscroll-contain transition-[opacity,translate] md:top-full md:bottom-auto md:mt-2': true,
          'pointer-events-none invisible translate-y-2 opacity-0 md:-translate-y-2':
            !opened.value,
        }}
      >
        <div class="lum-card lum-grad-bg-gray-900/50 flex shrink-0 gap-1 p-1 backdrop-blur-lg">
          <Link
            href="/"
            aria-current={loc.url.pathname === '/' ? 'page' : undefined}
            class={{
              'lum-btn lum-bg-transparent rounded-lum-1': true,
              'lum-grad-bg-lum-accent hover:lum-bg-lum-accent':
                loc.url.pathname === '/',
            }}
          >
            <Home size={18} />
            Home
          </Link>
          <Link
            href="/docs"
            aria-current={
              loc.url.pathname.startsWith('/docs') ? 'page' : undefined
            }
            class={{
              'lum-btn lum-bg-transparent rounded-lum-1': true,
              'lum-grad-bg-lum-accent hover:lum-bg-lum-accent':
                loc.url.pathname.startsWith('/docs'),
            }}
          >
            <Book size={18} />
            Docs
          </Link>
          <Link
            href="/me"
            aria-current={
              loc.url.pathname.startsWith('/me') ? 'page' : undefined
            }
            class={{
              'lum-btn lum-bg-transparent rounded-lum-1': true,
              'lum-grad-bg-lum-accent hover:lum-bg-lum-accent':
                loc.url.pathname.startsWith('/me'),
            }}
          >
            <Balloon size={18} />
            Personal
          </Link>
        </div>
        <div class="lum-card lum-grad-bg-gray-900/50 flex shrink-0 gap-1 p-1 backdrop-blur-lg">
          <Socials
            class="rounded-lum-1"
            addLabels="right"
            color
            size={18}
            idPrefix="nav"
          />
        </div>
      </nav>
    </div>
  );
});
