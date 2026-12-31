import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test';
import { connectPreview, pausePreview } from './PreviewPlayback';

const page = Object.assign(new EventTarget(), {
  hidden: false,
  modal: null as object | null,
  querySelector() {
    return this.modal;
  },
});

function setup(dialog: object | null = null) {
  const state = { playing: false, volume: 80, fade: 1 };
  const player = Object.assign(new EventTarget(), {
    ownerDocument: page,
    isConnected: true,
    volume: 1,
    paused: true,
    closest: () => dialog,
    play() {
      this.paused = false;
      player.dispatchEvent(new Event('play'));
      if (!this.paused) player.dispatchEvent(new Event('playing'));
      return Promise.resolve();
    },
    pause() {
      if (this.paused) return;
      this.paused = true;
      player.dispatchEvent(new Event('pause'));
    },
  });
  const dispose = connectPreview(player as unknown as HTMLAudioElement, state);
  return { player, state, dispose };
}

let frame: FrameRequestCallback;
beforeEach(() => {
  page.hidden = false;
  page.modal = null;
  vi.spyOn(performance, 'now').mockReturnValue(100);
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frame = callback;
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('keeps volume in range when a frame starts before playback', () => {
  const { player, state, dispose } = setup();
  frame(96);
  expect(player.volume).toBe(0);
  frame(5100);
  expect(player.volume).toBeCloseTo(0.4);
  state.volume = 30;
  frame(10400);
  expect(player.volume).toBeCloseTo(0.3);
  dispose();
  expect(player.paused).toBe(true);
});

it('gives the open dialog exclusive playback even if a background lookup finishes late', async () => {
  const featured = setup();
  expect(featured.state.playing).toBe(true);
  page.modal = {};
  pausePreview(page as unknown as Document);
  expect(featured.player.paused).toBe(true);
  const expanded = setup(page.modal);
  const late = setup();
  expect(late.player.paused).toBe(true);
  await featured.player.play();
  expect(featured.player.paused).toBe(true);
  expect(expanded.state.playing).toBe(true);
  expanded.dispose();
  page.modal = null;
  expect(featured.player.paused).toBe(true);
  await featured.player.play();
  expect(featured.state.playing).toBe(true);
  featured.dispose();
  late.dispose();
});

it('stops previous previews and cancels fades when hidden or unmounted', () => {
  const first = setup();
  const second = setup();
  expect(first.state.playing).toBe(false);
  expect(second.state.playing).toBe(true);
  page.hidden = true;
  page.dispatchEvent(new Event('visibilitychange'));
  expect(second.player.paused).toBe(true);
  expect(second.state.playing).toBe(false);
  expect(cancelAnimationFrame).toHaveBeenCalled();
  first.dispose();
  second.dispose();
});
