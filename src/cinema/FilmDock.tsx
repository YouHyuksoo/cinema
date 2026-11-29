import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode, type Ref, type RefObject } from 'react';
import { FilmControls } from './FilmControls';
import { FilmChapterMenu } from './FilmChapterMenu';
import type { FilmPlayback } from './useFilmPlayback';
import type { FilmCameraMode } from './FilmCameraControls';
import styles from './film.module.css';
import mobileStyles from './filmDock.module.css';
import { MACHINE_PRESENTATIONS } from './machinePresentation';
import type { FilmId } from './filmProgram';
import { playFilmTransitionSound } from './filmTransitionSound';

const dockIcon = (name: string, paths: ReactNode) => (
  <svg className={mobileStyles.actionIcon} data-dock-icon={name} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{paths}</svg>
);

function DockTime({ timeline }: Pick<FilmPlayback, 'timeline'>) {
  const { chapter, localTime } = useSyncExternalStore(timeline.subscribe, timeline.getPosition, timeline.getPosition);
  return <>{localTime.toFixed(1)} / {chapter.duration}초</>;
}

export interface FilmDockHandle { isOpen(): boolean; setOpen(open: boolean): void }

/** Keep menu-only renders inside the dock while exposing the same controls to voice and screen commands. */
export function FilmDockPanel({ player, camera, menuRef, mainRef }: {
  player: FilmPlayback; camera: FilmCameraMode; menuRef: Ref<FilmDockHandle>; mainRef: RefObject<HTMLElement | null>;
}) {
  const [open, setOpen] = useState(false);
  useImperativeHandle(menuRef, () => ({ isOpen: () => open, setOpen }), [open]);
  useLayoutEffect(() => {
    if (mainRef.current) mainRef.current.dataset.menuOpen = String(open);
  }, [mainRef, open]);
  return <FilmDock player={player} camera={camera} menuOpen={open} onMenuOpenChange={setOpen} />;
}

