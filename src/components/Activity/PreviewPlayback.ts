interface Playback {
  playing: boolean;
  volume: number;
  fade: number;
}

const active = new WeakMap<Document, HTMLAudioElement>();

export function pausePreview(page: Document) {
  const player = active.get(page);
  active.delete(page);
  player?.pause();
}

export function connectPreview(player: HTMLAudioElement, playback: Playback) {
  const page = player.ownerDocument;
  // A background lookup can finish after a different card has opened.
  const canPlay = () =>
    !page.hidden &&
    player.isConnected &&
    player.closest('dialog') === page.querySelector('dialog[open]');

  let frame: number | undefined;
  const stopFade = () => {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
  };
  const reset = () => {
    if (active.get(page) === player) active.delete(page);
    stopFade();
    playback.playing = false;
    playback.fade = 1;
    player.volume = playback.volume / 100;
  };
  const claim = () => {
    if (player.paused) return false;
    if (!canPlay()) {
      player.pause();
      return false;
    }
    if (active.get(page) !== player) {
      pausePreview(page);
      active.set(page, player);
    }
    playback.playing = true;
    return true;
  };
  const fadeIn = () => {
    if (!claim()) return;
    stopFade();
    playback.fade = 0;
    player.volume = 0;
    const start = performance.now();
    const step = (time: number) => {
      // The first frame can be timestamped before the playing event.
      const progress = Math.max(0, Math.min(1, (time - start) / 10000));
      playback.fade = progress;
      player.volume = (playback.volume / 100) * progress;
      if (progress < 1) frame = requestAnimationFrame(step);
      else frame = undefined;
    };
    frame = requestAnimationFrame(step);
  };
  const pauseWhenHidden = () => {
    if (page.hidden) player.pause();
  };

  player.volume = 0;
  player.addEventListener('play', claim);
  player.addEventListener('playing', fadeIn);
  player.addEventListener('pause', reset);
  player.addEventListener('ended', reset);
  page.addEventListener('visibilitychange', pauseWhenHidden);
  if (!player.paused) fadeIn();
  else if (canPlay()) {
    void player.play().catch(() => {
      // Browsers may require the visitor to use the Play button.
    });
  }
  return () => {
    page.removeEventListener('visibilitychange', pauseWhenHidden);
    player.removeEventListener('play', claim);
    player.removeEventListener('playing', fadeIn);
    player.removeEventListener('pause', reset);
    player.removeEventListener('ended', reset);
    player.pause();
    reset();
  };
}
