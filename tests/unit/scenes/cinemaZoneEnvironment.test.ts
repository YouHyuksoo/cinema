import { describe, expect, it } from 'vitest';
import { DEFAULT_ENVIRONMENT_DATA, ENVIRONMENT_FILM_SECONDS, ENVIRONMENT_TIMING, environmentReadingStatus,
  environmentZoneStatus, zoneEnvironmentState } from '@/cinema/zoneEnvironment';
import { advanceFilm, chapterAt, FILM_CHAPTERS } from '@/cinema/filmProgram';
import { sensorReading } from '@/cinema/components/drawSensorInstrument';
import { environmentCardPoint, environmentFocusConnection, environmentHistoryLayout } from '@/cinema/environmentLayout';
import { filmViewportTransform } from '@/cinema/filmViewport';
import { drawWaveFilm } from '@/cinema/drawWaveFilm';
import { canvasFixture } from '../support/canvasFixture';

describe('ten-zone temperature and humidity scene', () => {
  it('uses the same finite physical scale for the number, segmented bars and management band', () => {
    const temp = sensorReading(24, { min: 20, max: 28 }, false);
    expect(temp.number).toBe('24.0'); expect(temp.fraction).toBe(.6);
    expect(temp.min).toBe(0); expect(temp.max).toBe(40);
    const humidity = sensorReading(64, { min: 40, max: 60 }, true);
    expect(humidity.fraction).toBe(.64); expect(humidity.status).toBe('outside');
    for (const value of [null, NaN, Infinity, -Infinity]) {
      const reading = sensorReading(value, { min: 20, max: 28 }, false);
      expect(reading.number).toBe('—'); expect(reading.fraction).toBe(0);
      expect(Number.isFinite(reading.min) && Number.isFinite(reading.max)).toBe(true);
    }
  });
  it('shows all ten snapshots and distinguishes temperature and humidity excursions', () => {
    const state = zoneEnvironmentState(4);
    expect(state.zones).toHaveLength(10);
    expect(new Set(state.zones.map(z => z.zone.id)).size).toBe(10);
    expect(state.normal).toBe(8); expect(state.outside).toBe(2); expect(state.missing).toBe(0);
    expect(environmentReadingStatus(state.zones[5].zone.temperature, { min: 20, max: 28 })).toBe('outside');
    expect(environmentReadingStatus(state.zones[7].zone.humidity, { min: 40, max: 60 }, true)).toBe('outside');
  });

  it('visits ten level stations, then slides them into two aligned history columns', () => {
    for (let index = 0; index < 10; index++) {
      const focused = zoneEnvironmentState(2.5 + index * 1.9 + .9);
      expect(focused.selected?.index).toBe(index);
      expect(focused.focus).toBe(1);
      const station = focused.zones[index], base = station.project({ x: 0, y: 0, z: 0 });
      expect(station.anchor.scale / base.scale).toBe(1);
      expect(station.anchor.scale / base.scale).toBeLessThanOrEqual(1.07);
      expect(Math.abs(station.anchor.x - base.x)).toBeLessThanOrEqual(2);
      expect(Math.abs(station.anchor.y - base.y)).toBeLessThanOrEqual(5);
      expect(focused.zones.filter(z => z.focus > 0)).toHaveLength(1);
      expect(focused.focusOpacity).toBe(1);
      expect(focused.zones.every(z => z.cardOpacity === 1 && z.chartReveal === 0)).toBe(true);
      expect(focused.heatmapReveal).toBe(0);
    }
    for (const time of [0, 2, 21.5, 22, 32, 38]) {
      const state = zoneEnvironmentState(time);
      expect(state.selected).toBeUndefined();
      expect(state.zones.every(z => z.focus === 0)).toBe(true);
    }
    const unfolded = zoneEnvironmentState(32);
    expect(unfolded.zones.filter(z => z.band === 'top')).toHaveLength(5);
    expect(unfolded.zones.filter(z => z.band === 'bottom')).toHaveLength(5);
    for (const item of unfolded.zones) {
      expect(item.anchor.x).toBe(item.index < 5 ? 180 : 1100);
      expect(item.anchor.y).toBe(190 + item.index % 5 * 102);
      expect(item.tilt).toBe(0);
      expect(Math.abs(item.anchor.scale - 1)).toBeLessThanOrEqual(.004);
      expect(Math.abs(item.anchor.depth)).toBeLessThanOrEqual(4);
      expect(item.chartReveal).toBe(1);
    }
    expect(zoneEnvironmentState(ENVIRONMENT_FILM_SECONDS).zones.every(z => z.cardOpacity === 1 && z.chartReveal === 1)).toBe(true);
    expect(zoneEnvironmentState(ENVIRONMENT_FILM_SECONDS).reveal).toBe(1);
  });

  it('never classifies unavailable readings or impossible humidity as normal', () => {
    for (const value of [null, NaN, Infinity, -Infinity]) {
      expect(environmentReadingStatus(value, { min: 20, max: 28 })).toBe('missing');
    }
    for (const value of [-.01, 100.01]) {
      expect(environmentReadingStatus(value, { min: 0, max: 100 }, true)).toBe('missing');
    }
    expect(environmentReadingStatus(20, { min: 20, max: 28 })).toBe('normal');
    expect(environmentReadingStatus(28, { min: 20, max: 28 })).toBe('normal');
    expect(environmentReadingStatus(20, { min: 28, max: 20 })).toBe('missing');
    expect(environmentZoneStatus({ ...DEFAULT_ENVIRONMENT_DATA.zones[0], humidity: null })).toBe('missing');
  });

  it('uses supplied snapshots and thresholds without fabricated animation values', () => {
    const custom = Object.freeze({ title: '실제 전달 형식',
      zones: Object.freeze([Object.freeze({ ...DEFAULT_ENVIRONMENT_DATA.zones[0],
        temperature: 31, temperatureRange: { min: 30, max: 32 }, humidity: null })]) });
    for (const time of [4, 15, 30, 42, 7, 4]) {
      const state = zoneEnvironmentState(time, custom);
      expect(state.zones[0].zone.temperature).toBe(31);
      expect(state.zones[0].zone.humidity).toBeNull();
      expect(state.missing).toBe(1);
    }
    const empty = zoneEnvironmentState(10, { title: '', zones: [] });
    expect(empty.zones).toEqual([]); expect(empty.selected).toBeUndefined();
    expect(zoneEnvironmentState(NaN).elapsed).toBe(0);
    const a = zoneEnvironmentState(8), b = zoneEnvironmentState(8);
    expect(a.zones.map(z => z.anchor)).toEqual(b.zones.map(z => z.anchor));
  });

  it('keeps the small stations inside the viewport and leaves the central readout area clear', () => {
    for (let time = 0; time <= ENVIRONMENT_FILM_SECONDS; time += .05) {
      for (const { anchor, side } of zoneEnvironmentState(time).zones) {
        expect(anchor.x - 88 * anchor.scale).toBeGreaterThan(72);
        expect(anchor.x + 88 * anchor.scale).toBeLessThan(1208);
        expect(anchor.y - 48 * anchor.scale).toBeGreaterThan(126);
        expect(anchor.y + 55 * anchor.scale).toBeLessThan(655);
        if (side === 'left') expect(anchor.x + 84).toBeLessThan(420);
        else expect(anchor.x - 84).toBeGreaterThan(860);
      }
    }
  });

  it('reproduces the same cards, history curves and heatmap phases after reverse seeking', () => {
    const snapshot = (time: number) => {
      const state = zoneEnvironmentState(time);
      return { zones: state.zones.map(({ anchor, cardOpacity, chartReveal, history }) => ({ anchor, cardOpacity, chartReveal, history })),
        historyPhase: state.historyPhase, heatmapReveal: state.heatmapReveal, reveal: state.reveal };
    };
    const charts = snapshot(30), heatmap = snapshot(42);
    for (const time of [0, 30, 42, 51, 5, 42, 30]) {
      if (time === 30) expect(snapshot(time)).toEqual(charts);
      else if (time === 42) expect(snapshot(time)).toEqual(heatmap);
      else snapshot(time);
    }
  });

  it('keeps all ten card reading areas separate during focus and graph transitions', () => {
    for (let time = 0; time <= ENVIRONMENT_TIMING.heatmapFull; time += .1) {
      const items = zoneEnvironmentState(time).zones;
      for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
        const a = items[i].anchor, b = items[j].anchor;
        const separatedX = Math.abs(a.x - b.x) >= 73 * (a.scale + b.scale);
        const separatedY = Math.abs(a.y - b.y) >= 30 * (a.scale + b.scale);
        expect(separatedX || separatedY, `ZONE ${i + 1}/${j + 1} at ${time.toFixed(3)}`).toBe(true);
      }
    }
  });

  it('keeps the ten history plots between their fixed cards without overlapping other plots', () => {
    for (let time = ENVIRONMENT_TIMING.chartsStart; time <= ENVIRONMENT_TIMING.heatmapStart + .5; time += .2) {
      const visible = zoneEnvironmentState(time).zones.filter(item => item.chartReveal > 0);
      const plots = visible.map(item => ({ item, plot: environmentHistoryLayout(item) }));
      for (const { item, plot } of plots) {
        expect(plot.x - 26).toBeGreaterThan(72);
        expect(plot.x + plot.width).toBeLessThan(1208);
        if (item.side === 'left') expect(plot.x - 26).toBeGreaterThan(environmentCardPoint(item, 84, 0).x);
        else expect(plot.x + plot.width).toBeLessThan(environmentCardPoint(item, -84, 0).x);
      }
      for (let i = 0; i < plots.length; i++) for (let j = i + 1; j < plots.length; j++) {
        const a = plots[i].plot, b = plots[j].plot;
        const separatedX = a.x + a.width < b.x - 26 || b.x + b.width < a.x - 26;
        const separatedY = a.top + a.height + 18 < b.top - 20 || b.top + b.height + 18 < a.top - 20;
        expect(separatedX || separatedY).toBe(true);
      }
    }
  });

  it('connects each selected station toward the central instrument without crossing the other card band', () => {
    for (let index = 0; index < 10; index++) {
      const state = zoneEnvironmentState(2.5 + index * 1.9 + .9);
      const path = environmentFocusConnection(state);
      expect(path).toHaveLength(4);
      const start = path[0], end = path.at(-1)!;
      expect(end.x).toBeGreaterThan(222); expect(end.x).toBeLessThan(1058);
      if (index < 5) expect(start.x).toBeLessThan(end.x);
      else expect(start.x).toBeGreaterThan(end.x);
      expect(path.every(point => point.x >= Math.min(start.x, end.x) && point.x <= Math.max(start.x, end.x))).toBe(true);
    }
    expect(environmentFocusConnection(zoneEnvironmentState(30))).toEqual([]);
  });

  it('finishes histories before the sensor-space heatmap is fully revealed', () => {
    const readings = zoneEnvironmentState(ENVIRONMENT_TIMING.tourEnd);
    expect(readings.zones.every(z => z.chartReveal === 0 && z.cardOpacity === 1)).toBe(true);
    expect(readings.heatmapReveal).toBe(0);
    const charts = zoneEnvironmentState(30);
    expect(charts.historyPhase).toBe(1);
    expect(charts.zones.every(z => z.chartReveal === 1 && z.cardOpacity === 1)).toBe(true);
    expect(charts.heatmapReveal).toBe(0);
    const transition = zoneEnvironmentState(36);
    expect(transition.zones.every(z => z.chartReveal === 0 && z.cardOpacity === 0)).toBe(true);
    expect(transition.historyPhase).toBe(0);
    expect(transition.heatmapReveal).toBeGreaterThan(0);
    expect(transition.heatmapReveal).toBeLessThan(1);
    const heatmap = zoneEnvironmentState(ENVIRONMENT_TIMING.heatmapFull);
    expect(heatmap.historyPhase).toBe(0);
    expect(heatmap.zones.every(z => z.chartReveal === 0 && z.cardOpacity === 0)).toBe(true);
    expect(heatmap.heatmapReveal).toBe(1);
    expect(zoneEnvironmentState(ENVIRONMENT_TIMING.heatmapOut + .5).heatmapReveal).toBeCloseTo(.5);
    expect(zoneEnvironmentState(ENVIRONMENT_FILM_SECONDS).heatmapReveal).toBe(0);
  });

  it('holds the monitoring board in chapter mode and continues to the next chapter in sequence mode', () => {
    expect(FILM_CHAPTERS[0]).toMatchObject({ id: 'wave', title: '온습도 모니터링', duration: ENVIRONMENT_FILM_SECONDS, previewAt: 30 });
    expect(chapterAt(ENVIRONMENT_FILM_SECONDS - .001).chapter.id).toBe('wave');
    expect(chapterAt(ENVIRONMENT_FILM_SECONDS).chapter.id).toBe('gears');
    const held = advanceFilm(89, 200, 'chapter');
    expect(chapterAt(held)).toMatchObject({ chapter: { id: 'wave' }, localTime: ENVIRONMENT_TIMING.monitoringStart });
    expect(advanceFilm(held, 3600, 'chapter')).toBe(held);
    const next = advanceFilm(ENVIRONMENT_FILM_SECONDS - .1, .2, 'sequence');
    expect(chapterAt(next).chapter.id).toBe('gears');
    expect(chapterAt(next).localTime).toBeCloseTo(.1);
    const changed = { ...DEFAULT_ENVIRONMENT_DATA, zones: DEFAULT_ENVIRONMENT_DATA.zones.map(z => ({ ...z, temperature: 27.5 })) };
    const live = zoneEnvironmentState(ENVIRONMENT_TIMING.monitoringStart, changed);
    expect(live.monitoring).toBe(true);
    expect(live.zones.every(z => z.zone.temperature === 27.5 && z.cardOpacity === 1 && z.chartReveal === 1)).toBe(true);
    expect(live.heatmapReveal).toBe(0);
    const canvas = canvasFixture();
    drawWaveFilm(canvas.ctx, 1280, 720, ENVIRONMENT_TIMING.monitoringStart, undefined, undefined, changed);
    const labels = canvas.texts.filter(t => t.opacity > 0).map(t => t.value);
    // The SMT WebGL overlay owns this interval; the underlying canvas only paints its backdrop.
    expect(labels).toEqual([]);
    expect(canvas.fills).toMatchObject([{ fillStyle: '#07101a' }]);
    const { scale, offsetX, offsetY } = filmViewportTransform(1280, 720);
    const [x, y, width, height] = canvas.fills[0].rect;
    expect(x * scale + offsetX).toBeCloseTo(0); expect(y * scale + offsetY).toBeCloseTo(0);
    expect(width * scale).toBeCloseTo(1280); expect(height * scale).toBeCloseTo(720);
    const six = zoneEnvironmentState(90, { ...changed, zones: changed.zones.slice(0, 6) }, changed.zones[5].id);
    expect(six.zones.filter(z => z.side === 'left')).toHaveLength(3);
    expect(six.zones.filter(z => z.side === 'right')).toHaveLength(3);
    expect(six.manualSelectedId).toBe(changed.zones[5].id);
    expect(six.zones.every(z => z.tilt === 0 && z.anchor.scale === 1)).toBe(true);
  });
  // 세로 경로는 가로의 drawCornerField 를 거치지 않아 배경을 채우는 코드가 없었다 — 캔버스가 프레임마다
  // 초기화되지 않으니 질감 패스(블룸 screen 합성·그레인)가 반투명하게 덧칠한 결과가 누적돼 1초 안에
  // 화면이 하얗게 탈색됐다. 물리 픽셀 전체를 덮는 불투명 채움이 첫 칠로 들어가는지 고정한다.
  it('paints an opaque backdrop over every physical pixel before the portrait composition', () => {
    const portrait = canvasFixture();
    drawWaveFilm(portrait.ctx, 780, 1688, 10);
    const first = portrait.fills[0];
    expect(first.fillStyle).toBe('#040b10');
    expect(first.rect).toEqual([0, 0, 780, 1688]);
    expect(first.globalAlpha).toBe(1);
    expect(first.globalCompositeOperation).toBe('source-over');

    // 가로는 drawCornerField 가 이미 채우고 있었다 — 이 수정이 가로 프레임을 바꾸지 않았는지 같이 고정한다.
    const landscape = canvasFixture();
    drawWaveFilm(landscape.ctx, 1280, 720, 10);
    const opening = landscape.fills[0];
    expect(opening.fillStyle).toBe('#040b10');
    expect(opening.globalAlpha).toBe(1);
  });
});
