import { $, component$, useSignal } from '@qwik.dev/core';

import ChevronLeft from 'lucide-icons-qwik/icons/ChevronLeft';
import ChevronRight from 'lucide-icons-qwik/icons/ChevronRight';

import { Projects } from './ProjectList';
import { projectScrollTarget } from './projectScroll';

export default component$(() => {
  const viewport = useSignal<HTMLDivElement>();
  const pending = useSignal<number>();
  const move = $((direction: 1 | -1) => {
    const list = viewport.value;
    if (!list) return;
    const [first, second] = list.querySelectorAll('article');
    if (!second) return;

    // Count rapid button presses from the destination of an unfinished scroll.
    const position = pending.value ?? list.scrollLeft;
    const target = projectScrollTarget(
      position,
      list.scrollWidth - list.clientWidth,
      second.offsetLeft - first.offsetLeft,
      direction
    );
    const wrap = direction * (target - position) < 0;
    pending.value = wrap ? undefined : target;
    list.scrollTo({ left: target, behavior: wrap ? 'instant' : 'auto' });
  });

  return (
    <section
      id="projects"
      aria-labelledby="projects-title"
      class="mx-auto mt-10 flex max-w-7xl flex-col items-center"
    >
      <div class="text-center">
        <h2 id="projects-title" class="mb-2 text-3xl font-bold text-gray-100">
          My Projects
        </h2>
        <p class="text-gray-400">
          Here are some of the projects I'm working on
        </p>
      </div>

      <div class="relative my-10 flex w-full px-8">
        {/* LEFT BUTTON */}
        <button
          class="group absolute left-2 z-20 h-full cursor-pointer md:left-0 [@media(scripting:none)]:hidden"
          type="button"
          aria-label="Previous project"
          aria-controls="project-list"
          onClick$={() => move(-1)}
        >
          <span class="lum-btn lum-grad-bg-gray-900/50 group-hover:lum-bg-gray-800 p-2 py-8 backdrop-blur-sm">
            <ChevronLeft size={48} class="h-6 w-6 md:h-12 md:w-12" />
          </span>
        </button>

        {/* RIGHT BUTTON */}
        <button
          class="group absolute right-2 z-20 h-full cursor-pointer md:right-0 [@media(scripting:none)]:hidden"
          type="button"
          aria-label="Next project"
          aria-controls="project-list"
          onClick$={() => move(1)}
        >
          <span class="lum-btn lum-grad-bg-gray-900/50 group-hover:lum-bg-gray-800 p-2 py-8 backdrop-blur-sm">
            <ChevronRight size={48} class="h-6 w-6 md:h-12 md:w-12" />
          </span>
        </button>

        {/* Fade edges */}
        <div class="rounded-lum pointer-events-none absolute left-8 z-10 h-full w-10 rounded-r-none bg-linear-to-r from-gray-950 to-transparent md:w-20" />
        <div class="rounded-lum pointer-events-none absolute right-8 z-10 h-full w-10 rounded-l-none bg-linear-to-l from-gray-950 to-transparent md:w-20" />

        {/* Background */}
        <div class="rounded-lum lum-grad-bg-gray-950 absolute inset-0 mx-8" />

        {/* Viewport */}
        <div
          id="project-list"
          ref={viewport}
          class="relative flex w-full snap-x snap-mandatory scroll-px-5 overflow-x-auto overscroll-x-contain p-5 motion-reduce:scroll-auto! md:scroll-px-10 md:p-10 [@media(scripting:enabled)]:[scrollbar-width:none]"
          onScrollEnd$={() => {
            pending.value = undefined;
          }}
        >
          {/* Scroll container */}
          <div class="flex gap-2 py-2 select-none">
            {Projects.map((project, i) => (
              <article
                key={`${project.title}-${i}`}
                onFocusIn$={(event, card) => {
                  if (
                    event.target instanceof Element &&
                    event.target.matches(':focus-visible')
                  ) {
                    // A tall card can straddle both edges while its links are below the viewport.
                    const tall = card.offsetHeight > window.innerHeight;
                    const target = tall ? event.target : card;
                    target.scrollIntoView({
                      block: tall ? 'center' : 'nearest',
                      inline: 'nearest',
                      behavior: 'instant',
                    });
                  }
                }}
                class="lum-card lum-grad-bg-gray-900/50 relative w-48 shrink-0 snap-start gap-4 p-4 md:w-64"
              >
                {project.showcase && (
                  <img
                    src={'/showcases/' + project.showcase}
                    width={2560}
                    height={1440}
                    alt={project.title + ' screenshot'}
                    class="rounded-lum-4 border-lum-border/20 h-30 border bg-linear-to-br from-gray-800/10 to-gray-700/10 md:h-42"
                  />
                )}
                {!project.showcase && (
                  <div class="rounded-lum-4 border-lum-border/20 h-30 w-full border bg-linear-to-br from-gray-800/10 to-gray-700/10 md:h-42" />
                )}

                <div class="flex items-center gap-2">
                  {typeof project.image === 'string' ? (
                    <img
                      src={project.image}
                      alt={`${project.title} Logo`}
                      class="h-6 w-6 md:min-h-12 md:min-w-12"
                      width={48}
                      height={48}
                    />
                  ) : (
                    project.image
                  )}
                  <h3 class="text-base font-bold text-gray-100 md:text-xl">
                    {project.title}
                  </h3>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                  {project.tags.map((Tag, j) => (
                    <Tag key={j} />
                  ))}
                </div>
                <p class="text-xs text-gray-400 md:text-base">
                  {project.description}
                </p>

                <div class="mt-auto flex gap-1 md:items-center">
                  {project.buttons.map((button, i) => {
                    const roundedClass =
                      i === 0
                        ? 'rounded-r-lg'
                        : i === project.buttons.length - 1
                          ? 'rounded-l-lg'
                          : 'rounded-lg';

                    return (
                      <a
                        key={i}
                        href={button.href}
                        target="_blank"
                        draggable={false}
                        class={{
                          'lum-btn rounded-lum-4 flex flex-1 flex-col items-center justify-center gap-2 fill-current p-2': true,
                          [project.btnClass]: true,
                          [roundedClass]: project.buttons.length !== 1,
                        }}
                        title={button.title}
                        aria-label={`${button.title} — ${project.title}`}
                      >
                        <button.icon size={24} />
                      </a>
                    );
                  })}
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
});