export function FilmDock({ player, camera, menuOpen, onMenuOpenChange }: {
  player: FilmPlayback; camera: FilmCameraMode; menuOpen: boolean; onMenuOpenChange: (open: boolean) => void;
}) {
  const [settingsOpen, setExpanded] = useState(false);
  const expanded = settingsOpen && !camera.preview;
  const settingsToggle = useRef<HTMLButtonElement>(null);
  const globeButton = useRef<HTMLButtonElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const previousMenuOpen = useRef(menuOpen);
  const focusWasInDock = useRef(false);
  const focusIntent = useRef<'globe' | 'front' | null>(null);
  const latest = useRef({ player, camera, onMenuOpenChange });
  latest.current = { player, camera, onMenuOpenChange };

  useEffect(() => {
    const changed = previousMenuOpen.current !== menuOpen;
    previousMenuOpen.current = menuOpen;
    if (!changed || menuOpen) return;
    const active = document.activeElement;
    const survivingOutsideFocus = active instanceof HTMLElement && active !== document.body && !dock.current?.contains(active);
    if (focusIntent.current === 'globe' || (!survivingOutsideFocus && focusWasInDock.current)) {
      globeButton.current?.focus({ preventScroll: true });
    }
    focusIntent.current = null;
  }, [menuOpen]);

  const collapseMenu = useCallback(() => {
    focusIntent.current = 'globe';
    setExpanded(false);
    latest.current.onMenuOpenChange(false);
  }, []);
  const expandMenu = useCallback(() => {
    focusIntent.current = 'front';
    setExpanded(false);
    playFilmTransitionSound();
    latest.current.onMenuOpenChange(true);
  }, []);
  const focusOpenedMenu = useCallback(() => {
    if (focusIntent.current !== 'front') return;
    const active = document.activeElement;
    const survivingOutsideFocus = active instanceof HTMLElement && active !== document.body && !dock.current?.contains(active);
    if (!survivingOutsideFocus) {
      dock.current?.querySelector<HTMLButtonElement>('[data-front="true"]')?.focus({ preventScroll: true });
    }
    focusIntent.current = null;
  }, []);
  const selectChapter = useCallback((id: FilmId) => {
    focusIntent.current = 'globe'; setExpanded(false);
    const current = latest.current;
    const fromPreview = current.camera.preview;
    current.camera.closePreview(); current.player.selectChapter(id, fromPreview); current.onMenuOpenChange(false);
  }, []);
  const { chapter } = player.scene;
  return (
    <div ref={dock} id="film-dock-panel" className={`${styles.filmDock} ${mobileStyles.dock}`} data-menu-open={menuOpen} data-menu-layout={player.menuLayout ?? 'dock'}
      onFocusCapture={() => { focusWasInDock.current = true; }}
      onBlurCapture={event => {
        if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) focusWasInDock.current = false;
      }}
      onKeyDown={(event) => {
      if (event.key === 'Escape' && expanded) {
        event.stopPropagation(); setExpanded(false); settingsToggle.current?.focus();
      } else if (event.key === 'Escape' && menuOpen) {
        event.stopPropagation(); collapseMenu();
      }
    }}>
      <div className={mobileStyles.panel} data-dock-actions="true" inert={!menuOpen} aria-hidden={!menuOpen}>
      <div id="film-dock-content" className={mobileStyles.content}>
      {expanded && !camera.preview && (
        <section className={styles.dockSettings} id="film-playback-settings" aria-label="연출 설정" data-dock-settings="true">
          <FilmControls player={player} camera={camera} />
        </section>
      )}
      {!expanded && camera.error && <p className={styles.cameraDockError} role="alert">{camera.error}</p>}
      <div className={styles.dockBar} data-dock-bar="true">
        <div className={styles.dockStatus} data-dock-status="true">
          <span className={styles.dockStatusLight} aria-hidden="true" />
          <span>{camera.preview ? 'HATCHERY 메인 메뉴' : chapter.id === 'machine' ? MACHINE_PRESENTATIONS[player.machineSubject].title : chapter.title}</span>
          <span className={styles.dockTime}>{camera.preview ? 'VOICE / CONTROL CENTER'
            : player.factory.manual && chapter.id === 'visor' ? '직접 탐색' : menuOpen && player.menuLayout !== 'orbit' && <DockTime timeline={player.timeline} />}</span>
        </div>
        <div className={styles.dockActions} data-dock-buttons="true">
          {!expanded && !camera.preview && <button type="button" className={styles.dockAction} disabled={!player.ready}
            aria-label={player.playing ? '일시정지' : '재생'} onClick={player.togglePlay}>
            {player.playing
              ? dockIcon('pause', <><path d="M8 5v14M16 5v14" /></>)
              : dockIcon('play', <path d="M8 5v14l12-7Z" />)}
            <span className={mobileStyles.actionLabel}>{player.playing ? '일시정지' : '재생'}</span>
          </button>}
          {!camera.preview && <button ref={settingsToggle} type="button" className={styles.dockAction}
            aria-label={expanded ? '설정 닫기' : '연출 설정'} aria-expanded={expanded} aria-controls="film-playback-settings"
            onClick={() => setExpanded(!expanded)}>
            {dockIcon('settings', <><path d="M5 7h14M5 12h14M5 17h14" /><circle cx="9" cy="7" r="1.6" fill="currentColor" /><circle cx="15" cy="12" r="1.6" fill="currentColor" /><circle cx="11" cy="17" r="1.6" fill="currentColor" /></>)}
            <span className={mobileStyles.actionLabel}>{expanded ? '설정 닫기' : '연출 설정'}</span>
          </button>}
        </div>
        {menuOpen && player.menuLayout !== 'orbit' && <button type="button" className={mobileStyles.closeMenu}
          aria-controls="film-dock-panel" aria-expanded={menuOpen} onClick={collapseMenu}>메뉴 닫기</button>}
      </div>
      </div>
      </div>
      <FilmChapterMenu active={camera.preview ? null : chapter.id} disabled={!player.ready} menuOpen={menuOpen} layout={player.menuLayout ?? 'dock'}
        onExpand={expandMenu} onCollapse={collapseMenu} globeButtonRef={globeButton} onOpened={focusOpenedMenu} onSelect={selectChapter} />
    </div>
  );
}
