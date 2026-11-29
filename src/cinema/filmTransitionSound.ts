import { CINEMA_BASE_PATH } from './cinemaApi';

let player: HTMLAudioElement | undefined;

/** The original three-tone sweep, rendered once so a click never has to initialize Web Audio. */
export function playFilmTransitionSound() {
  if (typeof Audio === 'undefined') return;
  player ??= new Audio(`${CINEMA_BASE_PATH}/cinema/transition-sweep.wav`);
  if (player.currentTime > 0) player.currentTime = 0;
  void player.play().catch(() => {});
}
