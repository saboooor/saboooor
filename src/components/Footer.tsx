import { component$ } from '@qwik.dev/core';
import Socials from './Socials';

export default component$(() => {
  return (
    <footer class="mt-24 flex flex-col items-center justify-evenly gap-8 bg-gray-950/50 px-4 py-8 text-center text-gray-400 md:flex-row md:text-left">
      <div class="flex flex-col items-center gap-2 md:items-start">
        <p>&copy; {new Date().getFullYear()} Saboor. All rights reserved.</p>
        <p class="text-sm">
          Proudly built with Qwik and Luminescent UI - my own UI library :)
        </p>
      </div>
      <div class="flex max-w-full flex-wrap items-center justify-center gap-2 md:items-end">
        <Socials class="rounded-lum-6" idPrefix="footer" />
      </div>
    </footer>
  );
});
