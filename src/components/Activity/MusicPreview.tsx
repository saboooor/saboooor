import {
  component$,
  useSignal,
  useStore,
  useVisibleTask$,
} from '@qwik.dev/core';
import { RangeInput } from '@luminescent/ui-qwik';
import Play from 'lucide-icons-qwik/icons/Play';
import Pause from 'lucide-icons-qwik/icons/Pause';
import Volume2 from 'lucide-icons-qwik/icons/Volume2';
import VolumeX from 'lucide-icons-qwik/icons/VolumeX';
import { findPreview } from './PreviewSearch';
import { connectPreview } from './PreviewPlayback';
import { convertTime } from './Lanyard';
import { squigglePath } from './ProgressWave';

const messages = {
  loading: 'Loading song preview…',
  missing: 'No preview available.',
  failed: 'Unable to load this preview.',
  unplayable: 'Unable to play this preview.',
};

type Preview =
  | { status: keyof typeof messages }
  | { status: 'ready'; url: string };

export default component$<{
  title: string;
  artist: string;
  showProgress?: boolean;
}>((props) => {
  const preview = useSignal<Preview>({ status: 'loading' });
  const retry = useSignal(0);
  const audio = useSignal<HTMLAudioElement>();
  const playback = useStore({ playing: false, volume: 100, fade: 1 });
  const elapsed = useSignal(0);
  const duration = useSignal(0);

  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(({ track, cleanup }) => {
    const player = track(() => audio.value);
    if (player) cleanup(connectPreview(player, playback));
  });

  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(({ track, cleanup }) => {
    const title = track(() => props.title);
    const artist = track(() => props.artist);
    track(() => retry.value);

    const controller = new AbortController();
    cleanup(() => {
      controller.abort();
      audio.value?.pause();
    });
    audio.value?.pause();
    preview.value = { status: 'loading' };
    playback.playing = false;
    elapsed.value = 0;
    duration.value = 0;
    void findPreview(title, artist, controller.signal).then(
      (url) => {
        if (!controller.signal.aborted)
          preview.value = url
            ? { status: 'ready', url }
            : { status: 'missing' };
      },
      () => {
        if (!controller.signal.aborted) preview.value = { status: 'failed' };
      }
    );
  });

  return (
    <div class="flex min-w-0 flex-col items-center gap-2">
      {preview.value.status === 'ready' ? (
        <>
          <audio
            key={preview.value.url}
            ref={audio}
            src={preview.value.url}
            volume={0}
            preload="none"
            class="hidden"
            aria-label="Song preview"
            onTimeUpdate$={(_, player) => {
              elapsed.value = player.currentTime;
            }}
            onLoadedMetadata$={(_, player) => {
              duration.value = Number.isFinite(player.duration)
                ? player.duration
                : 0;
            }}
            onError$={(_, player) => {
              if (player === audio.value && player.isConnected) {
                player.pause();
                preview.value = { status: 'unplayable' };
              }
            }}
          />
          {props.showProgress && (
            <div
              class="w-full pt-1"
              role="progressbar"
              aria-label="Preview progress"
              aria-valuemin={0}
              aria-valuemax={duration.value || 1}
              aria-valuenow={elapsed.value}
            >
              <div class="mb-1 flex h-3 items-center gap-1 overflow-hidden">
                <svg
                  aria-hidden="true"
                  class="h-3 shrink-0 overflow-hidden text-violet-300"
                  style={{
                    width: `${Math.min(100, Math.max(0, (elapsed.value / Math.max(1, duration.value)) * 100))}%`,
                  }}
                >
                  <path
                    class="activity-progress-wave"
                    d={squigglePath}
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    vector-effect="non-scaling-stroke"
                  />
                </svg>
                <div class="h-0.5 flex-1 rounded-full bg-white/20" />
              </div>
              <div class="mx-1 flex justify-between text-xs text-gray-400 tabular-nums">
                <span>{convertTime(elapsed.value * 1000)}</span>
                <span>{convertTime(duration.value * 1000)}</span>
              </div>
            </div>
          )}
          <div class="flex items-center gap-3">
            <button
              type="button"
              class="lum-btn lum-bg-violet-500/20 rounded-lum-4 shrink-0 p-2 text-violet-200"
              aria-label={playback.playing ? 'Pause preview' : 'Play preview'}
              onClick$={async () => {
                const player = audio.value;
                if (!player || document.hidden) return;
                if (!player.paused) player.pause();
                else {
                  try {
                    await player.play();
                  } catch (error) {
                    if (
                      error instanceof DOMException &&
                      error.name === 'AbortError'
                    )
                      return;
                    if (player === audio.value && player.isConnected)
                      preview.value = { status: 'unplayable' };
                  }
                }
              }}
            >
              {playback.playing ? <Pause size={18} /> : <Play size={18} />}
            </button>
            <span class="shrink-0 text-gray-300" aria-hidden="true">
              {playback.volume === 0 ? (
                <VolumeX size={16} />
              ) : (
                <Volume2 size={16} />
              )}
            </span>
            <RangeInput
              aria-label="Preview volume"
              aria-valuetext={`${playback.volume}%`}
              min={0}
              max={100}
              step={1}
              value={playback.volume}
              outerProps={{ class: 'w-24 sm:w-28' }}
              onInput$={(_, input) => {
                playback.volume = Number(input.value);
                if (audio.value)
                  audio.value.volume = (playback.volume / 100) * playback.fade;
              }}
            />
          </div>
        </>
      ) : (
        <>
          <p class="text-xs text-gray-400" role="status">
            {messages[preview.value.status]}
          </p>
          {(preview.value.status === 'failed' ||
            preview.value.status === 'unplayable') && (
            <button
              type="button"
              class="lum-btn lum-bg-violet-500/20 rounded-lum-4 p-2 text-xs text-violet-200"
              onClick$={() => {
                retry.value++;
              }}
            >
              Retry preview
            </button>
          )}
        </>
      )}
    </div>
  );
});
