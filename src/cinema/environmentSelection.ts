import { DEFAULT_ENVIRONMENT_DATA, zoneEnvironmentState, type ZoneEnvironmentData, type ZoneEnvironmentState } from './zoneEnvironment';
import { environmentSceneObjects, pickEnvironmentZone } from './environmentSceneObjects';
import type { EnvironmentPoint } from './environmentLayout';
import { environmentMobileState } from './environmentMobileLayout';

/** Picks use the last painted frame, not the throttled React playback position. */
export function createEnvironmentSelection() {
  let selectedId: string | null = null;
  let frame: ZoneEnvironmentState | null = null;
  let lastData: ZoneEnvironmentData | undefined;
  let lastTime: number | null = null;
  return {
    get selectedId() { return selectedId; },
    update(time: number | null, data: ZoneEnvironmentData = DEFAULT_ENVIRONMENT_DATA) {
      if (frame && lastData === data && lastTime === time && selectedId === frame.manualSelectedId) return frame;
      lastData = data; lastTime = time;
      frame = time === null ? null : zoneEnvironmentState(time, data, selectedId);
      selectedId = frame?.manualSelectedId ?? null;
      return frame;
    },
    clear() { selectedId = null; frame = null; },
    select(id: string | null) {
      selectedId = frame && environmentSceneObjects(frame).some(object => object.id === id) ? id : null;
    },
    pick(point: EnvironmentPoint | null, portrait = false) {
      selectedId = frame && point ? pickEnvironmentZone(portrait ? environmentMobileState(frame) : frame, point)?.id ?? null : null;
    },
    step(direction: number) {
      const objects = frame ? environmentSceneObjects(frame).sort((a, b) => a.id.localeCompare(b.id)) : [];
      if (!objects.length) { selectedId = null; return; }
      const index = objects.findIndex(object => object.id === selectedId);
      selectedId = objects[(index < 0 ? direction > 0 ? 0 : objects.length - 1
        : (index + direction + objects.length) % objects.length)].id;
    },
  };
}
