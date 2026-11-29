'use client';

import { useSyncExternalStore } from 'react';
import { type PlaybackMode } from './filmProgram';
import type { FilmPlayback } from './useFilmPlayback';
import { FilmTextureControls } from './FilmTextureControls';
import { FilmChartControls } from './FilmChartControls';
import { FilmThemeControls } from './FilmThemeControls';
import { FilmCameraControls, type FilmCameraMode } from './FilmCameraControls';
import { FilmMachineControls } from './FilmMachineControls';
import { MACHINE_PRESENTATIONS } from './machinePresentation';
import { SelectField } from './FilmFields';
import { FilmCenterControls } from './FilmCenterControls';
import { MENU_LAYOUTS } from './filmMenuRing';
import { PERFORMANCE_MODES, performancePreference } from './filmPerformanceMode';
import styles from './film.module.css';
import { PLAYBACK_RATE_OPTIONS } from './playbackRates';

const PLAYBACK_MODES = [
  { value: 'sequence', label: '전체 연속' },
  { value: 'chapter', label: '현재 장면 반복' },
] as const satisfies readonly { value: PlaybackMode; label: string }[];

export function FilmControls({ player, camera }: { player: FilmPlayback; camera: FilmCameraMode }) {
  return <div className={styles.footer}><ThemeFields player={player}/><SceneFields player={player} camera={camera}/></div>;
}

export function FilmThemeSettings({ player }: { player: FilmPlayback }) {
  return <div className={styles.footer}><ThemeFields player={player}/></div>;
}

export function FilmSceneSettings({ player, camera }: { player: FilmPlayback; camera: FilmCameraMode }) {
  return <div className={styles.footer}><SceneFields player={player} camera={camera}/></div>;
}

function ThemeFields({ player }: { player: FilmPlayback }) {
  return <>
    <FilmThemeControls theme={player.theme} disabled={!player.ready} onChange={player.changeTheme} />
    <FilmCenterControls />
    <FilmTextureControls texture={player.texture} disabled={!player.ready}
      onStyleChange={player.changeTextureStyle} onIntensityChange={player.changeTextureIntensity} />
  </>;
}

/** Slow machines spend their frames on the corner instruments; this drops their continuous decoration. */
function PerformanceField() {
  const mode = useSyncExternalStore(performancePreference.subscribe, performancePreference.getSnapshot, performancePreference.getServerSnapshot);
  return <div className={styles.textureRow}>
    <SelectField label="성능 모드" value={mode} options={PERFORMANCE_MODES} onChange={performancePreference.set} />
    <span className={styles.textureDescription}>{mode === 'low' ? '모서리 터빈·구체의 상시 회전과 장식 효과를 끕니다'
      : mode === 'full' ? '기기 성능과 무관하게 모든 연출 효과를 유지합니다'
      : '기기 사양과 실제 프레임 부담을 보고 자동으로 정합니다'}</span>
  </div>;
}

function SeekControl({ player }: { player: FilmPlayback }) {
  const { timeline } = player;
  const { chapter, localTime } = useSyncExternalStore(timeline.subscribe, timeline.getPosition, timeline.getPosition);
  const title = chapter.id === 'machine' ? MACHINE_PRESENTATIONS[player.machineSubject].title : chapter.title;
  return <><div className={styles.chapterDetail}>
        <span>{title}</span>
        <span className={styles.time}>{localTime.toFixed(1)} / {chapter.duration}초</span>
      </div>
      <input className={styles.seek} type="range" min={0} max={chapter.duration} step={0.1} value={localTime}
        aria-label="현재 장면 재생 위치" aria-valuetext={`${title} ${localTime.toFixed(1)}초 / ${chapter.duration}초`}
        disabled={!player.ready} onChange={(event) => player.seek(Number(event.target.value))} /></>;
}

function SceneFields({ player, camera }: { player: FilmPlayback; camera: FilmCameraMode }) {
  const { chapter } = player.scene;
  return <>
      <FilmCameraControls camera={camera} />
      {!camera.preview && <SeekControl player={player} />}
      <div className={styles.textureRow}>
        <SelectField label="메뉴 펼침 방식" value={player.menuLayout ?? 'dock'} options={MENU_LAYOUTS} disabled={!player.ready} onChange={player.changeMenuLayout} />
        <span className={styles.textureDescription}>{(player.menuLayout ?? 'dock') === 'orbit' ? '구체가 화면 안쪽으로 나와 둘레에 장면 링을 펼칩니다' : '구체가 하단 3D 링으로 펼쳐집니다'}</span>
      </div>
      <PerformanceField />
      {!camera.preview && chapter.id === 'machine' && <FilmMachineControls subject={player.machineSubject}
        disabled={!player.ready} onChange={player.changeMachineSubject} />}
      {!camera.preview && chapter.id === 'pie' && (
        <FilmChartControls kind="pie" presentation={player.charts.pie} disabled={!player.ready}
          onChange={player.changeChartPresentation} />
      )}
      <div className={styles.controlRow}>
        <span className={styles.simulation}>연출 비교 · 시뮬레이션 데이터</span>
        <div className={styles.controls}>
          {!camera.preview && <SelectField label="재생 방식" value={player.mode} options={PLAYBACK_MODES} onChange={player.changeMode} />}
          <SelectField label="재생 속도" value={String(player.speed)} options={PLAYBACK_RATE_OPTIONS} onChange={value => player.changeSpeed(Number(value))} />
          <button disabled={!player.ready} onClick={player.togglePlay}>{player.playing ? '일시정지' : '재생'}</button>
          {!camera.preview && <button disabled={!player.ready} onClick={player.restart}>처음부터</button>}
        </div>
      </div>
  </>;
}
