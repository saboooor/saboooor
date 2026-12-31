import { component$, Slot, useSignal } from '@qwik.dev/core';
import { server$ } from '@qwik.dev/router';
import Hand from 'lucide-icons-qwik/icons/Hand';
import { recordWave } from '~/util/waves';

const messages = [
  'hey pookie :3',
  'omg hiiiii :D',
  'hope you have a fantastic day! :)',
  'add me on discord @saboor. ;)',
  'you just made my day better! ^_^',
  'thanks for stopping by! <3',
  'feel free to reach out anytime! :D',
  'omg stawwwp *blushes* >///<',
];

const addWave = server$(function () {
  const env = this.platform.env as Env | undefined;
  return recordWave(env?.waves, this.cookie);
});

type WaveState =
  | 'idle'
  | 'sending'
  | 'error'
  | { count: number; message: string };

export default component$<{ personal?: boolean }>(({ personal }) => {
  const wave = useSignal<WaveState>('idle');
  const sent = typeof wave.value === 'object';

  return (
    <>
      <h1
        class={{
          'animate-in fade-in slide-in-from-top-5 flex items-center gap-2 text-xl font-bold duration-800 text-shadow-lg md:text-3xl': true,
          'text-shadow-black/50': personal,
        }}
      >
        <button
          type="button"
          class="lum-btn lum-bg-transparent p-1"
          onClick$={async () => {
            if (wave.value !== 'idle' && wave.value !== 'error') return;
            wave.value = 'sending';
            const count = await addWave().catch(() => null);
            wave.value =
              count == null
                ? 'error'
                : {
                    count,
                    message:
                      messages[Math.floor(Math.random() * messages.length)],
                  };
          }}
          aria-label="Wave hello to Saboor"
          aria-disabled={wave.value === 'sending' || sent}
          data-umami-event="wave"
        >
          <Hand
            size={32}
            class={sent ? 'w-8 rotate-25' : 'hand-wave w-8 rotate-25'}
          />
        </button>
        Hi, I'm Saboor. (aka sab)
      </h1>
      <p
        role="status"
        aria-atomic="true"
        class={{
          'text-lum-text-secondary text-sm text-shadow-lg': true,
          'sr-only': wave.value === 'idle',
        }}
      >
        {wave.value === 'sending' && 'Sending your wave…'}
        {wave.value === 'error' &&
          'Couldn’t send your wave. Press the hand to try again.'}
        {typeof wave.value === 'object' && (
          <>
            {wave.value.message}
            {wave.value.count > 2 && (
              <span class="pl-1 font-semibold">
                {wave.value.count} waves so far! 👋
              </span>
            )}
          </>
        )}
      </p>
      <Slot />
      {wave.value === 'idle' && (
        <span
          class={{
            'animate-in fade-in slide-in-from-top-5 text-xs transition-all duration-1700': true,
            'text-lum-border/30': personal,
            'text-lum-text-secondary/50': !personal,
          }}
        >
          psst.. click on the waving hand next to my name!
        </span>
      )}
    </>
  );
});
