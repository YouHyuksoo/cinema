import { chapterAt } from './filmProgram';
import { ENVIRONMENT_TIMING } from './zoneEnvironment';

type Position = ReturnType<typeof chapterAt>;

function environmentPhase({ chapter, localTime }: Position): 'zones' | 'heatmap' | 'monitoring' | null {
  if (chapter.id !== 'wave') return null;
  if (localTime >= ENVIRONMENT_TIMING.monitoringStart) return 'monitoring';
  if (localTime >= ENVIRONMENT_TIMING.heatmapStart) return 'heatmap';
  return 'zones';
}

/** The screen observes scene boundaries. Only a visible time readout observes clock ticks. */
export function createFilmTimeline() {
  let position = chapterAt(0);
  let scene = { chapter: position.chapter, environmentPhase: environmentPhase(position) };
  let lastTick = -Infinity;
  const listeners = new Set<() => void>();
  return {
    getPosition: () => position,
    getScene: () => scene,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    // A seek or restart has no frame timestamp and must publish immediately.
    publish(next: Position, frameTime?: number) {
      const phase = environmentPhase(next);
      const crossedBoundary = scene.chapter !== next.chapter || scene.environmentPhase !== phase;
      if (!crossedBoundary && frameTime !== undefined && frameTime - lastTick < 180) return;
      if (!crossedBoundary && position.localTime === next.localTime) return;
      if (crossedBoundary) scene = { chapter: next.chapter, environmentPhase: phase };
      position = next;
      lastTick = frameTime ?? -Infinity;
      for (const listener of listeners) listener();
    },
  };
}
