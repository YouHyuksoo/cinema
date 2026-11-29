import { describe, expect, it, vi } from 'vitest';
import { createFilmTimeline } from '@/cinema/filmTimeline';
import { chapterAt, chapterStart } from '@/cinema/filmProgram';
import { ENVIRONMENT_TIMING } from '@/cinema/zoneEnvironment';

describe('film timeline subscriptions', () => {
  it('updates the readout while keeping the screen snapshot stable', () => {
    const timeline = createFilmTimeline();
    const scene = timeline.getScene();
    const listener = vi.fn();
    const unsubscribe = timeline.subscribe(listener);
    timeline.publish(chapterAt(1), 1000);
    timeline.publish(chapterAt(1.05), 1050);
    expect(timeline.getPosition().localTime).toBe(1);
    timeline.publish(chapterAt(1.25), 1250);
    expect(timeline.getPosition().localTime).toBe(1.25);
    expect(timeline.getScene()).toBe(scene);
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    timeline.publish(chapterAt(1.3));
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('publishes boundaries immediately in either direction, even within one readout tick', () => {
    const timeline = createFilmTimeline();
    const { heatmapStart, monitoringStart } = ENVIRONMENT_TIMING;
    timeline.publish(chapterAt(heatmapStart - .01), 1000);
    timeline.publish(chapterAt(heatmapStart), 1001);
    expect(timeline.getScene().environmentPhase).toBe('heatmap');
    timeline.publish(chapterAt(monitoringStart), 1002);
    expect(timeline.getScene().environmentPhase).toBe('monitoring');
    timeline.publish(chapterAt(chapterStart('space3d')), 1003);
    expect(timeline.getScene().chapter.id).toBe('space3d');
    timeline.publish(chapterAt(4));
    expect(timeline.getScene().environmentPhase).toBe('zones');
    expect(timeline.getPosition().localTime).toBe(4);
  });
});
