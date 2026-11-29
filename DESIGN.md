# CINEMA 시각 시스템

## 온습도 마지막 고정 모니터링 (2026-09-20)

- 온습도 글래스 카드 폭은 104~138px로 축소하고 10개 위치를 표시한다. 수신 센서가 10개 미만이면 남는 자리는 비활성 미연결 슬롯으로 표시하며 데이터/관리범위/이력을 생성하지 않는다. 실센서의 이름과 값을 우선한다.

- 센서 카드는 배경이 비치는 청색 투명 글래스(얇은 밝은 테두리/정적 반사 그라디언트)로 표현한다. 글자 그림자로 판독성을 보완하고 이탈은 앰버 테두리를 유지한다. 성능상 backdrop-filter 및 반복 반사 애니메이션은 사용하지 않는다.

- 90초부터 EnvironmentFloorMonitor를 표시한다. 앞선 연출과 정지 시점, 기존 센서 polling은 유지한다. 마지막 공간은 AI 시안에서 모든 예시 UI/수치를 제거한 정적 이미지이며 WebGL을 실행하지 않는다.
- 배경 public/cinema/environment-factory.png 위 DOM 센서 카드를 배치한다. 설치 위치는 예시임을 명시하고 숫자는 sceneData.environment만 사용한다. 기본 시연 데이터는 별도 표시. 결측값은 —, 없는 이력은 이력 없음. 센서 선택 시 기존 timestamp 기반 24시간 온도 이력 표시, 결측 구간은 연결하지 않는다.
- 작은 화면은 같은 배경 아래 2열 센서 목록으로 재배치한다. 키보드 선택/포커스와 reduced motion 지원. 새 프레임 루프 없음.
- 영향: SignalFilm → EnvironmentFloorMonitor / environmentFloorMonitor.module.css → 기존 sceneData.environment / temperatureHistory. 별도 /cinema/studio는 실제 Three.js 시제품으로 유지하며 마지막 모니터링에서 import하지 않는다.
- 2026-09-21: 공장 이미지의 센서 카드는 설비 환경 태그로 표시한다. 카드에는 실제 구역명·센서 ID·온도·습도·상태만 사용하고, 별도 설비 ID는 만들지 않는다. 카드 하단에서 이미지 속 설치점까지 꺾인 연결선을 그리며 정보상자는 반투명 글래스 톤을 유지한다. 미연결 슬롯은 같은 연결 구조를 쓰되 값은 `—`로 표시한다. 영향 경로: EnvironmentFloorMonitor.tsx → environmentFloorMonitor.module.css → cinemaFloorMonitor.test.ts.
- 배경 제작: 내장 imagegen 편집, 원 시안 구조/재질 보존, 모든 UI/문자/차트/센서 핀 제거 프롬프트. 배포용 자산은 public/cinema에 보관한다.

### 2026-09-21 대체: 35초부터 SMT 4라인 3D 공간

- 위 "90초부터 정적 이미지, WebGL을 실행하지 않는다"는 규정을 대체한다. 35초(`ENVIRONMENT_TIMING.heatmapStart`)부터 장면 끝까지 실제 WebGL 3D 공간을 띄우고, 그 바닥에 온도 히트맵을 그린다. `EnvironmentFloorMonitor`는 더 이상 마운트하지 않으며 컴포넌트 파일은 남겨 둔다. `/cinema/studio` 시제품은 제거했고 그 렌더 파이프라인(OrbitControls·PMREM·dispose·경과시간 보간)은 `FactoryExplorer3D.tsx`가 이어받았다.
- 공간은 76×44m 바닥에 4개 평행 라인이며 라인마다 58m 8공정(Loader → Printer → SPI → Mounter ×2 → Reflow → AOI → ICT)이다. 설비마다 시그널 타워·조작 모니터·유리창·컨베이어를 둔다. 원본은 `artifacts/smt-4line-space/scene.html` 시안이고 형상을 임의로 바꾸지 않는다.
- 히트맵은 사각 타일이 아니라 **연속 색번짐**이다. 바닥 전체를 덮는 한 장의 CanvasTexture(256×148, Linear 필터)에 픽셀마다 `environmentTemperatureAt`(거리 가중 보간)으로 온도를 구하고 `environmentTemperatureColor`로 칠한다. 색 규칙은 2D 히트맵과 같은 단일 소스를 쓰며 여기서 새 스케일을 만들지 않는다. 바닥색과 섞고 불투명도를 낮춰 흰 설비가 묻히지 않게 한다. 데이터가 바뀌면 캔버스만 다시 그리고 `needsUpdate`만 세운다 — 텍스처·재질을 새로 만들지 않는다.
- `three.js Color.setStyle()`은 `environmentTemperatureColor`가 돌려주는 CSS4 공백 hsl 문법을 파싱하지 못해 흰색에 머문다. `smtLineModel.ts`의 `threeHslStyle()`로 변환해 넘긴다. 색 규칙 파일은 고치지 않는다.
- 자동 연출은 두 가지이며 **동시에 돌지 않는다.** 진입하면 고온 구역 순회가 먼저 돌고(온도 높은 순, 구역당 4.8초 — 1.4초 진입·2.2초 판독·1.2초 후퇴; 순서와 타이밍은 `environmentHeatmapProjection.ts`의 것을 그대로 쓴다), 순회가 끝나면 15도 위에서 천천히 공전하는 자동 회전으로 이어진다. 버튼으로 시작한 순회도 같은 흐름을 탄다. 사용자가 드래그·휠로 조작하면 둘 다 멈춘다. 상태는 `autoDriveRef` 하나가 소유하고 버튼 표시(`aria-pressed`)도 그 단일 상태만 본다 — 독립 상태 두 개로 판정하면 전환 구간에 어느 것도 눌리지 않은 것처럼 보인다.
- 자동 연출은 **자체 시계**로 돈다. 필름 재생 여부에 묶으면, 연출 시작이 필름을 멈추는 순간 자기 자신도 얼어붙는다.
- 좌측 패널은 제목을 잡아 드래그로 옮긴다. 장면 메뉴 구체와 같은 규약을 쓴다(포인터 캡처, 7px 짧은 클릭 판정, 창 크기 변경 시 기본 위치 복귀, `pointermove`마다 레이아웃을 읽지 않고 rAF로 프레임당 한 번 반영). 패널·안내창은 `backdrop-filter` 없이 낮은 불투명도·얇은 밝은 테두리·정적 반사로 유리감을 낸다(공통 규정). 조작 안내는 상단 재생 컨트롤 왼쪽에 두되 폭을 고정값으로 추측하지 않고 `ResizeObserver`로 실측해 맞춘다.
- 세로 화면도 같은 3D를 쓴다. `drawWaveFilm`의 세로 판정이 35초 판정보다 앞서면 세로에서 옛 2D로 빠지므로 순서를 지킨다(`waveFilmMode(width, height, elapsed)`). 35초 이전 세로 배치는 그대로다. 저사양(`data-film-perf=low`)에서는 그림자맵 2048→1024, 픽셀비율 1.75→1로 낮춘다. 히트맵 캔버스 해상도는 비주기 비용이라 낮추지 않는다.
- 영향 경로: `smtLine/smtLineModel.ts`(형상·재질·히트맵 텍스처) / `smtLine/smtHotspotTour.ts`(순회 스케줄) / `smtLine/smtPanelDrag.ts`(클램프·짧은 클릭) → `SmtLineExplorer.tsx` / `smtLineExplorer.module.css` → `SignalFilm.tsx`; `drawWaveFilm.ts`(세로·35초 분기) → `components/drawEnvironmentMobile.ts`. 검증: `cinemaSmtLineModel.test.ts`, `cinemaEnvironmentMobile.test.ts`.
- 렌더 루프 안의 타이밍·조건 결함은 이 프로젝트 vitest(node, jsdom 없음)로 재현되지 않는다. 순수 함수로 뽑을 수 있는 부분만 테스트하고, 나머지는 실제 화면 확인으로 검증한다.

### 2026-09-21: 필름 마지막 장면 — 조작 가능한 공장 3D

- 필름 맨 끝에 `space3d` 장면을 둔다(45초). 방 10개·벽·통로·문·설비를 갖춘 공장을 조감도로 보여주고, 드래그 회전·휠 확대·"내부 진입"으로 통로 1인칭 시점 전환을 제공한다. 온습도의 SMT 공간과는 별개 모델이다.
- 시점 전환 보간은 **경과 시간 기반**이다. 프레임당 고정 비율로 하면 필름 렌더와 화면을 나눠 쓰는 동안 전환이 몇 초씩 늘어진다. `OrbitControls.maxPolarAngle`은 목표 시점의 극각보다 커야 한다 — 작으면 카메라가 매 프레임 되밀려 목적지에 닿지 못한다.
- 사용자가 조작을 시작하면 필름 시계를 멈춰 화면이 저절로 넘어가지 않게 한다.
- 영향 경로: `stage/factoryLayout.ts` / `stage/factoryModel.ts` → `FactoryExplorer3D.tsx` / `factoryExplorer3d.module.css` → `SignalFilm.tsx`, `filmProgram.ts`(장면 등록) / `drawSignalFilm.ts`(배경만 채우는 렌더러) / `FilmChapterIcon.tsx`. 검증: `cinemaFactoryExplorer3d.test.ts`, `cinemaFactoryModel.test.ts`, `cinemaGallery.test.ts`.

## 렌더링 구조

- 재생 시각은 도크의 시간 표시와 재생 위치 슬라이더에서 구독한다. `filmTimeline.ts`는 장면 변경과 온습도의 35초·90초 경계에서 화면을 즉시 갱신한다. 온습도 차트는 같은 피드 스냅샷의 정렬된 24시간 이력을 재사용한다.
- 공장 및 SMT 3D가 필름 전체를 덮으면 `useFilmPlayback`은 시계를 진행하고 뒤쪽 2D 그리기를 쉰다. `FactoryExplorer3D`와 `SmtLineExplorer`는 카메라 조작·시점 전환·자동 순회·크기 변경·데이터 갱신에 맞춰 그린다. 고정 조명과 설비의 그림자맵은 첫 프레임에서 계산한다.

- 렌더러는 세 층이며 WebGL/Three.js는 쓰지 않는다(2026-09-08 구체 설계, 2026-09-10 재확인). (1) Canvas 2D + 자체 원근 투영: 모든 장면·리액터·비행 연출. (2) CSS 3D 변환: 메뉴 큐브·구체·HUD 프레임·자이로처럼 접근성 트리와 포커스가 필요한 입체 위젯. (3) SVG/React DOM: 아이콘·게이지·텍스트. 카메라가 거의 고정된 얕은 원근이므로 Canvas 2D가 충분하며, 자유 카메라·조명·재질이 필요해지기 전에는 엔진을 추가하지 않는다.

- 원근 투영은 네 계열만 쓴다. 새 장면은 이 중 하나를 고르고 새 공식을 만들지 않는다. (a) `holoSpace.ts createHoloProjection`: 객체 중심 홀로그램, yaw → pitch 회전, 근접 클램프 12%. 에너지·SPC·투명 설비·PCB·공정망·레이더·ZONE·CCTV. (b) `filmLens.ts createLensProjection`: 화면 고정 평면, pitch → yaw → roll 회전, `lens/(lens+depth)`. 코너 정보판·코너 코어·음성 리액터. `lensScale`은 큐브 비행·포커스 확대도 같이 쓴다. (c) `inspectionSpace.ts InspectionCamera`: 월드 좌표 자유 카메라 + near 클리핑. SMT 공장·검사실·온습도 히트맵 비행. (d) `filmFocus.ts focusProjection`: 2D 접근 확대. 차트·콘솔·스캔 판독. `glassPieGeometry`(tilt 단일 카메라)와 `raceCar.raceProject`(고정 사선 아핀)는 장면 전용 예외다. 회전 순서가 다르므로 계열을 바꾸면 픽셀이 바뀐다. 검증: cinemaFilmLens.test.ts(리팩터 전 골든 값), cinemaFilmFingerprint.test.ts.

- 연속 프레임 루프는 `filmMotion.ts`를 쓴다: `createFrameLoop`(start/stop, tick 안에서 stop 가능), `watchReducedMotion`(현재값 + change 구독), `watchPageVisibility`, `fitCanvasToBox`(DPR 상한 2, 크기 변경 시만 재설정). 숨김 탭에서 무엇을 할지는 컴포넌트가 정한다: 헤딩·카메라·파동은 정지 후 복귀 시 재개, 스캐너·리액터 장난은 취소, 드리프트 스크롤은 프레임마다 검사. 큐브·구체 메뉴(수요 기반 스케줄러), useFilmPlayback(시킹·배속 장면 시계), 음성 훅(장치 수명)은 이 헬퍼 대상이 아니다. 영향: JarvisHeading / JarvisCamera / ScannerTeslaEffect / ReactorMenuPrank / JarvisWave / useDriftScroll → filmMotion.ts. 검증: cinemaFilmMotion.test.ts.
- 유휴 비용 규칙(2026-09-10): 화면이 바뀌지 않으면 그리지 않는다. (1) 필름 캔버스는 `filmFrameGate.ts`의 프레임 키(시계·캔버스 크기·도크 inset·테마·질감·차트·설비 대상·공장/CCTV 조작·ZONE 선택·장면 데이터)가 같으면 장면·질감 패스를 건너뛴다. 수동 CCTV 탐색만 벽시계라 항상 그린다. (2) 메인 배경(별 필드)에는 질감 블룸(320×180 복사+blur)을 걸지 않는다(`createFilmTextureRenderer`의 `{ bloom: false }`). (3) 접힌 구체는 morphing 중에만 getBoundingClientRect를 읽고, 궤도 CSS 변수는 값이 바뀔 때만 발행하며, 구체 래스터만 0.5° 스냅(`sphereSpinAngle`)하고 면 타일은 매 프레임 연속 각도로 돈다. 4px 부유는 CSS `globeFloat`이다. (4) 운영자 카메라 대기 실루엣은 한 번만 그리고 영상이 켜졌을 때만 루프를 돈다. 드리프트 스크롤은 정지 조건(일시정지·호버·초점·숨김·수동 입력·오버플로 없음)에서 루프를 끄고 pointerleave·focusout·수동 타임아웃·탭 복귀·동작 줄이기 해제·1초 재검사로 깨우며, 멈춘 동안 손 스크롤은 scroll 이벤트로 패널 자세를 갱신한다. (5) 비행·방전 중 색·라벨·상세는 상태별로 한 번만 읽는다(getComputedStyle·title 파싱을 프레임마다 하지 않는다). (6) 리액터 후면은 정점 풀을 프레임당 한 번 투영하고 면은 인덱스로 참조하며, 앞을 볼 때 본체 원판에 가려지는 면은 칠하지 않는다. (7) 관리 큐브 4px 부유는 CSS `cubeFloat`(터빈과 같은 방식)이고, 스트립 위치는 ResizeObserver·resize로만 읽으며, RAF는 쇼케이스 회전·섞기·비행 중에만 돈다(쇼케이스 대기는 setTimeout, 방전은 MutationObserver). 숨김 탭은 브라우저가 RAF를 주지 않으므로 비용이 없고, visibilitychange 처리는 복귀 시 시간 점프 방지와 연출 취소 용도다. 영향: useFilmPlayback.ts → filmFrameGate.ts / filmTexture.ts; useFilmMenuGlobe.ts → filmMenuGlobe.ts / filmMenuGlobe.module.css; FilmMenuCubeView.tsx → filmMenuCube.module.css; JarvisCamera.tsx / useDriftScroll.ts; ScannerTeslaEffect.tsx / ReactorMenuPrank.tsx; reactorRearGeometry.ts → voiceReactorGeometry.ts. 검증: cinemaFilmFrameGate / cinemaFilmTextureBloom / cinemaMenuGlobeIdle / cinemaIdleLoops / cinemaMenuCubeMarkup / cinemaScannerFlightLook / cinemaReactorRearPool tests.

## 공통 원칙

- 제품 표시 이름은 `HATCHERY`다. 화면·접근성 라벨·브라우저 제목·로고·시작 음성·로컬 및 AI 자기소개에 동일하게 적용한다. 기존 `Jarvis*` 파일/심볼과 `jarvis` 저장 설정 키는 호환성을 위해 유지한다. 이름 변경 영향 경로: src/app/layout.tsx → SignalFilm.tsx / FilmDock.tsx / JarvisMain.tsx / JarvisIdentity.tsx / JarvisIgnition.tsx / JarvisDialogue.tsx → jarvisStartupSound.ts / jarvisAudio.ts / jarvisCommands.ts / useJarvisLocalVoice.ts → src/server/cinema/openai.ts.

- 화면 문구는 지표명·수치·단위·기준·상태·데이터 출처·조작 안내만 사용한다. 광고 카피, 비유적 제목, 숫자·차트·카메라가 움직이는 방식을 설명하는 상하단 자막은 넣지 않는다. 장면 메뉴명은 유지하고 설정은 장면명, 접근성 설명은 표시 데이터 항목을 짧게 나열한다.

- 하나의 Canvas 2D 장면과 시간축에서 선의 형태를 연속 변형하고, 정보 연결선은 같은 형태에서 뻗어 나온다.

- 장면의 페이드·합성 상태는 프레임 밖으로 전달하지 않는다. drawTransparentMachineFilm.ts의 주석선은 자체 save/restore로 감싸고, drawSignalFilm.ts는 매 프레임 alpha 1·source-over·필터/그림자 없음으로 시작한 뒤 호출자 상태를 복원한다. 장면 전환 암전과 하단 표기도 객체의 투명도와 독립적으로 그린다. 투명 설비 종료의 alpha가 다음 장면 배경을 지우지 못하게 해 filmTexture.ts의 유리 반사·bloom이 누적되던 문제를 방지한다. 검증 경로: tests/unit/scenes/cinemaFrameState.test.ts의 실제 장면 전환·페이드·그리기 상태 회귀 검사.

- 포커스 연출은 대상 탐색 → 깊이 방향 접근/zoom in → 정보 판독 → 후퇴/zoom out → 전체 흐름 복귀를 기본으로 한다. 색·선의 강조만으로 포커스를 대신하지 않으며, 장면 암전 전에 축소와 복귀가 실제로 보여야 한다. 평면 장면에도 전경과 배경의 깊이 차이를 둔다. 예외로 온습도 중앙 계기는 사용자 요청에 따라 고정 크기의 원형 링 조립·외곽 회전·센서 연결 교대로 포커스를 표현하고, 마지막에 투명해지며 그래프에 자리를 넘긴다.

- 초점의 공용 경로는 filmFocus.ts의 focusEnvelope(접근·유지·복귀 시간) → focusProjection(전진 깊이의 원근 투영) → 부품 및 연결점 투영이다. 자체 타이머 없이 장면 시간을 사용해 정지·역방향 탐색·배속에서 같은 좌표를 복원한다. 전체 화면에 일괄 배율을 적용하지 않고 대상의 깊이를 바꾸며 제목과 주변 광학 계기는 화면 좌표를 유지한다.

- 연출 화면을 클릭하거나 터치하면 일시정지하고 다시 누르면 같은 위치에서 이어서 재생한다. SignalFilm.tsx의 Canvas 위 투명 버튼이 기존 togglePlay를 공유하며 모든 장면·질감·초점이 함께 멈춘다. 키보드 초점이 있는 화면 버튼의 Enter/Space도 같은 동작이다. FilmDock은 별도 형제 영역이므로 메뉴·설정·슬라이더 조작으로 화면 재생 상태가 중복 변경되지 않는다.

- 렌더 루프 성능 규칙: (1) 장면 수학 헬퍼(clamp·mix·smoothstep·pad2)는 filmMath.ts, 텍스트 절단은 filmDrawing.ts `fitText`(이진 탐색+캐시)를 쓰고 파일마다 복사하지 않는다. (2) 프레임마다 같은 인수로 만드는 그라디언트는 컨텍스트·테마 키로 캐시한다(drawJarvisBackdrop.ts, drawPieChart.ts 벽면은 단위 그라디언트+transform). (3) 오프스크린 버퍼는 실제 사용 영역만 clear한다(drawProjectedFilmSurface.ts). (4) 기본 cyan 테마는 filmThemeCanvas.ts가 Proxy 없이 원본 컨텍스트를 돌려준다. (5) useFilmPlayback.ts는 미리보기 중이거나 0.1초 단위 위치가 같으면 React에 position을 publish하지 않는다. 검증: tests/unit/scenes/cinemaFilmFingerprint.test.ts가 16개 장면 × 3시점의 draw-call 지문을 고정한다. 순수 리팩터는 지문이 그대로여야 하고, 의도한 시각/성능 변경만 스냅샷을 갱신한다.

- 재사용 영향 경로: 데이터 필드·규칙 변경은 각 데이터 모듈과 그 전용 테스트를 먼저 수정하고, 그리기 부품과 장면 내 라벨/단위/연결점에 반영한다. 새 장면 선택 항목은 filmProgram.ts → drawSignalFilm.ts → FilmChapterIcon.tsx / FilmChapterMenu.tsx에 함께 등록한다. 갤러리 테스트는 16개 ID·모든 장면 경계·538초 루프를 검사한다. 각 장면의 조회·회전·접근·복귀는 공용 시간만 사용하므로 0.25~4배속·정지·탐색이 같은 위치를 재현한다.

## 테마 · 질감 · 전체 화면

- 화면 질감에 물속(underwater)·우주(space)를 추가한다. 수중 빛줄기/물결/기포와 두 깊이의 별/성운은 코드로 생성하며 작은 Canvas 레이어를 최초 선택 시 캐시한다. 기존 재생 시간과 질감 강도를 사용해 일시정지·시킹에도 결정적이며, 별/물의 고유 색상은 HUD 테마와 독립적이다. 화면을 왜곡하거나 HTML 글자 위를 덮지 않는 저강도 배경/장면 합성이다. 추가 프레임 루프·네트워크 이미지 없음. 영향: filmTexture.ts → filmAmbientTexture.ts / FilmTextureControls.tsx. 검증: cinemaAmbientTexture.test.ts 및 브라우저 질감 전환.

- 색상 테마에 흰색(white, #f5f5f5)을 제공한다. 어두운 배경 위 중립적인 흰색 HUD 강조선/그래픽을 사용하고 경고색 #ffc168은 유지한다. 기존 테마 목록 기반 UI와 Canvas 색상 변환을 재사용한다. 영향: filmThemes.ts → FilmThemeControls.tsx / SignalFilm.tsx / filmThemeCanvas.ts. 검증: cinemaThemeCanvas.test.ts.

- 기본 테마는 배경 #040b10과 cyan/amber 계열이며 초점과 문장을 순차적으로 드러낸다. 정보 콘솔은 요청된 박스형 창을 사용하되, 외곽선이 그려진 뒤 제목·라벨·값이 순차적으로 찍히며 회전 부품과 연결선으로 이어진다.

- 모든 장면은 페이지 전체를 채우는 하나의 Canvas에서 배경·공간·정보를 함께 그린다. 외곽 여백, 16:9 화면 틀, 질감의 사각 테두리를 두지 않는다. 객체의 1280×720 논리 구성은 가로·세로에 같은 배율을 적용해 기어·숫자·차트가 찌그러지지 않게 하고, 배경과 조명은 논리 구성 밖의 실제 화면 끝까지 이어진다. 기존 HUD 위젯의 깊이 규칙은 이 실험의 선 좌표 변형에 적용하지 않는다.

- 색상 테마는 연출 설정에서 시안 / 에메랄드 / 블루 / 앰버 / 로즈를 선택한다. 색상 견본·이름·선택 체크를 함께 표시한다. 기본 시안은 원래 Canvas 색을 보존하고, 나머지 테마는 배경·객체·문자·차트·질감·하단 메뉴를 함께 바꾼다. 경고는 기본적으로 앰버를 유지하며 앰버 테마에서는 붉은색으로 구분한다. 색 변경은 재생 위치·정지·배속·차트 형태를 바꾸지 않고 장면 이동·재시작에도 유지된다. 새로고침하면 기본 시안으로 돌아온다.

- 테마 영향 경로: filmThemes.ts(5개 테마와 기본·경고색) → FilmThemeControls.tsx(선택) → useFilmPlayback.ts(상태와 장면 공용 시계) → filmThemeCanvas.ts(Canvas 색·그라디언트 변환) 및 filmTexture.ts(테마별 재질 캐시). SignalFilm.tsx의 CSS 변수는 같은 테마를 하단 메뉴·설정·초점 테두리에 전달한다. 색상 어댑터는 플레이어별로 생성하고 Canvas 전역 프로토타입은 변경하지 않는다. 질감 Canvas는 테마별 최초 사용 시 한 번 생성해 재사용한다.

- 화면 질감은 없음 / 유리 / 필름 / 홀로그램을 선택하고 강도를 0~100%로 조절한다. 기본은 유리 55%. 모든 장면에 동일하게 적용하며 없음 또는 0%에서는 원래 렌더링을 그대로 표시한다. 장면 선택·배속·처음부터 재생 시 설정을 유지하고 일시정지 상태에서도 질감을 바꿔 같은 장면을 비교할 수 있다. 새로고침 시 기본값으로 돌아온다.

- 질감 영향 경로: FilmTextureControls.tsx(선택·강도) → useFilmPlayback.ts(설정 상태와 공통 재생 시간) → filmTexture.ts(Canvas 최종 합성). 전용 렌더러는 화면 전체의 유리 반사·필름 입자·홀로그램 결을 표현하며, 설비 개별 면의 물리 기반 재질은 적용하지 않는다. 생성한 패턴과 작은 합성용 Canvas를 재사용하고 질감 움직임도 공용 시계를 따른다.

- 질감 세로 화면 예외(2026-09-21, Round 8): filmTexture.ts의 물리 픽셀 스케일(`width/1280`, `height/720`을 x/y에 따로 적용)과 블룸 중간 표면(320×180 고정)은 16:9 근처 화면비를 전제한다. 가로:세로 비가 0.85 미만(세로/좁은 화면, `environmentMobileLayout.ts`의 `isEnvironmentPortrait`와 같은 기준)이면 x/y 스케일이 크게 달라져 대각선 그라디언트·그레인·블룸 흐림 반경이 방향마다 다르게 늘어나 줄무늬가 됐다. 세로에서만 `filmTextureTransform()`이 균일(cover) 스케일로 화면 중앙에 맞추고, `filmBloomSurfaceSize()`가 같은 총 픽셀 예산(320×180)을 화면비에 맞게 나눈 블룸 표면을 쓴다. **가로(0.85 이상)는 이 예외 이전과 완전히 같은 값을 낸다** — 블룸 표면도 캔버스 비율이 바뀔 때만(가로에서는 사실상 결코) 재할당한다. 영향: filmTexture.ts(filmTextureTransform·filmBloomSurfaceSize) → createFilmTextureRenderer. 검증: cinemaFilmTexturePortrait.test.ts, cinemaFilmTextureBloom.test.ts(가로 회귀 고정).

- 전체 화면 영향 경로: SignalFilm.tsx / film.module.css(모든 장면에 동일한 전체 화면 Canvas) → useFilmPlayback.ts(도크 높이를 실제 Canvas 픽셀로 환산) → drawSignalFilm.ts(inset 전달) → filmViewport.ts(균일 배율과 실제 화면의 역투영 경계) → 각 draw*Film.ts / drawChartStage.ts(전체 배경·광원). visorViewport.ts는 같은 함수를 재내보내 바이저도 동일 규칙을 사용한다. 차트는 6번째 presentation과 7번째 inset을 구분해 전달한다. 정보는 도크 위에 배치하고 배경·질감·장면 전환 암전은 도크 뒤까지 전체 물리 Canvas를 덮는다. 영화·유리·홀로그램 모두 외곽 사각 테두리를 그리지 않는다.

## 데이터 · 관리 화면

- DB 데이터 소스 연동과 관리 화면(/cinema/admin): 데이터 소스·피드 매핑·실행 상태를 서버 설정 파일에 두고 HUD 토큰(--hud-*)과 기존 폰트 변수만으로 구성한 관리 화면에서 편집한다. 새 폰트·새 색상 없음, 본문은 자체 스크롤(body overflow hidden), 상태는 초록/호박/빨강 토큰으로만 구분. 피드 러너가 SELECT만 실행해 서술자로 검증한 뒤 장면 문서로 바꾸고 브라우저가 /api/cinema/feed를 폴링한다. 정적 배포에서는 관리 화면이 안내 문구만 보이고 폴링은 404에서 조용히 멈춘다. 영향 경로: feedConfig.ts → feedMapping.ts / feedScenes.ts → src/server/cinema/hatcheryConfig.ts / oracleSource.ts / feedRunner.ts → src/app/api/cinema/admin/* / feed/route.ts → feedPolling.ts → useFilmPlayback.ts; 화면은 src/app/cinema/admin/page.tsx → src/cinema/admin/HatcheryAdmin.tsx / hatcheryAdmin.module.css. 검증: cinemaFeedModel·cinemaFeedServer·cinemaFeedPolling 테스트, 실 DB(SVEHICLEPDBEXT) 미리보기.

- HATCHERY 값 변경과 객체 기대 포맷: 음성·텍스트·실시간 명령은 모두 표준 객체 패치(source hatchery)로 값을 바꾸고, 정형 문장은 브라우저에서 저장소 데이터 기준으로 해석한다(hatcheryTargets.ts). 객체 값의 기대 포맷은 필드 서술자(sceneField.ts, sceneFields.ts) 한 곳에 선언하고 패치 검증·도구 스키마·응답 단위가 여기서 파생된다. 막대 라인은 첫 객체 타입 모듈(productionLineObject.ts)로 서술자·normalize·describe·layout·draw를 묶었고, 그리기 호출 지문 테스트로 화면이 바뀌지 않았음을 고정한다. 영향 경로: sceneField.ts → productionLineFields.ts / sceneFields.ts → productionLineObject.ts → drawBarFilm.ts; hatcheryTargets.ts → useJarvisLocalVoice.ts / useJarvisVoice.ts / jarvisRealtimeSession.ts / src/server/cinema/openai.ts → JarvisMain.tsx → SignalFilm.tsx(actions). 검증: cinemaBarFilmFingerprint·cinemaSceneField·cinemaProductionLineObject·cinemaHatcheryTargets 테스트.

- 장면 데이터 계약: 모든 장면은 docs/standards/scene-data-contract.md의 봉투(scene·version·source·at·data)와 객체 패치(id 기준, id·label 보호)로만 데이터를 받는다. 객체는 도메인 코드 id 배열, 값은 숫자와 단위, 개수 무관 배치, 시간은 연출에만, 오류는 valid:false. 재생 훅이 저장소를 소유하고 applySceneDocument/applySceneObjects/sceneProvenance를 노출하며 마지막 갱신이 이긴다. 정적 JSON은 public/cinema/data/scenes.json(없으면 기본 시연 데이터). 메인 정보 표시도 `SignalFilm`이 같은 `player.sceneData` 스냅샷을 `JarvisMain`에 전달하며 상단 지표·계기, 우측 생산·공정·품질·에너지·검사·온습도 카드가 `hatcheryMainData`/`hatcheryMetrics`에서 파생한다. 브라우저 텍스트 음성과 Realtime의 정형 현장 요약도 `HatcheryActions.sceneData()`를 읽어 화면과 같은 값을 답한다. 영향 경로: sceneDataDocument.ts → sceneDataRegistry.ts → sceneDataStore.ts → useFilmPlayback.ts → SignalFilm.tsx → JarvisMain.tsx / JarvisMainHeader.tsx / JarvisMetricCards.tsx / JarvisMetricInstruments.tsx / JarvisOperations.tsx / JarvisChannelDials.tsx 및 drawSignalFilm.ts / environmentSelection.ts / staticSceneData.ts. 검증: cinemaSceneDataDocument·Registry·Store·FilmSceneData·HatcheryMetrics·MetricStrip·JarvisCommands 테스트.

- 장면 객체 식별자와 차트 데이터 주입: 장면 객체는 도메인 코드 id와 표시용 label을 가진다(UUID·계층형 문자열 id 금지, 빈/중복 id는 정규화에서 제거). 생산 스냅샷(단위·라인당 목표·라인 1~20개·선택 id)은 `pie` 차트 분석 장면에 주입하며 막대·선·영역·산포·파이 형식이 같은 실제 값을 공유한다. `bars` 마운터 분석 장면은 생산량 대신 마운터 진단 지표를 받는다. 영향 경로: sceneObject.ts → productionSnapshot.ts / mounterAnalysis.ts → filmSceneData.ts → useFilmPlayback.ts(sceneData/updateSceneData) → drawSignalFilm.ts → drawMultiChartFilm.ts / drawPieFilm.ts / drawMounterAnalysisFilm.ts. 검증: cinemaSceneObject.test.ts, cinemaProductionSnapshot.test.ts, cinemaMounterAnalysis.test.ts, cinemaFilmSceneData.test.ts.
- 마운터 분석·차트 분석 분리(2026-09-14): 기존 막대 장면은 한 라인에 속한 마운터를 최대 5대까지 보여주는 설비 전용 연출로 바꾼다. 마운터는 가로 공정축에 놓이고 바이저 투어처럼 중앙 초점이 다음 설비로 옆 이동한다. PCB는 화면 위치에 붙인 장식이 아니라 전체 라인의 공통 컨베이어 월드 좌표를 따라 좌→우로 계속 흐르며, 카메라 이동과 독립적으로 각 마운터를 통과한다. 중앙 설비의 픽업률·로스율·인식 오류율·사이클타임·노즐 불량·헤더 불량 실제 값·기준·상태를 표시한다. 기존 파이 장면은 생산 피드를 막대/선/영역/산포/파이로 바꾸어 보는 차트 분석이 되며, 설정에서 자동 순환 또는 한 형식 고정과 2D/3D·깊이를 선택한다. 파이 고정 시 기존 `drawPieFilm`의 원형·두께·포커스 표현을 그대로 사용한다. 마운터 데이터는 `FilmSceneData.mounter`와 equipment 피드의 metrics 컬렉션에서 받고, 각 지표는 고유 id와 machineId/machineLabel을 가져 설비별로 구분한다. 영향: mounterAnalysis.ts → filmSceneData.ts / sceneDataRegistry.ts / domainFeeds.ts / feedScenes.ts → drawMounterAnalysisFilm.ts; productionSnapshot.ts → drawMultiChartFilm.ts / drawPieFilm.ts; drawSignalFilm.ts; chartPresentation.ts → FilmChartControls.tsx / screenCommands.ts / useScreenCommands.ts.

- AI 설정 화면(/cinema/ai): 큐브 메뉴의 AI 타일에서 연다. 프로바이더(OpenAI API·ChatGPT 구독(Codex 로그인)·Anthropic·Gemini·Mistral)와 모델(카탈로그 또는 직접 입력), API 키 또는 Codex 로그인 상태, 음성 방식(OpenAI Realtime / 브라우저 음성 + 텍스트 모델), temperature·최대 출력 토큰, 운영자 프롬프트 지시어, 접속 테스트를 한 화면에 둔다. ChatGPT 구독은 `~/.codex/auth.json`(CODEX_HOME)의 Codex CLI 토큰을 서버가 읽어 `chatgpt.com/backend-api/codex/responses`에 스트리밍 Responses 요청을 보내고 만료 시 OAuth refresh로 갱신한다(server/cinema/codexAuth.ts). 브라우저 음성 방식이거나 Realtime을 쓸 OpenAI API 키가 없으면 useJarvisVoice가 useJarvisLocalVoice(브라우저 인식·합성 + 텍스트 모델)로 대화하고, 메인 화면의 음성 설정·안내 문구도 그 방식을 따른다. 메인 화면 VOICE 패널의 음성 방식 토글(JarvisVoiceModeToggle.tsx, jarvisVoiceMode.module.css)은 PATCH /api/cinema/admin/ai로 voiceMode만 저장하고 상태를 다시 읽는다. Realtime 선택지는 OpenAI API 키가 없으면 비활성이고, 세션 중에는 바꿀 수 없다. 좌측 스트림의 "AI / 모델 선택" 블록(JarvisAiProviderSelect.tsx, 같은 CSS 모듈)은 같은 PATCH로 provider·model을 바꾼다. GET /api/cinema/assistant가 selectedProvider·selectedModel과 프로바이더별 준비 여부(providers[].ready: 저장된 키·OpenAI 환경 변수·Codex 로그인)를 내려주며, 준비되지 않은 프로바이더는 비활성 버튼으로 두고 AI 설정 화면 링크를 안내한다. 프로바이더를 오갈 때 이전 키는 `ai.apiKeys` 보관소로 옮겨져(aiConfig.ts mergeAiKey/aiKeyVault) 다시 선택하면 그대로 돌아온다. 시스템 프롬프트는 AI 설정 화면 5번에서 통째로 편집한다(jarvisPrompt.ts DEFAULT_JARVIS_PROMPT, `ai.prompt`에 저장, 기본값과 같으면 빈 값). 지시문은 역할·성격과 말투·언어·답변 길이·규칙·도구 섹션 뒤에 운영자 추가 지시, 마지막에 참고 데이터(연출 목록·객체 카탈로그·시연 스냅샷)를 서버가 붙이는 구조이며 `{{목소리}}` 자리에는 선택한 목소리(남성/여성)의 묘사가 들어간다. Realtime 세션은 realtimeConfiguration(voice)이 음색으로 성별을 역산해 같은 지시문을 넘긴다. START 제목 옆에 현재 방식(REALTIME / BROWSER VOICE)을 표시한다. 데이터 소스 관리와 같은 hatcheryAdmin.module.css 톤을 쓰고 서버 없는 정적 배포에서는 안내만 보인다. 키는 서버 설정 파일의 `ai` 블록에만 저장되고 화면에는 존재 여부(저장됨/환경 변수/없음)만 돌아온다. 저장된 키가 있으면 그것을, 없으면 OPENAI_* 환경 변수를 쓴다(환경 변수는 OpenAI만). 실시간 음성과 화면 값 변경 도구는 OpenAI 전용이고 다른 프로바이더는 텍스트 대화만 한다. 운영자 지시어는 기본 HATCHERY 지시문 뒤에 "운영자 추가 지시"로 이어 붙는다. 영향 경로: aiConfig.ts(모델·검증·마스킹) → feedConfig.ts(HatcheryConfig.ai) / hatcheryConfig.ts(키 병합) → server/cinema/aiProviders.ts(런타임 해석·프로바이더 요청·접속 테스트) → server/cinema/openai.ts(지시문·응답) → api/cinema/admin/ai(+/test) → admin/HatcheryAiSettings.tsx → app/cinema/ai/page.tsx → FilmDock.tsx(links.ai). 검증: cinemaAiConfig.test.ts, cinemaAiServer.test.ts, cinemaOpenAi.test.ts.

- 브라우저의 `/api/cinema/*` 호출은 cinemaApi.ts(`cinemaApiUrl`·`cinemaApi`·`CINEMA_BASE_PATH`)를 거쳐 basePath를 한 곳에서 적용한다. 영향 경로: cinemaApi.ts → useJarvisVoice.ts / useJarvisLocalVoice.ts / jarvisRealtimeSession.ts / admin/HatcheryAdmin.tsx / feedPolling.ts / staticSceneData.ts.

## 메인 화면

- 하단 코너 위젯 정렬축(2026-09-11): 접힌 터빈 허브는 좌측 큐브 베이 중심선(`--hatchery-cube-cx`)에, 장면 메뉴 구체의 대기 위치는 우측 신호 감지기 베이 중심선(`--hatchery-signal-cx`)에 맞춘다. 두 변수는 FilmMenuCubeView.measure()가 상단 지표 스트립의 실측 좌표로 발행한다(신호 축 = 스트립 오른쪽 끝 - 베이 폭/2). 스트립이 없으면(미리보기 해제) 변수를 지워 기존 코너 기본값(터빈 94px 앵커, 구체 우하단)으로 돌아간다. 구체는 너비 680px 이하(신호 베이 숨김 구간)에서 축을 무시하고 코너를 유지하며, style 속성 MutationObserver로 축 변경 시 rememberedCenter를 비우고 재측정한다. 세로 대기 위치와 드래그 기억은 기존 규칙을 유지한다. 영향: FilmMenuCubeView.tsx(축 발행) → filmTurbineMenu.module.css(.menu left) / useFilmMenuGlobe.ts(축 소비·재측정) / filmMenuGlobe.ts(globeRestingCenter dockX). 검증: cinemaTurbineMenu / cinemaMenuGlobe tests.

- 구체 상태 판독 정지(기존 8초 비행 확장): 클릭 연출은 총 18초다. 출발 1.1초 뒤 DB → MQ → SENSOR → FEED 순서로 각 구체가 0.8초 접근, 눈앞에서 2초 완전 정지, 0.8초 후퇴한다. 확대 구체의 중심과 반지름은 정지 동안 고정하며 표면 회전도 멈춘다. 구체에 이름·상태를 크게 표시하고 아래에는 현재 연결 상세를 고대비로 표시한다. 판독 중 나머지 구체는 흐리게 공전하고 전기는 중단한다. 4개 판독 후 1초 재집결·1.5초 복귀하며 호버 전기/클릭 우선/ESC 취소 규칙은 유지한다. 영향: scannerOrbFlight → drawScannerFlight / ScannerTeslaEffect. 검증: cinemaScannerOrbFlight의 4개 순차·2초 고정·경계 연속성 테스트.

- 감지기 입력 분리: 마우스 호버/키보드 초점에는 도킹된 구체 사이 전기만 반복하고 이탈 시 끈다. 클릭은 기존 8초 확대 공전을 시작하며 클릭 비행이 호버보다 우선한다. 비행 중 포인터 이탈로 궤도를 재시작하거나 취소하지 않는다. 호버는 원본 구체를 숨기거나 화면 포털을 생성하지 않으며, 동일한 테슬라 그리기 함수를 공유한다. 터치 진입에는 호버 효과를 만들지 않는다. 영향: ScannerTeslaEffect / drawScannerFlight. 검증: cinemaScannerOrbFlight 및 실제 hover/leave/click 확인.

- 감지기 확대 공전(기존 클릭 방전 확장): 클릭 시 8초 동안 4개 구체가 박스 밖으로 출발(1.1초) → 서로 다른 중심·기울기·회전 방향의 XYZ 공전(4.4초) → 감지기 앞에서 재집결(1초) → 현재 도킹 위치로 복귀(1.5초)한다. 앞에서는 원근으로 3배 이상 확대되고 뒤에서는 작아지며 리액터에 가려진다. body 포털의 고정 Canvas를 사용해 베이 클리핑을 벗어나고, 원래 구체는 공전을 유지한 채 잠시 감춰 현재 복귀 좌표를 제공한다. 전기·이름·실제 상태색도 비행 좌표를 따라간다. 중복 클릭은 비행 중 막고 Escape·화면 숨김·동작 줄이기·화면 이탈은 복구/취소한다. 타이머는 첫 RAF 시각을 기준으로 시작해 음수 경과 시간을 막는다. 영향: ScannerTeslaEffect → scannerOrbFlight / drawScannerFlight; scannerStatusOrbs.module.css. 검증: cinemaScannerOrbFlight / cinemaScannerTesla / cinemaSignalScanner tests.

- 감지기 클릭 방전: 구체/받침대 클릭 및 키보드 Enter/Space로 4개 구체의 모든 쌍(6개 경로)에 2.4초 테슬라 방전을 재생한다. 기존 자연 번개 생성기의 65점 본줄기·12개 잔가지를 재사용하며 1.1px 푸른 발광/0.45px 흰 중심/0.35·0.2px 가지로 그린다. 재생 중에만 프레임 루프를 돌려 실제 투영된 구체 좌표·표면을 따라가고 구체 내부는 마스킹한다. 재클릭은 새 방전으로 교체, 화면 숨김·언마운트·동작 줄이기는 취소한다. 연결 상태·공전·네트워크 요청을 변경하지 않는 클릭 전용 장식이다. 영향: JarvisSignalScanner → ScannerTeslaEffect / scannerTesla → reactorMenuShock. 검증: cinemaScannerTesla / cinemaSignalScanner tests.

- 신호 감지기 상태: 기존 /api/cinema/feed 폴링에 DB 접속 검사 집계만 추가한다(30초 캐시·동시 검사 병합·최대 4개 병렬, 접속/쿼리 각각 5초 제한). 주소·계정·SQL·비밀번호는 상태 계약에 포함하지 않는다. DB/MQ/SENSOR/FEED 4등은 ON/OFF/주의/미확인/미연결을 색과 글자로 구분한다. DB는 최근 검사, FEED는 활성 피드 성공·매핑·실제 문서 반영·갱신 기한으로 판정하고 오래된 캐시는 ON으로 표시하지 않는다. MQ/SENSOR는 수신부 구축 전까지 미연결 고정이며 DB 성공으로 센서 연결을 추정하지 않는다. 정상 피드의 새 조회 시각이 들어올 때만 포착 효과를 재생한다. 영향: databaseHealth / oracleSource → feed route → feedPolling → SignalFilm → JarvisMainHeader/JarvisMetricCards → JarvisSignalScanner / scannerConnectionStatus. 검증: cinemaDatabaseHealth/ConnectionStatus/FeedPolling/SignalScanner tests.

- 우측 신호 감지기(상단 링 대체): 기존 금속 받침대 위에 DB/MQ/SENSOR/FEED 구체 4개를 띄운다. 65도 기울어진 CSS 3D 평면에서 16초 주기·90도 간격으로 공전하며 역회전으로 구체와 이름을 관객 쪽에 고정한다. 원근과 깊이 가림은 동일 카메라에서 처리한다. 상태색은 테마와 독립적으로 ON 파랑 #329dff, OFF 빨강 #ff454f, 주의 주황 #ffb347, 미확인/미구축 회색 #8b9cab이며 구체 재질·발광 자체에 적용한다. OFF는 느리게 맥동하고 상태 글자는 구체 바로 아래 보조로 둔다(기존 하단 표 중복 제거). 공전은 장식이지 수신 증거가 아니며 판정·실수신 핑은 기존 계약을 유지한다. 동작 줄이기는 위상 간격을 유지한 정지 상태다. 영향: JarvisSignalScanner → ScannerStatusOrbs / scannerStatusOrbs.module.css / jarvisSignalScanner.module.css. 검증: cinemaSignalScanner.test.ts.

- 자연 번개 참조 반영: 반복 사인 지그재그 대신 비균등 중점 분할로 65점의 불규칙 방전 경로를 만든다. 길이와 갈라지는 각도가 다른 1·2차 잔가지는 끝으로 갈수록 선폭과 밝기가 줄어들며 본줄기와 함께 나타난다. 영향: reactorMenuShock → ReactorMenuPrank.

- 감전 번개 굵기 보정: 본줄기 발광선 1.8px/흰 중심선 .65px, blur 6px로 줄이고 29개 지점의 불규칙 꺾임을 사용한다. 양쪽 잔가지 6개와 2차 잔가지 6개가 본줄기와 동시에 방전하며 .7/.4px로 가늘어진다. 대상 잔전기는 .65px로 유지한다. 영향: reactorMenuShock.shockLightning/Branches → ReactorMenuPrank. 검증: cinemaReactorMenuShock.test.ts.

- 리액터 무작위 감전 장난: 메인 화면에서 첫 6.5~10초 후, 이후 14~26초 간격으로 조작 중이 아닌 구·터빈·큐브 중 직전 대상과 다른 하나를 고른다. 직선 레이저 대신 갈라진 테슬라 번개(0.8초)와 대상 주변 잔전기(총 2.6초)를 현재 DOM 중심 좌표로 연결한다. 구는 기존 회전각을 가속 후 감속, 터빈은 기존 기울기/힌지를 유지한 짧은 떨림, 큐브는 5번 빠른 면 회전 후 역순 복원이다. 클릭/키 입력·우주선 이스터에그·화면 이탈·숨김·동작 줄이기에서는 방전을 중단한다. 오디오/AI 호출·전체 화면 플래시는 없다. 영향: SignalFilm → ReactorMenuPrank / reactorMenuShock → useFilmMenuGlobe / FilmMenuCubeView / filmTurbineMenu.module.css; JarvisWave의 발사점. 검증: cinemaReactorMenuShock.test.ts.

- 중앙 HUD 프레임·배경·START·선택기는 고정 청록색 대신 공통 `--film-*` 테마를 상속한다. 리액터 본체·코일·평상시 눈·스파크는 기존 Canvas 테마 변환기를 사용한다. 우주선·레이저·폭발·분노한 눈은 원래 연출 색상을 유지한다. 테마 변경은 기존 렌더러 색상만 교체하며 재생 시간·이스터에그·클릭 영역을 초기화하지 않는다. 영향: SignalFilm → JarvisMain → JarvisWave → filmThemeCanvas / drawJarvisVoiceField / components/drawVoiceReactor, jarvisCenterLayout / jarvisCenterBackdrop / jarvisIgnition.module.css. 검증: cinemaCenterTheme.test.ts.

- 목소리 선택창은 남성·여성 두 버튼만 표시한다. 로봇 효과 강도·스타일·개별 음색 목록·음높이/속도 설명은 표시하지 않는다. 브라우저와 Realtime의 원본 음성을 변조 없이 사용하며 세션 중 Realtime 목소리 변경 제한은 유지한다. 영향: JarvisMain.tsx → JarvisAiVoiceSettings.tsx / JarvisVoiceSettings.tsx → JarvisVoiceGenderToggle.tsx. 검증: cinemaVoiceChoiceMarkup.test.ts.

- 질문 입력창 강조(2026-09-10): 비어 있는 입력창은 테마 액센트로 2.8초 주기의 느린 테두리·글로우 맥동(`inputGlow`)을 반복해 HUD 배경과 구분한다. 포커스되거나 글자가 있으면 맥동을 멈추고 액센트 테두리 + 고정 글로우로 유지하며, 동작 줄이기 환경에서는 맥동 없이 액센트 테두리만 쓴다. 영향: jarvis.module.css `.input input`. 검증: cinemaChatInputGlow.test.ts.

- 신호 감지기 베이(2026-09-10): 상단 지표 스트립의 오른쪽 끝에 왼쪽 큐브 베이와 같은 폭(`--hatchery-cube-bay`)의 베이를 두고, 큐브 베이 프레임(JarvisCubeBayFrame)을 좌우 반전해 씌운다. 카드 레일은 그만큼(베이 폭 + 36px) 오른쪽 여백을 비운다. 안에는 `JarvisSignalScanner.tsx`가 이미지 파일 없이 SVG·CSS로 그린 감지기가 있다: 분절 띠·점선 외곽·회로 눈금이 있는 링이 수직축을 중심으로 7초에 한 바퀴 돌고(뒤쪽의 옅은 링은 11초 역회전), 아래 받침대는 두께가 보이는 금속 드럼(원통 음영 측벽·바닥 띠·상판 베벨 림·립·홈·유리 원반·바닥 그림자)으로 그리고, 4.2초 주기로 위아래 6px 부유하며 그림자가 함께 줄어들고, 14초에 한 바퀴 도는 것처럼 측벽 이음새 띠·발광 스트립이 흐르고 상판의 립 눈금·동심원·격자·블립이 SMIL rotate로 함께 돈다. 발광 원반 위를 3.2초 주기의 레이더 스윕(SMIL rotate)이 지나며 네 지점의 블립이 6.4초 주기로 번쩍이고 파동(ping)이 퍼진다. 원반·링·스윕은 하나의 `scale(1 .34)` 그룹으로 눌러 원근을 만든다. 색은 테마 액센트를 상속한다. 동작 줄이기에서는 링·핑·빔·부유·측벽 띠 애니메이션을 끄고 스윕과 상판 회전도 정지한다. 680px 이하에서는 베이를 숨기고 레일이 오른쪽 끝까지 쓴다. 영향: JarvisMetricCards.tsx(.signalBay) → JarvisSignalScanner.tsx / jarvisSignalScanner.module.css / jarvisMetricCards.module.css. 검증: cinemaSignalScanner.test.ts.

- 넓은 화면 메인 레이아웃(2026-09-10): 좌우 스트림 열은 `minmax(140px, clamp(200px, 18vw, 440px))`로 화면 폭에 비례해 커진다(1920px → 346px, 2560px → 440px). 예전 200px 상한 때문에 최대화 창에서 중앙만 커지고 좌우가 좁아지던 문제를 없앤다. 메인 영역 바깥 좌우 여백은 clamp(20px, 3vw, 56px)다. 영향: jarvis.module.css `.main`/`.body`. 검증: cinemaMainMobileLayout.test.ts(wide screens).

- 모바일 메인 레이아웃(2026-09-10, 너비 900px 이하): 페이지 스크롤을 두지 않는다. 상단 큐브·지표 스트립은 그대로 고정, 중앙 영역은 `.body` 그리드의 1행에 두고 스테이지 높이를 clamp(140px,24dvh,260px)로 묶어 질문 입력창이 항상 화면에 보이게 한다. 너비 760px 이하에서는 브리핑을 하단 띠, 즉 왼쪽 터빈과 오른쪽 구체 사이(좌우 inset = 구체 지름 + 14px, 아래 8px)에 고정하고 `--film-briefing-offset`은 max(8px, 도크 공간)이다(예전 228px 고정 예약 폐기). 링을 펼치면 도크 공간만큼 위로 올라간다. 상단 큐브 베이와 지표 레일 사이 간격은 680px 이하에서 8px만 둔다(데스크톱 36px). 좌·우 스트림은 2행에서 반반 나란히 놓여 남은 높이를 채우고 각자 내부 뷰포트에서만 스크롤한다(스트림 푸터는 숨김). 예전의 480px 중앙 고정 + 본문 전체 스크롤 규칙은 폐기한다. 영향: jarvis.module.css(.body 900px 미디어), jarvisStream.module.css(.stream 높이), film.module.css(760px 브리핑 오프셋). 검증: cinemaMainMobileLayout.test.ts 및 390×844 Playwright 측정.

- 리액터 클릭 영역은 Canvas의 중심(50%, 50%)에 놓고 표시 크기 대비 백분율로 환산한다. getBoundingClientRect로 얻은 축소 후 픽셀 좌표를 800×400 기준판의 CSS left/top에 직접 쓰지 않는다. 배경 모드 전환·확대/축소에도 눈 중심과 클릭 영역이 일치해야 한다. 영향: JarvisWave.tsx → reactorTriggerLayout.ts. 검증: cinemaReactorTriggerLayout.test.ts 및 실제 중심 히트 테스트/이스터에그 재생.

- 메인 화면 설정은 왼쪽 HELP / SETTINGS에서 `THEME / 테마`와 `SCENE / 연출 설정` 두 카드로 펼친다. 테마 카드에는 색상 테마·중앙 배경·화면 질감·질감 강도를, 연출 카드에는 카메라·메뉴 펼침 방식·장면별 표현·재생 제어를 둔다. FilmControls의 공통 그룹을 SignalFilm에서 두 슬롯으로 전달해 기존 상태와 이벤트를 재사용하고, 하단 도크와 설정 대화상자는 두 그룹을 계속 함께 표시한다. 좁은 카드에서는 폼을 세로로 배치한다. 영향: FilmControls.tsx → SignalFilm.tsx → JarvisMain.tsx / jarvisStream.module.css, FilmDock.tsx. 검증: cinemaStreamRoles.test.ts / cinemaPersistentDock.test.ts.

- 좌우 스트림 가독성: 부모·카드·설명·게이지 글자에 중첩 투명도를 적용하지 않는다. 본문 #e6f3f6, 보조 문구 #c3d6dc를 스트림 내부에만 사용하고 테마 액센트는 유지한다. 카드 위치·회전·깊이 연출은 유지하되 호버하지 않아도 글자가 밝게 보인다. 끝부분의 스크롤 진입/이탈 마스크만 유지한다. 영향: jarvis.module.css / jarvisStream.module.css.

- 메인 좌우 스트림의 역할을 고정한다. 왼쪽 HELP / SETTINGS는 연결 상태·음성 설정·명령 예시·화면 안내·조작 도움말을 담당한다. 오른쪽 DATA / ANALYSIS는 현장 게이지 → 생산 → 공정 → 병목 → 품질 → 전력/효율 → 제품 검사 → 온도 알림 순서로 데이터 카드를 모은다. 동일한 분석 카드를 양쪽에 복제하지 않으며 기존 연출 연결·스크롤·호버 정지는 유지한다. 영향: JarvisMain.tsx → JarvisHelp.tsx / JarvisOperations.tsx / JarvisStream.tsx. 검증: cinemaStreamRoles.test.ts.

- 네온 HUD 카메라는 우상단 프레임 내부 안전영역(x 75~95%, y 14~33%)에 제한하고 영상을 내부에서 클리핑한다. 경계선을 가리던 OPERATOR / VISUAL LINK 및 영상 상태 장식 문구는 숨기며 연결/끄기 버튼과 접근성 이름은 유지한다. 기존 스타일에는 적용하지 않는다. 영향: jarvisCenterLayout.module.css.

- 네온 HUD 전체는 800×400 단일 기준판(sceneSurface)에 배경·리액터·모델정보·카메라·START·배경 선택기를 함께 배치한다. 바깥 scene의 가용 너비/높이 중 작은 배율로 등비 확대·축소하며 남는 공간은 중앙 정렬한다. 모바일에서 자식 글자·버튼만 별도 크기로 바꾸거나 숨기지 않는다. HTML 버튼/선택기의 의미·포커스·이벤트와 자식 마운트는 유지한다. 기존 스타일은 display:contents로 기존 레이아웃을 유지한다. 이전 START 단독 44px 축소 규칙을 대체한다. 영향: JarvisCenterLayout.tsx / jarvisCenterLayout.module.css.

- 네온 HUD 배경 선택기는 불투명 입력 박스 대신 투명한 바탕, 네온 글자, 얇은 밑선과 CSS 화살표로 프레임에 통합한다. 우하단 안전영역(x 75~95%, y 73~91%) 안에 두고 native select의 키보드·선택·저장 동작은 유지한다. 기존 스타일의 선택기는 변경하지 않는다. 영향: jarvisCenterLayout.module.css의 .hud .backgroundPicker.

- 네온 HUD 모델정보는 좌상단 프레임의 사선과 장식선을 피한 내부 안전영역(x 5~25%, y 14~33%)에 둔다. 긴 모델명은 줄바꿈하며 넘치는 세로 내용만 박스 안에서 스크롤한다. 제목은 한 줄 말줄임, 가로 넘침은 차단한다. 영향: jarvisCenterLayout.module.css의 .hud .aiPanel.

- 중앙 보호 너비(2026-09-09): 데스크톱 중앙 열은 최소 480px를 확보하고 남는 너비를 우선 사용한다. 양측 스트림은 각 140~200px, 화면 1100px 이하에서는 120~170px로 먼저 축소한다. 900px 이하의 중앙 우선 세로 배치는 유지한다. 영향: jarvis.module.css의 .body 및 1100px 반응형 규칙.

- 중앙 배경 선택기 위치 최종 교정(2026-09-09): 네온 HUD에서는 오른쪽 하단 프레임을 `OPTIONS / DISPLAY` 배경 선택 박스로 사용한다. 기존 스타일에서는 상단 선택기를 유지한다. 동일한 select 한 개를 CSS로 재배치하여 전환 중 포커스·리액터·카메라를 유지한다. 네온 모드의 상단 선택 행은 없애고 그 공간을 스테이지에 돌려준다. 아래의 상단 선택 고정/우측 하단 빈 슬롯 규칙은 이 기준으로 대체한다.

- 중앙 배경 선택(2026-09-09): 중앙 상단의 `중앙 배경` 선택으로 `기존 스타일` / `네온 HUD`를 전환한다. 기존 스타일이 기본이고 선택은 브라우저 로컬 저장소 `cinema.center.background.v1`에 보관한다(저장 불가 환경에서도 현재 세션 전환은 가능). 참조 이미지의 네 모서리 절단 프레임·중앙 분절 링 구조만 SVG/CSS로 재구성하며 이미지·워터마크는 사용하지 않는다. 사용자 색상 교정에 따라 붉은색 대신 시안/블루 네온과 어두운 남색을 쓴다. 네온 HUD 상단 왼쪽은 AI 상태/음성·텍스트 모델명, 상단 오른쪽은 카메라, 하단 왼쪽은 START/STOP, 하단 오른쪽은 빈 장식 슬롯이다. 모델명은 좁은 박스에서 줄바꿈하고 모바일 START는 최소 44px를 유지한다. 선택부·상태 문구·답변·입력은 스테이지 밖 독립 행이며 HUD 테마 변수는 scene에만 제한한다. 배경 전환은 기하·CSS만 바꾸고 카메라/리액터 컴포넌트를 재마운트하거나 장치를 시작하지 않는다. 영향: jarvisCenterBackground.ts(선택·저장) → JarvisCenterLayout.tsx / jarvisCenterLayout.module.css(배치) → JarvisCenterBackdrop.tsx / jarvisCenterBackdrop.module.css(장식). 검증: cinemaCenterBackground.test.ts, cinemaCenterLayout.test.ts 및 실제 브라우저 전환 중 이스터에그 단계 유지.

- 중앙 시선 우물(2026-09-09): 메인 중앙 음성 영역은 좌우 스트림·상단 지표·하단 도크와 같은 평면이 아니다. 절단 모서리 시안 프레임·안쪽 코너 브래킷·리액터를 감싸는 타원 링으로 우물을 만들고, 좌우 스트림은 기본 불투명도 0.62·채도 0.68로 한 단계 낮춘다. 스트림에 호버·초점이 오면 읽기 위해 되돌린다. 중앙만 액센트 방사 그라데이션을 받는다. 전면 글래스나 보라 그라데이션은 쓰지 않는다. 영향: jarvis.module.css(.body > :not(.center) · .center clip-path · .wave::before). 검증: cinemaDialogue.test.ts.

- 리액터 클릭 이스터에그(2026-09-09 확장): 20초 장난극. 첫 접근/장난 → 좌우로 고개를 흔들어 쫓음(2.2~3.25초) → 도망/재등장 → 머리 위 착륙·까딱거림(6~7.8초) → 더 세게 털어냄(7.8~8.8초) → 세 번째 방문/도발 → 12.2초부터 중앙 눈만 붉고 가늘어지며 내부 불꽃 5개가 이글거림 → 14.1초 도주/뒤쪽 가림 → 15.2초 급선회 → 16.6초 발사/16.84초 명중 → 18.3~20초 원래 시안 눈과 회전으로 복귀. 착륙 시 엔진을 끄고 착륙 다리를 내리며 우주선은 본체의 끄덕임·흔들림을 따라간다. 금속·코일 색은 유지하고 불꽃은 눈 윤곽 안에만 제한한다. 클릭 영역은 리액터 크기의 투명 버튼, 재생 중 중복 클릭 무시, 버튼 Escape/페이지 숨김/언마운트에서 취소한다. 동작 줄이기는 1.2초 정적인 우주선 인사만 표시한다. 영향: reactorShipFlight.ts(경로·시간) → reactorEasterEgg.ts(표정·조준·착륙·재생 수명) → components/drawReactorEasterEgg.ts / drawReactorEyeHeat.ts / drawVoiceReactor.ts → drawJarvisVoiceField.ts(앞뒤 합성) → JarvisWave.tsx / jarvisWave.module.css. 검증: cinemaReactorEasterEgg.test.ts, cinemaReactorEyeHeat.test.ts.

- 리액터 후면: 평면 캡 대신 본체와 함께 회전하는 메카닉 조립체. 높낮이가 다른 장갑 6개·실제 깊이가 있는 냉각 홈 18개·굵은 구리 배관 3개·육각 볼트 6개·깊은 베어링·돌출 육각 구동축을 불투명 면으로 표현한다. 건메탈/은색이 주조이고 시안 표시는 작게 제한한다. 앞면 방향에서도 후면 부품을 먼저 그린 뒤 본체로 가려, 옆으로 도는 동안 돌출축이 갑자기 나타나지 않게 한다. 다만 본체 원판(반지름 106)에 완전히 가려지는 면은 리액터 좌표계에서 눈→꼭짓점 광선을 원판 평면과 교차시켜 투영 단계에서 제외한다(projectReactorRear의 occludedByBody; 2026-09-10). 후면은 거의 안 보이므로 밴드 분할 20·배관 6×6로 총 721면이고 앞을 볼 때 실제로 칠하는 면은 60~66개다. 후면 면은 깊이순 정렬하며 와이어 선을 추가하지 않는다. 영향: reactorRearGeometry.ts(정적 mesh·공유 회전/투영) → components/drawReactorRear.ts → drawVoiceReactor.ts. 검증: cinemaReactorRear.test.ts의 구조·깊이·회전 경계 실루엣·그리기 순서.

- 음성 리액터 최종 기준(2026-09-09 사용자 교정): 유리 케이스 없이 두께와 명암이 있는 금속 아크 리액터 자체를 기울어진 축으로 회전시킨다. 논리 중심은 440×320 안에서 y 134로 조금 위에 둔다. 8개 넓은 발광 코일·3개 굵은 지지대·밝은 플라즈마 코어가 같은 시선 좌표를 사용한다. 원통 두께는 앞뒤 80(±40)이며, Prometheus 엔지니어 문양은 원통 옆면에만 새기고 앞면 안쪽 링에는 넣지 않는다. 톱니·터빈 날개는 쓰지 않으며, 문양은 칼라 각으로 천천히 돈다. 시선 피치는 고정하지 않고 천천히 위를 보다가 아래를 보는 듯 끄덕이며, 코어는 코일과 같이 돌지 않고 몇 초마다 눈꺼풀처럼 세로로 감았다 뜬다(가끔 두 번). 실제 마이크/AI 출력 음량에 따라 코어 밝기·크기와 최대 5갈래 테슬라 스파크가 반응하며, 방전은 코어와 바깥 코일 사이에서 발생한다. 무음·대기·답변 준비·오류·동작 줄이기에서는 스파크를 끄고, 동작 줄이기에서는 피치를 원래 기울기(.27)에 고정하고 깜박임을 끈다. 얇은 격자·궤도·외부 입자·전체 화면 점멸은 사용하지 않는다. 상태 문구는 리액터 아래 독립 행에 두고 440×320 논리 공간을 캔버스 CSS 크기에 균일 contain(최대 0.82배)으로 투영한다. 화면·하단 메뉴로 스테이지가 줄면 같이 줄고, 큰 화면에서 START–카메라를 가득 채우지 않는다. START·카메라 툴바는 스테이지 위에 겹친다. 모바일 중앙 높이는 480px다. 영향: jarvisVoiceCore.ts(상태) → voiceReactorGeometry.ts(공유 회전·투영·방전) → components/drawVoiceReactor.ts(금속 두께·코일·빛) → drawJarvisVoiceField.ts → JarvisWave.tsx; JarvisMain.tsx → JarvisCenterLayout.tsx / jarvisCenterLayout.module.css(효과·상태 행). 아래의 구형 음성 코어·육각 유리 케이스·중앙 50% 상태 제목 규칙은 이 기준으로 대체한다.

- 입체 코어 모바일 배치: 900px 이하 중앙 영역 높이는 480px로 확보해 상단 제어와 답변 사이에 구체가 충분히 보이게 한다. 좌우 정보 스트림은 기존 세로 스크롤 흐름을 유지하며 중앙 자체는 스크롤하지 않는다. 영향: jarvis.module.css의 .body > .center.

- 중앙 음성 코어(2026-09-09): 승인된 VOICE CORE 이미지의 투명 구형 격자·교차 궤도 리본·중앙 빛·입자를 실제 Canvas 3D 원근 좌표로 표현한다. 시안 #6be5ff / 아이스 #d9faff를 기본으로 말하기 피크는 드라큘라 핑크 #ff79c6, 답변 준비는 #b5a2ff를 사용한다. 대기에는 느린 호흡, 듣기에는 유입 입자와 마이크 파형, 답변 준비에는 응축·회전, 말하기에는 출력 오디오 RMS 기반 팽창·파형을 적용한다. 기존 이미지의 상태 비교 썸네일은 화면에 추가하지 않는다. 800×460 논리 공간을 균일 축소하고 뒷면→코어→앞면 순서로 투명 깊이를 표현한다. 중앙 상태 제목·상단 START/카메라·답변·질문 입력은 기존 위치를 유지한다. 기기 접근은 기존 명시적 시작에만 남기고, 렌더러가 장치를 열거나 음성을 전송하지 않는다. 동작 줄이기는 시간·음량 변형을 정지하고 상태별 색만 남긴다. 숨겨진 탭은 RAF를 중지한다. 영향: jarvisAudio.ts / useJarvisVoice.ts(기존 입력) → JarvisWave.tsx(오디오·프레임 수명) → jarvisVoiceCore.ts(상태·투영) → drawJarvisVoiceField.ts(표현). 이 규칙은 아래의 13개 수평 리본 파동 설명을 대체한다.

- 중앙 대화 영역의 별도 HATCHERY 네온 로고는 표시하지 않는다. AI 연결 상태와 모델명은 중앙 영역 상단 전체 폭의 독립 행에서 가운데 정렬하고, 바로 아래 행에 START(좌측)와 카메라(우측)를 둔다. 좁은 화면에서도 AI 정보와 제어가 겹치지 않으며 VOICE/TEXT 모델명은 한 줄을 유지하고 넘치면 가로 스크롤한다. 하단에는 질문 입력창만 남겨 로고 예약 공간을 없앤다. START 내부 표기와 대화 주체명은 유지한다. 아래의 중앙 하단 로고·우측 하단 AI 정보 배치 규칙을 대체한다. 영향 경로: JarvisCenterLayout.tsx / jarvisCenterLayout.module.css / jarvisAiStatus.module.css. 검증: cinemaHeaderIgnition.test.ts의 로고 제거·AI 정보 단일 표시·상단 순서.

- 우측 하단 VOICE/TEXT 모델명은 오른쪽 정렬된 한 줄로 표시한다. 좁은 화면이나 긴 모델명도 줄바꿈하지 않으며 공간을 넘으면 가로 스크롤·키보드 초점으로 전체 모델명을 확인한다. 연결 상태는 기존 윗줄을 유지한다. 영향 경로: JarvisAiStatus.tsx / jarvisAiStatus.module.css.

- 대화 준비 등 중앙 상태 제목은 중앙 음성 대화 영역의 가로·세로 50% 교차점에 표시한다. 제목 자체를 정확히 가운데 정렬하며 보조 SESSION/STANDBY 표시는 제목 아래에 둔다. 별도 행을 차지하지 않는 포인터 비활성 오버레이로 파동 위에서 읽히게 하고 START·카메라·입력창 위치는 유지한다. 기존 START 아래 상태 제목 배치를 대체한다. 영향 경로: JarvisCenterLayout.tsx / jarvisCenterLayout.module.css / jarvis.module.css. 검증: 실제 제목 중심과 중앙 영역 중심 좌표 비교.

- 중앙 우측 하단에는 AI 연결 상태와 서버 설정 음성/텍스트 모델명을 표시한다. 기존 GET /api/cinema/assistant의 모델 값을 사용하며 하드코딩하지 않는다. 키 설정 완료는 연결 대기, Realtime 데이터 채널 열림은 음성 연결됨으로 구분하고 네트워크 단절/종료 시 연결 표시를 즉시 해제한다. 미설정·조회 실패·연결 중·오류도 별도로 표시한다. 입력창은 하단 첫 행 전체 폭, 다음 행은 좌측 로고/우측 AI 상태로 배치한다. 기존 로고 우측 입력창 규칙을 대체한다. 영향 경로: useJarvisVoice.ts / jarvisRealtimeSession.ts → JarvisAiStatus.tsx → JarvisMain.tsx / JarvisCenterLayout.tsx / jarvisCenterLayout.module.css.

- 상단 헤더는 8개 지표 카드만 메인 화면 전체 폭으로 사용한다. 카드 높이와 한 줄 가로 스크롤은 유지한다. 중앙 음성 대화 영역의 좌측 상단에는 START/STOP과 상태, 우측 상단에는 카메라, 좌측 하단에는 HATCHERY 네온 로고를 배치한다. 입력창은 하단 로고 우측에 독립 그리드로 배치하여 겹치지 않게 한다. 좌우 정보 스트림과 하단 링은 유지하며 장치 시작/종료 콜백은 JarvisMain에 남긴다. 이전 헤더의 START·카메라 및 START 아래 로고 배치 규칙을 대체한다. 영향 경로: JarvisMainHeader.tsx / jarvisHeader.module.css → JarvisMain.tsx → JarvisCenterLayout.tsx / jarvisCenterLayout.module.css. 검증: cinemaHeaderIgnition.test.ts 및 전체 폭·모서리·입력창의 실제 화면 경계.

- 최상단 HATCHERY / MAIN INTERFACE 및 우측 상태 문구 행을 제거한다. 같은 전역 행의 장면명/반복 시간도 렌더링하지 않으며 재생 정보는 기존 하단 도크/설정에서 확인한다. 메인 화면 상단 여백은 54px에서 12px로 줄이되 기기 safe-area 상단 값을 보장한다. START 아래 네온 로고·카드·카메라·하단 메뉴는 유지한다. 영향 경로: SignalFilm.tsx → film.module.css / jarvis.module.css.

- HATCHERY 네온 로고는 좌측 START/STOP 버튼 아래에 배치한다. 버튼 중심과 로고 중심을 맞추고 상태 문구는 버튼 우측에 유지한다. 로고는 최대 140×36px이며 중앙 상단의 별도 로고 행은 제거한다. 모바일도 첫 행에 START·로고와 카메라, 둘째 행에 8개 지표를 둔다. 앞선 상단 중앙 로고 규칙을 대체한다. 영향 경로: JarvisMainHeader.tsx / jarvisHeader.module.css. 검증: cinemaHeaderIgnition.test.ts 및 데스크톱/모바일 실제 좌표.

- 상단 8개 지표 카드의 높이는 이전 대비 약 70%로 압축한다. 카드 폭·한 줄 가로 스크롤·8개 수치와 제목/설명은 유지하고 세로 패딩 및 계기 SVG 높이를 축소한다. 데스크톱 계기 24px, 모바일 16px이며 수치 글자는 최대 32px/모바일 20px로 유지한다. 전체 scaleY로 글자를 찌그러뜨리거나 고정 높이로 내용을 자르지 않는다. 영향 경로: jarvisMetricCards.module.css. 검증: 실제 카드 높이와 텍스트 영역, 기존 cinemaMetricStrip.test.ts.

- HATCHERY 로고는 메인 헤더의 첫 행 상단 중앙에 독립 배치한다. 상단 나침반·방위각 눈금·방향·수치 표시는 제거하고 JarvisHeading을 마운트하지 않아 해당 애니메이션도 실행하지 않는다. START/STOP은 좌측 음성 제어 영역에 유지한다. 모바일도 동일하며 로고 SVG의 compact viewBox로 여백만 줄이고 네온 연출을 유지한다. 영향 경로: JarvisMainHeader.tsx → JarvisIdentity.tsx / jarvisHeader.module.css. 기존 로고 아래 START 결합 및 상단 방위각 표시 규칙을 대체한다. 검증: cinemaHeaderIgnition.test.ts.

- 상단 지표는 8개(생산 진행·공정 병목·SPC 이탈·사용 전력·에너지 효율·검사 합격·평균 온도·평균 습도)를 모든 화면에서 한 줄 가로 스크롤로 표시한다. 추가 수치는 기존 에너지/제품검사/10개 ZONE 시연 데이터에서 계산하며 평균값의 정상 여부가 아니라 개별 구역의 온도/습도 이탈을 경고로 표시한다. 항목별 kind·값·단위·note가 단일 정의에 묶인다. 자동 이동은 20px/s, 양 끝에서 1.8초 대기 후 역방향이며 DOM 복제 없음. 마우스/키보드 초점·직접 조작·페이지 숨김·동작 줄이기에서는 멈추고 정지/재개 버튼을 제공한다. 좌측 로고/START와 우측 카메라는 이동하지 않는다. 이전 4카드/모바일 스냅 규칙을 대체한다. 영향 경로: jarvisMainData.ts → JarvisMetricCards.tsx / JarvisMetricInstruments.tsx → useMetricStripScroll.ts / jarvisMetricCards.module.css. 테스트: cinemaMetricStrip.test.ts, cinemaHeaderIgnition.test.ts.

- START/STOP 음성 제어는 중앙 파동 영역에서 좌측 상단 HATCHERY 로고 아래로 이동한다. JarvisMain은 기존 음성·카메라 시작/종료 콜백을 보유하고 JarvisMainHeader의 ignition 슬롯에 단일 제어를 전달한다. 좁은 로고 열에서는 장식 계기를 숨긴 compact 표현으로 상태·응답 중지 버튼을 유지한다. 모바일(680px 이하)도 로고와 START를 숨기지 않으며 카메라와 같은 행, 주요 지표는 다음 행의 한 줄 가로 스크롤로 배치한다. 중앙은 제목·파동·답변·입력의 4행으로 구성한다. 영향 경로: JarvisMain.tsx → JarvisMainHeader.tsx / jarvisHeader.module.css → JarvisIgnition.tsx / jarvisIgnition.module.css; 중앙 행은 jarvis.module.css. 검증: cinemaHeaderIgnition.test.ts 및 실제 화면 위치 확인. 페이지 진입만으로 마이크·카메라를 시작하지 않는 규칙은 유지한다.

- 모바일 상단 주요 지표(680px 이하)는 생산·공정·품질·전력 카드를 한 줄의 가로 스크롤로 표시한다. 카드 너비는 지표 영역의 82%(최소 140px)로 설정해 다음 카드 일부를 노출하며, 왼쪽으로 밀면 오른쪽의 다음 지표가 나타난다. 카드 단위 스냅과 얇은 스크롤바를 사용하고 키보드 초점·방향키 스크롤을 지원한다. 우측 카메라 위치는 유지한다. 자동 이동 없이 사용자가 읽는 속도로 넘긴다. 영향 경로: JarvisMetricCards.tsx → jarvisMetricCards.module.css(한 줄·너비·스크롤) / jarvisHeader.module.css(상위 2열/4열 강제 배치 해제).

- 대화 제어는 `JarvisIgnition.tsx` / `jarvisIgnition.module.css`의 원형 START/STOP 시동 버튼이다. 금속 테두리·오목한 중심·전원등과 외곽 회전 아크를 사용하고 옆에 회전 링·움직이는 바늘의 보조 게이지를 둔다. 게이지는 수치 측정값이 아닌 장식이며 실제 연결·응답 상태를 별도 문구와 회전 속도로 표시한다. 기존 시작/종료/응답 중지 이벤트와 기동 음성을 유지한다. 낮거나 좁은 화면에서는 버튼을 축소하고 동작 줄이기 설정은 회전을 정지한다. 영향 경로: JarvisMain.tsx → JarvisIgnition.tsx / jarvisIgnition.module.css.


- 대화 시작은 `jarvisStartupSound.ts`의 약 1.4초 모터 상승음·전자 확인음 뒤 “HATCHERY initializing.”을 영어로 안내한다. Realtime은 연결 후 한 번의 response.create로 선택된 기본 음성을 사용하며, 안내 종료까지 마이크 전송을 막아 자기 음성을 질문으로 인식하지 않게 한다. 시작 취소·화면 이탈·오류 시 발진기와 연결을 해제한다. AI 미설정 시 기존 브라우저 음성 경로에서 영어 안내 후 인식을 시작한다. 영향 경로: jarvisRealtimeSession.ts / useJarvisLocalVoice.ts → jarvisStartupSound.ts.

- 좌측 상단 브랜드는 `JarvisIdentity.tsx` / `jarvisIdentity.module.css`의 핑크 네온 HATCHERY 로고다. 12초 주기로 파동 → 수평선 → 글자 형성·유지 → 파동 복귀를 반복하고, 동작 줄이기 환경에서는 글자만 정적으로 표시한다. 기존 브랜드 아래 MANUFACTURING / ASSISTANT 및 메인 메뉴 설명은 제거한다. 이 로고만 고정 핑크 색을 사용하며 주변 HUD 테마는 유지한다.

- 우측 상단 카메라의 연결/끄기/취소 버튼은 영상 프레임 안 우하단에 겹쳐 배치한다. 외부 버튼 행을 없애고 영상 폭을 120px에서 160px로 확대하며 좁은 화면에서는 해당 고정 영역의 폭에 맞춘다. 상태는 영상 안 좌상단에 둔다. 영향 경로: JarvisMainHeader.tsx → jarvisHeader.module.css.

- 목소리 선택: 좌측 `JarvisAiVoiceSettings.tsx`(Realtime)와 `JarvisVoiceSettings.tsx`(브라우저)는 공통 `JarvisVoiceGenderToggle.tsx`로 남성/여성만 고른다(jarvisVoiceGender.ts: 남성=cedar, 여성=marin). 선택값은 AI 서버 설정의 `voiceGender`에 저장하고 `/api/cinema/assistant` 상태 조회로 복원하여 화면 이동과 새로고침 뒤에도 유지한다. 브라우저 음성의 pitch/rate/volume과 Realtime 수신 음성에 별도 변조를 적용하지 않는다. Realtime 원본 음성은 AnalyserNode만 거쳐 단일 Web Audio 출력으로 재생하고 중앙 파형에 사용한다. 중지 시 출력 노드와 AudioContext를 해제한다. 영향 경로: `aiConfig.ts` / `admin/ai/route.ts` / `assistant/route.ts` → `useJarvisVoice.ts` → `jarvisRealtimeSession.ts`; UI `JarvisMain.tsx` → `JarvisAiVoiceSettings.tsx` → `jarvis.module.css`.

- 상단 4개 정보 카드는 사용자가 제공한 첫 번째 HUD 프레임을 참고한 동일한 사선 모서리·이중 외곽선·상하 포인트 바·좌하 분절 표시를 사용한다. `JarvisMetricFrame.tsx`의 장식 SVG를 함께 재사용하며 선 굵기는 vector-effect로 유지한다. 테두리는 현재 테마 색을 따르고 경고 상태도 외곽선 구조를 바꾸지 않는다. 배경은 같은 다각형으로 잘라 사각 잔상이 남지 않게 한다. 영향 경로: JarvisMetricCards.tsx → JarvisMetricFrame.tsx → jarvisMetricCards.module.css.

- 상단 4개 지표는 JarvisMetricCards.tsx와 jarvisMetricCards.module.css에서 서로 다른 계기로 표현한다. 생산은 실제 달성률의 입체 분절 바와 컨베이어 광선, 공정은 6개 노드의 흐름과 실제 병목 위치 맥동, 품질은 부분군 평균·관리한계·이탈 점과 이동 주사선, 전력은 실제 부하율의 반원 게이지·고정 바늘과 장식 전류 파형이다. 작은 부유·광선은 CSS로 구동하며 값이나 측정 파형 자체를 임의 변화시키지 않는다. hover 또는 동작 줄이기 설정에서 장식 움직임을 멈춘다. 기존 jarvisMainData 스냅샷과 중앙 무스크롤·우측 카메라 고정·최상단 방위각 구조를 유지한다.

- 방위각·나침반은 JarvisMainHeader의 첫 행 전체를 차지하는 독립 가로 영역에 배치한다. 그 아래 두 번째 행에 요약 정보와 우측 고정 카메라를 둔다. 상단 전체 높이를 줄여 중앙의 스크롤 없는 입력 영역을 유지한다.

- 중앙 대화 영역은 스크롤 없이 상태 제목·가변 높이 음성 파동·대화 제어·응답·입력창을 grid로 배치한다. 5개 보조 원형 게이지는 우측 스트림의 2열 CHANNELS 영역, 목소리 설정·바로가기·최근 질문·연결 안내는 좌측으로 이동했다. 중앙 그리드는 상단 제어·축소된 리액터(최대 0.62fr)·답변(최소 7.2em·0.38fr)·입력창이다. JarvisDialogue.tsx는 긴 응답을 200개 Unicode 코드 포인트씩 이전/다음 페이지로 표시하며 새 응답에서 첫 페이지로 복귀한다. 답변 본문 최소 높이는 6.4em(약 4줄)이다. 내용이 길어져도 중앙 스크롤을 생성하거나 답변을 버리지 않는다. 영향 경로: JarvisMain.tsx → JarvisDialogue.tsx / JarvisChannelDials.tsx → jarvis.module.css / jarvisStream.module.css.

- 메인 상단은 JarvisMainHeader.tsx의 요약·방위각·우측 상단 카메라 고정 영역이다. JarvisMain.tsx는 고정 header와 스크롤 body를 분리하며 JarvisCamera는 정보 스트림의 자식으로 배치하지 않는다. 좁은 화면에서도 header를 유지하고 body만 세로로 스크롤한다. JarvisHeading.tsx는 옅은 원근 격자 위에서 나침반 바늘과 수평 눈금을 같은 시연 각도로 구동하고 방위각 수치를 표시한다. 실제 장치 센서와 무관한 DEMO이며, 동작 줄이기 설정에서는 90도로 멈추고 해제 시 RAF를 정리한다. 영향 경로는 jarvisHeader.module.css / jarvis.module.css / FilmCameraControls.tsx의 안내 문구다.

- HATCHERY 음성 출력: OpenAI 설정 시 useJarvisVoice.ts가 Realtime WebRTC 세션을 선택한다. 좌측 설정의 남성/여성 선택이 cedar/marin 음색과 프롬프트 페르소나를 함께 정하며 활성 세션 중 변경은 막는다. AI 생성 음성·외부 전송·사용량 과금을 표시한다. 실제 마이크/응답 오디오의 AnalyserNode가 중앙 파형을 구동한다. 미설정 상태에서는 useJarvisLocalVoice.ts와 jarvisSpeechProfile.ts가 브라우저 한국어 TTS를 담당하며, 남성은 알려진 남성 음성 이름(InJoon 등)·pitch 0.72, 여성은 알려진 여성 음성 이름(SunHi 등)·pitch 1.0을 고르고 없으면 반대 성별로 확인되지 않은 한국어 음성으로 대체한다. 설정된 OpenAI 연결 실패를 브라우저 음성으로 조용히 대체하지 않는다.

- 메인 정보 스트림은 참고 HUD처럼 투명한 다중 테두리·주사선·분절 원형 계기를 사용한다. JarvisStream.tsx가 각 section의 변형 전 위치에서 읽기 지점과의 거리를 계산하고 −80~25px 깊이와 좌우 대칭 안쪽 기울기를 카드 전체에 적용한다. 수치·계기·버튼은 같은 면을 따른다. JarvisHoloGauge.tsx는 실제 비율의 40분절 게이지와 장식용 반대 회전 링을 분리하고, JarvisChannelDials.tsx는 우측 정보 스트림에 생산·공정·SPC·전력·검사 보조 계기를 배치한다. JarvisOperations.tsx는 공정 처리능력을 공통 700 EA/h 눈금의 발광 채널로 표시하며 품질 그래프는 실제 부분군 평균과 이탈 점을 그린다. 주사선·장식 회전은 읽기 중 정지하고 동작 줄이기 설정에서는 원근 및 자동 회전을 끈다. 스타일은 jarvisStream.module.css다.

- 자동 드리프트 스크롤(좌우 지표 스트립, 좌/우 홀로그래픽 스트림)은 useDriftScroll.ts 하나를 공유한다. 호버·초점·직접 스크롤·정지 버튼·숨김 탭·동작 줄이기에서 멈추고 끝에서 방향을 바꾼다. 영향 경로: useDriftScroll.ts → JarvisMetricCards.tsx(axis x) / JarvisStream.tsx(axis y + onFrame 포즈).

- HATCHERY 메인 메뉴는 /cinema의 기본 인트로다. 상단은 생산 진행·공정 병목·SPC 이탈·사용 전력을 요약하며 jarvisMainData.ts가 기존 공정·에너지·품질·검사 시연 데이터를 함께 참조한다. 중앙 음성 파동·대화·명령 입력은 독립 영역이다. 좌측은 운영자 영상·연결·생산·공정·병목, 우측은 품질·에너지·검사·온도 이탈 정보를 세로로 순환한다. JarvisStream.tsx는 복제 없이 각 목록을 15/19px/s로 자동 스크롤하며 끝에서 1.8초 머문 뒤 역방향으로 돌아온다. 마우스·키보드 포커스·직접 조작 중에는 멈추고 정지/재개 버튼을 제공한다. 화면 비활성·동작 줄이기 환경에서는 자동 이동을 멈추며 언마운트 시 RAF를 해제한다. 영향 경로는 jarvisMainData.ts → JarvisOperations.tsx / JarvisTemperatureAlerts.tsx → JarvisStream.tsx → JarvisMain.tsx, 스타일은 jarvisStream.module.css / jarvis.module.css다. 온도 알림은 공통 environmentReadingStatus로 온도 이탈만 판정하며 전체 ZONE 목록은 상세 연출로 연다. 현장 요약은 같은 생산·공정·품질·전력 값을 설명하고 온습도 질문만 환경 요약으로 답한다. 모든 수치는 시연 데이터다. 메인 메뉴 진입 시 장치를 자동 시작하지 않으며 다른 연출로 이동하면 장치를 해제한다.

- 메인 카메라 경로: filmCameraSession.ts(영상 권한·스트림 소유·취소/종료) → useFilmCamera.ts → JarvisMainHeader.tsx/JarvisCamera.tsx. 대화 시작 또는 내 영상 연결이라는 명시적 동작에서만 요청하며 초기 화면은 장치 꺼짐이다. 영상은 우측 상단 고정 영역에 비율을 유지해 표시하며 녹화·업로드하지 않는다. 카메라 요청은 audio:false이고 마이크는 별도 세션이 소유한다.

- 얼굴 추적 경로: useFilmCamera.ts → filmFaceTracking.ts(최대 10fps, 축소 프레임·Worker 수명) → public/cinema/face-tracker.worker.js(MediaPipe FaceDetector) → faceTracking.ts(얼굴 선택·평활화·잠시 놓친 얼굴 유지). 모델과 WASM은 public/cinema/vision에 자체 호스팅하며 영상은 브라우저 밖으로 전송하지 않는다. 얼굴 위치 검출만 수행하며 신원 인식이나 배경 분리 모델은 사용하지 않는다. 로딩·탐색·추적·실패 상태를 구분해 표시한다.

- cameraPortrait.ts의 검출 얼굴 크롭을 JarvisCamera.tsx가 우측 상단 영상 영역에 적용한다. 얼굴 추적은 신원/생체 측정이 아니며 거울·확대·블러 설정을 유지한다. 이전 drawCameraFilm.ts/drawCameraPortrait.ts 원형 얼굴 HUD 렌더러는 재사용 소스로 남아 있지만 현재 기본 진입 화면에서는 사용하지 않는다.

- HATCHERY 연결 경로: useJarvisVoice.ts → jarvisRealtimeSession.ts → /api/cinema/realtime → 서버 전용 src/server/cinema/openai.ts → OpenAI Realtime. 영구 API 키는 .env.local에서 서버만 읽고 브라우저에는 SDP 응답만 전달한다. 음성 시작은 사용자 클릭이며 10분 상한·중지·페이지 숨김·장면 이탈에서 마이크/오디오/RTC/타이머를 정리한다. open_scene은 허용된 FilmId만 처리하고 최종 안내 응답의 오디오 재생 종료 후 전환한다. 입력창은 비활성 세션에서 /api/cinema/assistant의 로컬 명령 우선 → Responses API 자유 질문 경로를 사용하고 글로 답한다. 히스토리는 8개 이내, 응답 저장은 store:false이며 실제 MES 대신 시연 스냅샷을 제공한다. 카메라는 전송하지 않는다. 로그인 없는 데모의 유료 엔드포인트는 localhost 요청만 허용한다. 검증 기록: docs/reports/2026-09-07-jarvis-openai-integration.md.

## 메뉴 · 도크

- 메뉴 펼침 방식은 선택 즉시 브라우저의 cinema.menu.layout.v1에 저장하여 새로고침·화면 재진입 때 복원한다. SSR은 하단 링으로 일치시키고 useSyncExternalStore로 저장 선택을 복원하며 초기 렌더링은 저장값을 덮어쓰지 않는다. 잘못된 값은 하단 링, 저장 차단 시 현재 세션에서만 유지한다. 재생·장치 시작 상태는 저장하지 않는다. 영향: filmMenuPreference → useFilmPlayback → FilmControls / FilmChapterMenu. 검증: cinemaMenuPreference 및 선택 후 새로고침.

- 메뉴 좌표 hydration 일치: 하단 링과 구체 둘레 링의 SSR/CSS 출력은 menuPoseStyle에서 좌표·각도·배율·투명도를 소수점 6자리 이내 문자열로 통일한다. 내부 삼각함수·공전 계산 정밀도는 유지하며 서버/브라우저 엔진의 마지막 비트 차이가 HTML 불일치를 만들지 않도록 출력 경계에서만 정규화한다. 경고 숨김(suppressHydrationWarning)은 쓰지 않는다. 영향: filmMenuRing.menuPoseStyle → FilmChapterMenu. 검증: cinemaMenuHydration의 두 레이아웃 정밀도 및 삼각함수 오차 주입 SSR 비교.

- 메뉴 진입 안정성: 구체·큐브 본체와 클릭 영역은 서버 HTML/좌표 미설정 상태에서 숨기고 useLayoutEffect의 첫 측정·그리기가 끝난 뒤 함께 표시한다. 큐브는 상단 베이 공간을 예약한 다음 최종 스트립 중심을 측정하여 첫 프레임 재배치를 방지한다. 기존 위치·크기·생성 연출은 유지한다. 터빈 명령 실행 시 먼저 접고 초점을 허브로 옮기며, 이 초점 이동으로 즉시 다시 펼쳐지지 않게 한다. 포인터 이탈 후 재진입 또는 허브 직접 조작으로 다시 열 수 있다. 영향: FilmTurbineMenu / useFilmMenuGlobe / FilmMenuCubeView / filmMenuGlobe.module.css / filmMenuCube.module.css. 검증: cinemaMenuEntrance 및 연출→메인 실제 전환.

- 터빈 접힘/펼침 앵커: 일반 화면은 safe-area 경계 기준 접힐 때 -56px, 펼칠 때 +12px로 메뉴 전체를 0.45초 동안 이동한다. 날개와 호버 감지 영역이 같이 움직여 펼침 중 이탈을 방지한다. 작은 화면은 기존 6px 앵커와 크기를 유지하며 추가 이동하지 않는다. 영향: filmTurbineMenu.module.css.

- 큐브 행성 공전: 리액터 중심 기준 XYZ 원 궤도를 18도 기울여 4.8초 동안 돈다. 왼쪽 진입 → 관객 쪽으로 약 2.1배 접근 → 오른쪽을 돌아 후방에서 약 .65배로 멀어짐 → 도킹 복귀 순서다. 궤도 카메라 거리는 max(240px, 반지름×1.8), 도킹 카메라는 900px이며 접근/복귀에서 보간한다. 실제 translate3d z와 같은 카메라의 클릭 투영을 사용하고 음수 깊이에서는 리액터 실루엣에 가려진다. 자체 회전보다 공간 이동이 주연이며 아래 2D 타원/3.2초 설명을 대체한다.

- 큐브 감전 후 비행: 빠른 면 회전과 역순 복원이 끝나면 리액터에 1.2초 접근 → 중심점을 축으로 타원 궤도를 3.2초간 한 바퀴 공전 → 1.3초 동안 원래 도킹 자리로 복귀한다. 현재 리액터/도킹 좌표를 매 프레임 사용하고 큐브 본체와 클릭 영역을 같이 이동한다. 비행 중 추가 방전은 보류하며 메뉴 열기·다른 조작·우주선 연출·탭 숨김·동작 줄이기에서는 비행을 취소한다. 기존 메뉴 동작·큐브 색 배열은 유지한다. 영향: cubeReactorFlight → FilmMenuCubeView, ReactorMenuPrank. 검증: cinemaCubeReactorFlight.test.ts.

- 구형 장면 메뉴는 화면 너비/높이가 바뀌면 이전 드래그·대기 픽셀 좌표를 버리고 새 오른쪽 아래 모서리를 기준으로 재배치한다. 크기 변경 중 포인터 캡처/관성은 해제하며 열린 링·전개 중 목표·클릭 영역도 함께 갱신한다. 화면 크기가 같을 때는 기존 드래그 위치를 유지한다. 영향: filmMenuGlobe.globeRestingCenter → useFilmMenuGlobe.measure/resize. 검증: cinemaMenuGlobe.test.ts의 창 확대/축소 앵커 회귀.

- 하단 중앙은 모든 메인/연출 화면의 텍스트 브리핑 전용 영역이다. 브리핑 헤더는 한 줄이다: 왼쪽 `TEXT / BRIEFING`, 오른쪽에 상태(`브리핑 대기` 또는 응답 출처, role=status). 한글 부제 "텍스트 브리핑"은 aria-label로만 남기고 JarvisDialogue의 "HATCHERY · 출처" 줄은 패널 CSS로 숨긴다(페이지 넘김 버튼은 유지). 좌측 터빈과 우측 장면 메뉴는 유지하고, 기존 음성 세션의 마지막 응답만 공유한다(자동 AI 호출 없음). 메인 중앙의 답변 중복은 제거하고 질문 입력은 유지한다. `--film-content-inset`은 메뉴 여백 + 브리핑 높이 + 간격으로 계산하며 Canvas 연출·메인 배치·ZONE/공장 클릭 좌표가 함께 사용한다. 760px 이하에서는 브리핑을 하단 메뉴 위의 전폭 영역에 배치한다. 긴 응답은 기존 페이지 넘김과 내부 스크롤로 영역 밖 넘침을 막는다. 영향: SignalFilm → FilmBriefing / JarvisMain; film.module.css → useFilmPlayback / SmtFactoryExplorer / EnvironmentZoneInteraction / jarvis.module.css. 검증: cinemaBriefingLayout.test.ts 및 메인/장면 브라우저 확인.

- 터빈 접힘 크기 보정: 개별 날개의 힌지 전개는 유지하고 접힌 표시 배율만 .72로 줄인다. 펼친 배율은 1, 중심축 위치는 고정한다. 호버 감지 영역도 같은 배율로 줄이며 아이콘은 계속 보인다. 아래의 전체 배율 고정 규칙은 이 접힘 전용 보정으로 대체한다. 영향: filmTurbineMenu.module.css; 검증: cinemaTurbineMenu.test.ts 및 브라우저 접힘/펼침 확인.

- 펼친 터빈은 투명 전면과 별도로 18px 아래쪽 후면, 측벽 연결 면, 모서리 수직선·하단 네온을 그려 두께를 드러낸다. 측벽만 더 높은 불투명도/명암을 쓰며 전면·글자 투명도와 분리한다. 접힌 측벽은 .65, 펼친 측벽은 1의 상대 불투명도로 전환한다.

- 터빈은 300px 기준판에서 전체 배율을 바꾸지 않고 날개 뿌리(52,106)의 개별 힌지를 편다. 접힘은 sweep 64도/pitch 24도, 펼침은 0도로 0.72초 동안 전개하며 날개마다 35ms 차이를 둔다. 중앙 허브는 70px에서 52px로 줄이고 104×120px 날개 크기를 유지한다. 아이콘은 항상 표시하고 명령 글자는 펼쳤을 때만 표시한다. 기울어진 면 안에서 100초에 한 바퀴 자전하고 텍스트/아이콘은 역회전한다. 버튼 호버·키보드 초점에서 회전을 잠시 멈추고 reduced motion에서는 부유·자전·전환을 모두 끈다.

- 터빈 재질/시점 보완: 정면에서 윗부분이 뒤로 젖혀진 rotateX(40deg), perspective 750px를 고정한다. 좌우 yaw/roll 없이 수직 부유만 적용한다. 베벨 알파 .72/전면 .62와 미세한 브러시 패턴으로 반투명 금속 질감을 복구하며 글자·아이콘·네온은 전체 opacity로 흐리지 않는다. 접힘·펼침 모두 동일 시점·동일 허브 위치를 공유한다.

- 공통 터빈 명령 메뉴는 모든 메인/연출 화면의 왼쪽 아래에 고정한다. 5날 금속 터빈이 호버/키보드 초점에서 펼쳐지고 포인터/초점 이탈 시 접힌다. 작은 화면(너비 680px 이하 또는 높이 480px 이하)에서는 오른쪽 아래 구체를 왼쪽 아래에 거울처럼 놓는다: 접힌 터빈의 보이는 로터 크기(플레이트의 약 3/4, TURBINE_FOLDED_EXTENT .75)를 쉬는 구체의 표시 지름(레이아웃 지름 × GLOBE_REST_SCALE .5, useFilmMenuGlobe가 `--hatchery-orb-diameter/-scale/-open-scale`로 루트에 발행)과 같게 맞추고, 터빈과 구체 모두 구석에 바짝 붙인다: 터빈은 왼쪽 6px·아래 10px, 구체는 오른쪽 6px·아래 6px + 부유 4px(clampGlobeCenter가 너비 680px 이하 또는 높이 480px 이하에서 GLOBE_TIGHT_INSET 6px 적용; 데스크톱은 16px 가장자리·하단 28px 여백 유지). 사용자 요청 2026-09-10. 펼침은 구체의 호버 크기(레이아웃 지름 × .7)까지 커지되 날개가 왼쪽 화면 밖으로 나가지 않는 한도(filmMenuGlobe.ts turbineOrbMetrics)에서 멈춘다. 이전의 고정 배율 .86 규칙은 폐기한다. 다섯 HTML 버튼과 금속 SVG는 동일한 CSS 좌표를 공유하며 이미지 파일을 사용하지 않는다. 테마 네온 인레이, 면의 명암과 18px 측면으로 깊이를 표현한다. 접힌 명령은 inert이며 터치 허브 토글·Escape·reduced motion을 지원한다. 시작/정지는 명시적 play/pause로 반복 클릭에도 뒤집히지 않는다. 브리핑은 현장 요약, AI대화는 명시적 클릭으로만 음성을 시작하며 카메라를 켜지 않는다. SignalFilm의 단일 음성 상태를 JarvisMain이 공유한다. 영향: SignalFilm → useFilmTurbine / FilmTurbineMenu → turbineCommands / TurbineBlade / filmTurbineMenu.module.css; useFilmPlayback.play/pause. 검증: cinemaTurbineMenu.test.ts 및 호버·장면 전환 브라우저 검사.

- 펼친 링 메뉴와 축소 구체는 동일한 드라큘라 핑크 팔레트(#ff79c6)를 공유한다. 육각면 테두리·아이콘·광채·포커스 링은 핑크, 면은 어두운 반투명(#282a36)으로 유지한다. 접힌 구체는 원형 실루엣의 구를 감싸는 간결한 인셋 패널 윤곽(12 오각·20 육각)으로 그리고, 패널은 서로 붙지 않고 간격을 둔다. 붙인 축구공 솔기는 쓰지 않는다. 16개 육각 장면 메뉴는 같은 정사영·회전으로 그 칸 중심에 붙인다. 아래 안내 문구는 두지 않는다. 장면 테마에는 영향을 주지 않는다. 영향: filmMenuRing.module.css의 .menu 지역 변수를 링과 구체가 함께 상속; 회귀: cinemaMenuGlobeMarkup.test.ts.

- 하단 메뉴 개방 상태는 메인/장면 화면과 독립된 단일 `menuOpen` 상태다. 페이지 최초 진입·새로고침 시에는 접힌 구체로 시작하고, 명시적인 메인 복귀·카메라 활성화 시 열리며 장면 진입 시 접힌다. 접히면 기존 사각형 앵커 대신 링이 변형된 메뉴 구체와 `하단 메뉴 펼치기` 버튼만 남는다. 상태·재생·설정 작업 패널만 inert/aria-hidden이 되고 구체는 그 밖의 형제이므로 항상 조작 가능하다. 장면 타일 실행·구체 클릭·Escape는 구체로 초점을 옮기고, 구체로 펼친 뒤 변형이 끝나면 정면 메뉴로 옮긴다. 전환 중 사용자가 도크 밖 입력에 둔 초점과 최초 진입 초점은 빼앗지 않는다. Escape는 설정을 먼저 닫고 설정 버튼으로 복귀한 다음 메뉴를 접는다. 구체는 메뉴만 펼치며 재생·장면 선택·카메라를 시작하지 않는다. 영향 경로: SignalFilm.tsx(menuOpen·화면 전환) → FilmDock.tsx(상태 동작·초점 의도·작업 패널) → FilmChapterMenu.tsx / useFilmMenuGlobe.ts(구체 변형 완료 통지) → filmDock.module.css / film.module.css(레이아웃). 검증: cinemaPersistentDock.test.ts 및 실제 메인/장면 선택·구체 재개방·연속 Escape·외부 입력 초점 확인.

- 큐브 시계(2026-09-10): 회전하는 관리 큐브의 네 옆면(쇼케이스가 도는 순서: 앞·오른쪽·뒤·왼쪽)이 스티커 9칸에 글자 하나씩으로 시계를 보여준다. 앞면 시각(시·분·초, 두 자리 + 단위 열), 오른쪽 날짜(월·일), 뒷면 연도(20/26 + 년), 왼쪽 요일(영문 3자, 한글 요일, ISO 주차 + 주). 윗면·아랫면은 그대로다. 글자는 큐비가 아니라 "현재 그 칸을 차지한 스티커"에 매 초와 회전이 끝날 때마다 다시 배정되므로(cubeClock.ts cubeStickerCell: CSS 면 변환과 같은 좌표계, y 아래 방향, 오른쪽·뒤·왼쪽 면은 세계 z/x가 뒤집힘) 섞기 중에는 글자가 큐비를 따라 흩어졌다가 풀리면 다시 읽힌다. 서버 렌더는 빈 칸이고 클라이언트가 채운다(hydration 불일치 없음). 호버로 메뉴 아이콘이 나타날 때 중앙 칸 글자는 물러난다. 영향: cubeClock.ts → FilmMenuCubeView.tsx(applyClock, 1초 타이머) → filmMenuCube.module.css(.clockChar). 검증: cinemaCubeClock.test.ts.

- 메뉴 관리 루빅 큐브는 장면 구체와 별개로 화면 왼쪽 상단에 고정된다: 메인 화면에서는 상단 지표 스트립의 왼쪽 끝에 세로 중앙으로 도킹하고, 스트립은 `--hatchery-cube-space`(투영 폭 1.38×모서리 + 60px 여유; 카드 레일 틀은 비운 폭 바로 뒤에서 시작하고 카드·바는 틀 안쪽 16px에서 시작)만큼 왼쪽 여백을 비워 카드 폭을 그만큼 줄인다. 등각 투영이 박스보다 넓으므로 큐브는 베이 폭의 중앙에 놓는다. 스트립은 두 영역으로 나뉜다: 왼쪽 메뉴 베이(폭 `--hatchery-cube-bay` = 투영 폭 + 24px, 큐브가 도킹된 `:root[data-cube-docked]`일 때만 표시)와 오른쪽 카드 레일(1px `--film-line` 틀, 모서리 10px 컷). 베이 프레임은 상단 지표 카드와 같은 HUD 프레임 언어를 쓴다(JarvisMetricFrame.tsx의 `JarvisCubeBayFrame`: 오른쪽 위·왼쪽 아래 사선 컷, 이중 외곽선, 두 개의 굵은 코너 레일, 컷을 따라가는 밝은 하이라이트, 채운 탭과 분절 표시, 액센트 그라디언트 채움). 단조로운 단일 1px 사각 틀은 쓰지 않는다(2026-09-10). 스트립이 없는 장면 화면에서는 왼쪽 상단 구석(16px 여백)에 둔다. 드래그로 옮기지 않으며 클릭은 앞으로 메뉴 열기에 쓴다. 계산: filmMenuCube.ts(cubeDockCenter·cubeStripSpace·CUBE_PROJECTED_HALF) → FilmMenuCubeView.tsx(ResizeObserver·resize로 스트립 위치 재측정) → jarvisMetricCards.module.css(.strip padding-left). 검증: cinemaMenuCube.test.ts / cinemaIdleLoops.test.ts.

- 큐브 연출: 마운트 직후 스티커는 액센트 색 와이어프레임의 투명 HUD 상태로 나타나고 450ms 뒤 색이 차오른다(스티커마다 위치 기반 0~650ms 지연으로 물결처럼). 유휴 6초마다 Y축으로 90° 돌아(1.1초, ease-in-out) 앞 → 왼쪽 → 뒤 → 오른쪽 면을 차례로 앞으로 가져오며, 새로 드러나는 면은 회전 35% 시점부터 같은 HUD 채움으로 색이 들어온다. 호버·층 회전·섞기 중과 동작 줄이기에서는 돌지 않는다. 계산: filmMenuCube.ts(cubeShowcaseFace·cubeStickerDelay·CUBE_SHOWCASE_*·CUBE_HUD_HOLD_MS) → FilmMenuCubeView.tsx(showcase·data-hud) → filmMenuCube.module.css(.tile 전환·[data-hud]). 검증: cinemaMenuCube.test.ts.

- 메뉴 관리 큐브는 메인 화면(preview)에서만 렌더한다. 장면 화면의 왼쪽 위는 각 장면의 제목·판독 영역이라 큐브가 가리면 안 된다(FilmDock.tsx의 camera.preview 조건).

- 구체 둘레 링 모드의 도크(2026-09-10): 구체 둘레 링이 펼쳐지면 중앙 구체에 `메뉴 닫기`를 표시한다. 이를 누르면 현재 화면을 유지한 채 접힌다. 장면 타일을 누르면 선택한 장면을 실행하며 접힌다. 장면 타일 이름(캡션)과 링 아래 판독은 유지한다. 메뉴가 루트에 발행한 `--orbit-cx/-cy/-r`을 도크가 그대로 쓴다. 영향: useFilmMenuGlobe.ts(루트 변수) → FilmDock.tsx(data-dock-bar/-status/-buttons/-settings) → filmDock.module.css. 검증: cinemaOrbitDockHub.test.ts.

- 구체 메뉴 펼침 방식(연출 설정 `메뉴 펼침 방식`): `하단 링`(기본)은 면들이 하단 3D 링으로 날아간다. `구체 둘레 링`은 구체가 화면 안쪽으로 미끄러져 나오고 면들이 톱니 궤도(바깥 반지름 = 지름/2 + 62px, 짝수 타일은 바깥·홀수는 0.74배 안쪽, 12시가 정면)로 날아가 평평하게 앉는다. 링 뒤에는 어두운 원판과 액센트 원선이 깔려 메인 화면과 분리된다. 구체는 열린 동안 66% 크기로 줄어 링 안에 앉는다(타일이 메뉴의 주역). 열린 동안 구체는 제자리에서 계속 회전하며 클릭하면 접히고(`메뉴 닫기`), 면들이 다시 표면으로 돌아오며 구체는 구석으로 복귀한다. 드래그·방향키·‹ ›로 링을 돌리고, 두 방식 모두 타일을 누르면 바로 그 장면을 실행하며 접힌다. Escape와 구체 클릭도 접는다. 타일 위치는 훅이 nav에 쓰는 `--orbit-cx/--orbit-cy/--orbit-r`와 타일별 `--orbit-angle`·`--orbit-tooth`로 CSS `cos()/sin()`이 계산한다. 둘레 링이 열려도 하단 링 자리(208px/84px)는 비우지 않고 접힌 것과 같은 32px만 쓴다. 영향 경로: filmMenuRing.ts(MenuLayout·orbitPose·orbitRadius) → useFilmPlayback.ts(menuLayout) → FilmControls.tsx(선택) → FilmDock.tsx / SignalFilm.tsx(data-menu-layout) → FilmChapterMenu.tsx / FilmMenuGlobeView.tsx → useFilmMenuGlobe.ts(둘레 목표·구체 이동·열린 상태 유지) → filmMenuRing.module.css / filmMenuGlobe.module.css / film.module.css. 검증: cinemaMenuRing.test.ts, cinemaMenuGlobeMarkup.test.ts, Playwright로 열기·회전·접기.

- 큐브 메뉴 펼침: 큐브(버튼 `메뉴 관리`, aria-haspopup=menu)를 클릭하면 전개도처럼 큐브 자리를 기준으로 오른쪽으로 세 면(관리·AI·음성), 아래로 세 면(피드·화면·설정)이 연달아 펼쳐진다(타일 1.15×모서리, 간격 10px). 큐브 자리에는 `접기` 타일이 나타나 다시 큐브로 복원한다. 각 타일은 큐브 중심에서 그 면의 회전 자세(rotateY ±90°/180°, rotateX ±90°)로 시작해 순서대로 70ms 시차를 두고 날아와 평평하게 눕고, 본체는 사라진다. 닫을 때는 역순 시차로 큐브로 접힌다. 전개도 원점(큐브 슬롯)은 큐브 중심에 맞추고, 팔이 화면 밖으로 나가면 16px 여백 안으로 당긴다. Escape·바깥 클릭·타일 선택으로 닫히고 초점은 큐브 버튼으로 돌아간다. 방향키 오른쪽/아래는 접기 → 오른쪽 팔 → 아래 팔 순으로, 왼쪽/위는 반대로 순환한다. 열려 있는 동안 쇼케이스 회전은 멈춘다. 관리 타일은 next/link로 /cinema/admin에 이동하고(FilmDock의 links), 나머지는 FilmDock의 onSelect에서 연결한다. 계산: filmMenuCube.ts(cubeMenuSlots·cubeMenuTileSize·cubeMenuOrigin) → FilmMenuCubeView.tsx(open 상태·초점·키보드) → filmMenuCube.module.css(.menu/.panel 전환) → FilmDock.tsx(onSelect). 검증: cinemaMenuCube.test.ts, cinemaMenuCubeMarkup.test.ts.

- 큐브 외형·동작: 검은 플라스틱 틈과 면당 3×3 스티커(빨강·파랑·초록·주황·흰·노랑)로 맞춘 퍼즐 큐브이며, 가운데 스티커의 관리·AI·음성·피드·화면·설정 아이콘은 호버·키보드 초점에만 나타난다. 마우스를 1초 올려 두면 맞춘 큐브가 층을 돌려 섞인 뒤, 같은 층 회전으로 다시 맞추고, 떠나면 남은 회전을 되감아 맞춘 상태로 돌아온다. 아래 안내 문구는 두지 않는다. 모서리 길이는 뷰포트 너비의 9%와 높이의 11.5% 중 작은 값을 48~86px로 제한한 값이라 창을 줄이면 비례해 작아지고(예: 1280×800 → 86, 680×900 → 61, 1440×500 → 58), 화면이 더 작으면 16px 가장자리·4px 부유 폭·하단 28px 여백까지 화면 안에 남도록 축소한다. 가로로는 구체 반지름 + 16px만 확보한다(예전 라벨 폭 200px 예약은 라벨이 사라져 폐기, 2026-09-10). 약 7px 이하 짧은 클릭과 키보드 초점은 이후 관리 메뉴 연결을 위한 자리이며 지금은 장면을 바꾸지 않는다. 포커스 링만 드라큘라 핑크를 쓰고 스티커 색은 바꾸지 않는다. 라우팅은 아직 붙이지 않는다. 영향 경로: filmMenuCube.ts → FilmMenuCubeView.tsx / filmMenuCube.module.css → FilmDock.tsx. 검증: cinemaMenuCube.test.ts, cinemaMenuCubeMarkup.test.ts 및 실제 왼쪽 상단 도킹·호버 아이콘 확인.

- 하단 링의 높이는 화면 폭과 가용 높이에 맞춘다. 접히면 구체는 화면 전면의 뷰포트 오버레이로 떠 있으며, 최초 진입과 매번 축소할 때 오른쪽 하단 구석으로 모인다. 지름은 뷰포트 너비의 26%와 높이의 30% 중 작은 값을 120~240px로 제한한 값이라 창을 줄이면 비례해 작아지고(예: 1280×800 → 240, 680×900 → 177, 1440×500 → 150), 화면이 더 작으면 16px 가장자리·라벨·4px 부유 폭까지 화면 안에 남도록 축소한다. 마우스/터치로 구체를 직접 밀면 포인터를 따라 이동하고, 다음 축소 전까지 놓은 위치를 유지한다. 다시 축소하면 이전 드래그 위치 대신 현재 화면의 오른쪽 하단으로 돌아간다. 드래그를 놓으면 짧게 감속한 뒤 그 자리에서 4px 부유와 30초 회전을 계속하며, 약 7px 이하 짧은 클릭과 키보드 Enter/Space만 메뉴를 연다. 동작 줄이기에서는 드래그와 즉시 변형만 유지하고 관성·부유·회전을 끈다. 닫힌 nav는 구체 버튼 외 포인터를 막지 않고 도크 예약은 `calc(32px + var(--film-safe-extra))`만 사용하며, 열린 상태 208px/낮은 화면 172px는 유지한다. 영향 경로: filmMenuGlobe.ts(크기·휴지 위치·클램프·제스처 계산) → useFilmMenuGlobe.ts / FilmMenuGlobeView.tsx / filmMenuGlobe.module.css(위치·입력·표현) → FilmChapterMenu.tsx / filmMenuRing.module.css → filmDock.module.css / film.module.css(열림 링·닫힘 예약) → jarvis.module.css / useFilmPlayback.ts / EnvironmentZoneInteraction.tsx / SmtFactoryExplorer.tsx(공유 viewport). 검증: cinemaMenuGlobe.test.ts, cinemaMenuGlobeMarkup.test.ts, cinemaPersistentDock.test.ts 및 실제 마우스·키보드·축소 화면 확인(실기기 터치는 별도 검증). 성능 규칙: 링이 열린 동안의 turn 변경(드래그)은 useFilmMenuGlobe.ts에서 링 타깃을 재측정하지 않는다(타일 16개 getComputedStyle·offsetTop 읽기가 pointermove마다 강제 레이아웃을 일으켜 드래그가 끊겼음). 재측정은 변형 중과 열림/접힘 전환 시에만 한다. 접힌 구체는 호버·초점·드래그가 없으면 바로 50%로 줄고(약 0.28초), 올리면 레이아웃 지름의 70%까지 같은 속도로 커진다. 4초 유휴 대기는 쓰지 않는다. 동작 줄이기에서는 줄어들지 않는다. 축소·복원의 기준점은 구체의 오른쪽 아래 접점이다(휴지 위치에선 화면 오른쪽 하단 구석): 반지름 변화만큼 중심을 옮겨 접점이 고정되고, 클램프는 현재 표시 지름을 쓴다. 누른 채 잡고 있으면(드래그 포함) 프레임 루프가 계속 돌며 원래 크기로 자라고, pointermove마다가 아니라 프레임마다 한 번만 다시 그린다. 유휴 시간은 벽시계 기준이라 느린 프레임이 축소를 늦추지 않는다. 축구공 캔버스는 항상 전체 지름으로 래스터하고 면 타일과 같은 scale로 함께 줄여 두 층이 어긋나지 않는다. 래스터는 크기별로 디스크 마스크·위도 행·조명을 미리 계산해 두고 프레임에는 경도 이동과 샘플링만 한다(격자는 텍스처 알파에 있다). 계산: filmMenuGlobe.ts(globeRestStep·globeRestScale·drawSoccerSphere) → useFilmMenuGlobe.ts(rest·idle·awake·dragDirty, 버튼·공 scale과 면 반지름). 검증: cinemaMenuGlobe.test.ts, Playwright로 축소·호버·누름 유지·드래그 확인.

- 하단 장면 메뉴는 17개 육각 아이콘을 기울어진 3D 링 둘레에 배치한다. 원근 깊이·크기·밝기·좌우 기울기를 공통 회전 슬롯에서 계산한다. 드래그/스와이프·좌우 버튼·방향키로 탐색하고 놓으면 가까운 메뉴에 정렬한다. 타일 클릭은 정면 여부와 관계없이 그 장면을 실행하고, 키보드 방향키는 정렬만, Enter/Space는 정면 타일을 실행한다. 마우스 초점은 12시로 돌리지 않는다. 실제 재생 메뉴의 aria-current와 탐색 정면 표시는 구분하며 드래그 취소는 실행하지 않는다. 키보드 초점과 동작 줄이기를 지원한다. 메인/장면/모바일은 같은 개방·접힘 계약을 사용하고 재개방 시 폭을 재측정한다. 닫힘/변형 중에는 링 조작부만 inert가 되며 링과 같은 nav 안의 형제인 구체는 계속 조작한다. 기존 격자 메뉴와 화면별로 달랐던 개방 규칙을 대체하며 색·아이콘·테마는 재사용한다. 영향 경로: filmMenuRing.ts(순환/3D 좌표) → useFilmMenuRing.ts(입력/스냅/크기) → FilmChapterMenu.tsx / useFilmMenuGlobe.ts / FilmMenuGlobeView.tsx / filmMenuRing.module.css / filmMenuGlobe.module.css → FilmDock.tsx(선택·접힘) / film.module.css(여백). 테스트: cinemaMenuRing.test.ts, cinemaMenuGlobe.test.ts, cinemaMenuGlobeMarkup.test.ts 및 실제 브라우저 조작. 화살표는 링 좌우 끝, 선택 이름과 실행 안내는 중앙 빈 공간에 놓고 별도 하단 안내 줄은 제거한다. 전체 키보드 안내는 접근성 설명으로 유지한다. 링 앞뒤 간격은 110px이며 모바일에서도 버튼 터치 영역 44px을 유지한다.

- 모든 장면 하단에 17개 연출을 나타내는 육각형 아이콘 메뉴를 고정한다. 각 아이콘에는 짧은 이름을 붙이고 현재 장면은 밝은 윤곽과 앞으로 떠오른 두께로 표시한다. 마우스·키보드로 바로 장면을 선택하고, 전체 연속 재생 중에도 현재 아이콘이 바뀐다. 좁은 화면은 4열 4행과 하단 여유 390px을 사용하고, 높이가 낮은 화면은 가로 스크롤 한 줄로 전환한다. 메뉴 위에 장면 이름·경과 시간·재생·연출 설정을 표시한다. 전체 연속 / 현재 장면 반복, 탐색 슬라이더, 0.25~4배속, 질감, 처음부터 재생은 연출 설정 안에서 제공한다.

- 하단 재생 속도 선택(0.25 / 0.5 / 0.75 / 1 / 1.5 / 2 / 3 / 4배)은 장면 시간축 전체에 즉시 적용한다. 변경 시 현재 위치와 일시정지 상태를 유지하고, 처음부터 재생해도 선택 속도를 유지한다. 상단 루프 시간은 선택한 배속에 맞춰 표시한다.

- FilmDock.tsx는 일반 장면과 바이저 양쪽에서 같은 위치에 유지되는 하단 제어부다. FilmChapterMenu.tsx는 장면 목록과 선택 상태를 육각형 버튼으로 연결하고, FilmChapterIcon.tsx는 각 연출의 특징을 담은 SVG 선 아이콘을 제공한다. FilmControls.tsx는 펼친 설정 내용만 담당한다. 장면 선택 시 설정은 닫히고 속도·질감·반복 방식은 유지된다. Escape로 설정을 닫으면 설정 버튼으로 키보드 초점을 돌린다.

- 도크의 드롭다운·슬라이더는 FilmFields.tsx의 `SelectField`·`RangeField`·`PercentField`만 사용한다(라벨+컨트롤+값 표시, `—`는 값이 무의미한 슬라이더 표기). 개별 컨트롤 파일에 `<label><select>`·`<input type=range>`를 직접 쓰지 않는다. 영향 경로: FilmFields.tsx(마크업·aria) → FilmControls.tsx / FilmTextureControls.tsx / FilmChartControls.tsx / FilmMachineControls.tsx / FilmCameraControls.tsx → film.module.css(.speedControl / .textureIntensity / .textureValue). 검증: cinemaMachineControls.test.ts, cinemaPersistentDock.test.ts.

- 육각형 메뉴는 넓은 화면에서 장면 개수에 맞춘 한 줄, 680px 이하에서 4열 4행으로 표시한다. 열의 최소 너비를 유지하고 공간이 부족하면 메뉴 안에서 가로로 스크롤한다. 높이 500px 이하에서는 작은 한 줄 메뉴를 사용한다. 모든 장면의 배경은 페이지 전체를 채우며 정보는 하단 메뉴 위의 영역에 균일 투영한다. 설정은 화면 높이에 맞춰 자체 스크롤하며 모션 줄이기 환경에서는 메뉴의 전진 전환을 생략한다. cinemaFilmViewport.test.ts에서 가로·세로·초광폭 화면과 DPR별 배경 덮기·비율·도크 여백을 검증한다.

## 장면별 규칙

- CCTV 감시 장면(2026-09-10, 17번째 챕터 56초): 바이저 3D처럼 입체 공간에서 카메라 9대의 영상이 눈을 감싸는 오목한 벽에 걸려 있고, 자동 순찰이 벽을 돌려 카메라를 차례로 가운데에 세운 뒤 앞으로 당겨 판독하고 물린다(포커스 규칙 준수). 사용자는 좌우로 밀어(드래그·휠) 카메라를 넘겨 보고 클릭으로 선택하며, 자동 순찰로 복귀할 수 있다. 영상은 이미지·비디오 없이 실외 거리·건물 장면을 절차적으로 합성한다(정문 차단기와 진입 차량, 주차장 2열과 순환 차량, 신호 주기가 있는 사거리와 횡단 보행자, 창문이 켜졌다 꺼지는 사무동 외벽, 야간 스카이라인과 항공 장애등·비행기, 컨테이너 야드와 갠트리·트럭, 가로수 보행로, 회전문 로비, IR 톤의 외곽 담장과 순찰등). 감시 분석 UI처럼 사람은 초록, 차량은 노랑 추적 박스에 클래스 ID와 신뢰도를 붙이고, 가운데 카메라에는 십자 레티클과 ZOOM/TRACK 판독을 겹친다(참고: Behance 'CCTV SURVEILLANCE' 계열의 관제 UI, 2026-09-10). 가시 범위는 정면 ±80°이며 한 화면에 5대 정도가 보인다. 순찰이 끝나면 벽이 접히며 아홉 패널이 관제 콘솔의 3×3 그리드로 날아가 고정 다중 화면이 된다(참고 이미지의 구성: 상단 탭 바 MONITORING/EVENTS/BACKUPS/CAMERAS, 좌측 CAMERA SEARCH 패널의 레이더 호·카메라 목록 01~09·REC 표시·키패드·레벨 바, 하단 컨트롤·눈금 타임라인·플레이헤드·저장소 판독). 이 단계의 영상은 셀마다 한 번의 saturation 블렌드 채움으로 흑백이 되고(그리기 호출마다 필터를 거는 방식은 피한다) HUD 선·추적 박스는 색을 유지한다. 참고 이미지의 사진·UI 조각은 저작권 문제로 사용하지 않고 전부 코드로 재현한다. 음성 별칭: cctv·씨씨티비·감시. 영향 경로: cctvScene.ts(기하·타임라인·상태) → drawCctvFilm.ts → drawSignalFilm.ts(cctv 인자) / useFilmPlayback.ts(useCctvInteraction, live 시계) → SignalFilm.tsx(CctvExplorer) / filmProgram.ts / FilmChapterIcon.tsx / FilmChapterMenu.tsx / jarvisCommands.ts. 검증: cinemaCctvScene.test.ts, cinemaGallery.test.ts, cinemaFilmFingerprint.test.ts(총 길이 582초로 모든 지문 갱신).

- PCB 정면 원근 구도(2026-09-09 사용자 교정): 좌우 회전을 없애 앞변과 뒤변을 수평·좌우 대칭으로 유지한다. 화면 아래 앞변이 크고 화면 위 뒤변이 작아지도록 깊이 방향을 설정한다. 부품 높이는 화면 위로 솟고, 바닥 링·회로·포커스가 동일 투영을 공유한다. 기존의 비스듬한 좌우 사선 구도는 이 기준으로 대체하며 등장 이후 고정 규칙은 유지한다. 영향: pcbInspectionLayout.ts; PC/모바일 앞뒤 폭 비율·수평·대칭·높이 회귀는 cinemaPcbEntrance.test.ts.

- PCB 추가 시각 기준(2026-09-09): 기판은 테이블 위에 눕힌 것처럼 낮은 수평 사선으로 표현한다. 0~4초 등장에는 바닥 빛 링, 외곽선 전개, 회로 점등, 부품 정착 액션을 쓰되 4초 이후 검사 동안 기판과 부품은 고정하고 포커스만 이동한다. 등장 효과 역시 시간으로부터 결정적으로 파생하며 데이터 값/검사 결과는 변경하지 않는다. 전체 화면 고속 점멸은 사용하지 않는다. 영향 경로: pcbEntrance.ts → components/drawPcbEntrance.ts / components/drawPcbAssembly.ts → drawPcbInspectionFilm.ts; 고정 투영은 pcbInspectionLayout.ts. 검증: cinemaPcbEntrance.test.ts / cinemaPcbFilm.test.ts.

- PCB 시각 재정의(사용자 실화면 피드백): 불투명 초록 보드와 부품을 향한 카메라 이동·확대는 사용하지 않는다. 투명한 유리/와이어 기판을 큰 고정 사선 시점으로 유지하고 포커스 타깃과 연결선만 불량 부품 사이를 이동하며 검사 정보를 표시한다. 시간 변화로 기판·부품의 투영 위치나 배율을 바꾸지 않는다. 아래 초기 PCB 기준의 카메라 접근·후퇴 부분은 이 규칙으로 대체한다. 데이터 값과 자동차 수동 옵션은 그대로 유지한다.

- PCB 불량 분석(machine) 구현 기준: 기본 대상은 SMT PCB, 자동차는 연출 설정에서 명시적으로 선택할 때만 표시한다. PCB 순회 종료나 전체 연속 재생이 대상을 자동차로 바꾸지 않는다. 기존 machine ID·36초·16개 메뉴/538초 순서는 유지한다. 부품은 참조번호 ID를 가진 배열이며 기판·부품·불량 타깃이 같은 3D 좌표/투영을 공유한다. 0~4초 전체 스캔, 4~28초 불량 부품 접근·판독·후퇴, 28~34.5초 전체 집계, 36초 종료다. 정상/불량/미검사 집계는 전달 데이터에서만 파생하고, 시연 형상/판정과 실제 검사 출처를 구분한다. 세로 화면에서는 보드와 판독 영역을 위아래로 재배치한다. 아래 자동차 전용 machine 설명은 수동 자동차 옵션의 보존 규칙으로 적용한다. 영향 경로: pcbInspectionData.ts / pcbInspectionFields.ts → pcbInspection.ts / sceneDataRegistry.ts → pcbInspectionLayout.ts / components/drawPcbAssembly.ts / components/drawPcbInspectionReadout.ts → drawPcbInspectionFilm.ts / drawTransparentMachineFilm.ts → drawSignalFilm.ts / useFilmPlayback.ts → FilmMachineControls.tsx / FilmControls.tsx. 상세 승인 명세: docs/specs/2026-09-08-smt-pcb-defect-film-design.md.

- 온습도 연출은 화면 가로/세로 비율이 0.85 미만이면 세로형 440×1040 논리 배치를 사용한다. 10개 ZONE은 2열 5행, 온도·습도 계기는 상단에 배치하며 계기 전체를 균일 확대/축소해 글자와 링의 비율을 유지한다. 21.5~23초에 카드를 위로 재배치하고 각 카드 아래에 공통 눈금의 24시간 그래프를 전개한다. 35초부터의 히트맵 구간은 가로와 같은 SMT 4라인 3D 공간으로 대체됐다(2026-09-21, 위 대체 섹션 참조). 세로 전용 2D 히트맵 배치는 더 이상 쓰지 않는다. 바닥 앵커와 선택 안내 공간을 제외하고 배치하며 데스크톱/가로 화면은 기존 구성을 유지한다. 영향 경로: environmentMobileLayout.ts(공유 세로 배치·DPR 독립 변환) → drawWaveFilm.ts / components/drawEnvironmentMobile.ts(세로 화면 조립), environmentSceneObjects.ts → environmentSelection.ts → useEnvironmentSelection.ts / EnvironmentZoneInteraction.tsx(동일 좌표로 터치 선택). 원본 데이터·자동 순회·역방향 탐색·선택 단계는 바꾸지 않는다. 검증: cinemaEnvironmentMobile.test.ts의 화면 경계·카드/그래프 간격·DPR 1/2/3 선택·주입 데이터·가로 배치 유지.

- 온습도 ZONE 객체 선택 1단계: 카드의 기존 ZONE ID를 사용해 수동 선택한다. 카드 클릭·방향키로 선택하고 빈 공간 클릭·Esc로 해제한다. 수동 선택은 자동 센서 순회보다 우선하여 카드 외곽·접점과 중앙 계기 값·연결선을 갱신한다. 재생은 계속되며 하단 재생·정지 버튼을 사용한다. 중앙 계기의 기존 2.5~21.5초 표시 시간과 이후 그래프·히트맵 전환은 유지하므로 계기가 없는 구간에서는 카드 선택 강조만 표시한다. 35초 히트맵 시작, 선택 카드가 보이지 않는 시점으로 탐색, 다른 장면·메인 메뉴 진입, 재시작 시 선택을 해제한다. 실제 Canvas에 그린 상태의 부유·배율·기울기·절단 모서리를 클릭 판정과 공유하고 겹친 카드는 마지막 그리기 순서 우선으로 선택한다. 카드 값과 관리 범위는 수정하지 않는다. 영향 경로: zoneEnvironment.ts(선택 우선순위·가시성) → environmentLayout.ts(윤곽·그리기 순서) → environmentSceneObjects.ts(객체 ID·경계·선택·CSS/DPR 좌표) → environmentSelection.ts / useEnvironmentSelection.ts(선택 세션) → useFilmPlayback.ts → drawSignalFilm.ts / drawWaveFilm.ts → components/drawZoneEnvironment.ts. 입력 UI는 SignalFilm.tsx → EnvironmentZoneInteraction.tsx / environmentInteraction.module.css. 검증: cinemaEnvironmentSelection.test.ts, cinemaFrameState.test.ts.

- 투명 설비 분석(machine)은 사용자 제공 AEROX 레이싱카 이미지의 구성을 참고한 투명 포뮬러 차량이다. 중앙 사선 차량에 모노코크·헤일로·배터리·V형 엔진 뱅크·라디에이터·서스펜션·4개 바퀴와 브레이크·전후 윙을 개별 Canvas 도형으로 그린다. 청록색 유체 흐름과 앰버 열 흐름이 차량을 따라 이동한다. 좌측 ERS/냉각·공력 부하·다운포스, 우측 파워유닛·댐퍼·브레이크 6개 패널을 둔다. 모든 값은 시연 스냅샷이며 실제 차량 측정이나 CFD 결과가 아니다. 사진을 그대로 배치하지 않고 구조를 자체 도형으로 재구성한다. 36초 동안 공력→ERS→파워유닛→서스펜션→브레이크를 강조하며 공통 시간으로 재생·정지·탐색을 재현한다. 영향 경로: raceCar.ts(상태·투영·시연값) → components/drawRaceCar.ts / components/drawRaceDiagnostics.ts → drawTransparentMachineFilm.ts → filmProgram.ts; 음성 명령 jarvisCommands.ts. 이전 핸드폰 부품 모델은 보존하되 현재 machine 장면에서는 사용하지 않는다. 검증: cinemaRaceCar.test.ts.

- 바이저 평면은 PCB 로더 → 스크린프린터 → SPI → 마운터 → MAOI → 리플로우 → AOI → 언로더 8대를 한 번씩 배치한다. `smtLine.ts`가 공정 순서·연출용 크기·위치·열원 대상(06 리플로우)의 단일 기준이다. 전체 보기에서 모두 보이고 확대 시 장면과 냉각팬 추적점을 같은 변환으로 이동한다. 로더/언로더는 매거진과 승강부, 프린터는 인쇄 후드·스퀴지, SPI는 측정 헤드, 마운터는 노즐 헤드·피더 릴, MAOI는 마운터 직후의 자동 광학검사기로 검사창·카메라 헤드를 사용, 리플로우는 긴 분할 터널·배기·냉각팬, AOI는 광학 검사창과 다각도 헤드로 구분한다. MAOI는 실장 후·리플로우 전 검사이며, 뒤쪽 AOI는 리플로우 후 검사다. 설비 크기는 연출용이며 실제 치수가 아니다. 온도는 리플로우 냉각부 시연값으로 표시하며 납땜 피크 온도로 해석하지 않는다. 영향 경로: smtLine.ts → components/drawSmtEquipment.ts / components/drawInspectionPanorama.ts → drawPlanarVisorFilm.ts; components/drawVisorOverlay.ts는 해당 장면만 8개 접점·06 대상으로 표시한다. 검증: cinemaSmtLine.test.ts.

- 정보창 연출은 사용자 제공 4종 HUD 참고 이미지에 맞춰 청록색(#00f5ed) 단선 외곽·비대칭 절단 모서리·굵은 탭·사선 해칭을 사용한다. 정보 콘솔의 설비/분석에는 command/analysis, 바이저 열원에는 sensor, 평면 바이저에는 telemetry 프레임을 적용한다. 상하 장식 깊이는 큰 창에서도 제한하여 제목과 수치를 침범하지 않는다. 기존 시간 기반 외곽선 생성·타이핑·포커스·경고 텍스트를 유지한다. 영향 경로: components/infoPanelFrame.ts → components/drawInfoPanel.ts → drawConsoleFilm.ts / components/drawVisorReadout.ts / drawPlanarVisorFilm.ts.

### Cinema prototype (/cinema)

- 온습도 ZONE 카드는 위 ZONE 01~05·아래 ZONE 06~10을 5개씩 고정 배치한다. 기준 anchor는 x=200+220×열, y=185/580이며 각기 다른 6.2~7.55초 주기로 상하 5·좌우 2 논리 좌표, 깊이 4와 작은 기울기를 더해 부유한다. 선택 카드의 확대는 최대 1.07배로 제한하고 흔들림을 줄인다. 중앙은 온도(430,390)·습도(850,390), 반지름 132의 투명 원형 계기 두 개를 고정한다. 첫 선택 때 외곽 분할 링·눈금·수치 아크를 순서대로 조립하고 이후 센서 선택에서는 계기를 확대·축소하지 않는다. 바깥 분할 링과 안쪽 장식 눈금은 서로 반대 방향으로 회전하며 센서 교대 때 연속적으로 회전 가속을 더한다. 측정 눈금·값 아크·관리 범위·문자는 고정 방향으로 읽는다. environmentLayout.ts의 연결선은 카드의 실제 배율·기울기를 반영해 가장 가까운 원형 계기의 위/아래 테두리에 닿고, 중앙 두 계기도 짧은 연결선으로 이어진다. 밝은 중심선·부드러운 외곽·양 끝 접점·이동광을 유지하고 공통 장면 시간으로 일시정지·배속·역방향 탐색을 재현한다.

- 독립된 연출 비교 화면. 온습도 모니터링(52초) → 기어 연동(28초) → 설비 스캔(22초) → 지표 펼침(32초) → 변화 추적(24초) → 정보 콘솔(28초) → 바이저 3D(48초) → 바이저 평면(32초) → 마운터 분석(28초) → 차트 분석(28초) → 코너 전개(40초) → 투명 설비 분석(36초) → 살아 있는 공정망(32초) → 에너지 파동(32초) → 제품 내부 검사(36초) → SPC 분석(40초)을 총 538초 순서로 반복한다. 데이터는 시뮬레이션이며 실제 SSE 연동은 아직 적용하지 않는다.

- 스캔·지표·사건은 초점을 받은 경로와 부착 라벨이 함께 전진한다. 온습도 모니터링은 위아래의 작은 ZONE 카드와 중앙 원형 온도·습도 계기 크기를 유지하며 선택 구역의 값·연결선을 갱신한다. 맞물린 기어는 접점을 유지하는 하나의 깊이 평면으로 접근하고 테두리 옆면을 드러낸다. 정보 콘솔은 코어 → 설비 정보창 → 분석창 → 동기 회전 순서로 초점을 옮기며, drawInfoPanel.ts의 focus 입력과 infoPanelFocusProjection이 정보창과 연결선을 같은 위치에 둔다.

- 온습도 모니터링(wave)은 52초다. 0~2.5초에 전체 구역을 표시하고 2.5~21.5초에 ZONE 01~10을 빠짐없이 각 1.9초씩 선택한다. 중앙 원형 계기는 2.5~3.4초에 조립된 뒤 계속 유지하며, 선택 센서 값과 연결선만 교대하고 마지막 0.65초에 사라진다. 위아래 카드 위치를 유지하며 23~26.14초에 안쪽의 24시간 그래프 10개를 순차 전개하고, 카드와 그래프는 34~35.5초에 함께 사라진다. 35~38초에는 상공에서 수직으로 내려다본 공장 열화상을 보여주고, 38~42초에 라인 입구로 하강한 뒤 42~46초에 설비 사이로 전진한다. 46~50초에는 다른 라인 쪽으로 선회하고 50~52초에 상공으로 오르며 사라진다. 표시 단계는 ENVIRONMENT_TIMING, 비행 경로는 environmentHeatmapProjection.ts가 같은 장면 시간으로 계산한다. 상단 장면 제목은 단계별로 한 개만 표시하고 히트맵에서는 온도 값만으로 정상·이탈·미확인 수를 집계한다. 센서의 전달값은 연출에 따라 바꾸지 않고 기본 데이터는 시연값임을 명시한다.

- 마지막 온도 히트맵은 기존 바이저 3D의 5개 SMT 라인·40대 설비를 그대로 사용하는 공장 공간이다. 별도 흰색 벽체나 방 모형을 추가하지 않는다. components/drawSmtFactory.ts와 factoryProject가 동일한 cameraOverride를 공유해 설비·열화상 바닥·센서 위치에 실제 원근을 적용한다. drawSmtFactory의 ground 옵션은 기본 표시 상태를 유지하며, 온습도 공간에서만 ground: false를 전달해 열화상 바닥 위에 설비를 그린다. 카메라는 처음에 모든 센서가 보이는 수직 상공 시점에 머물다가 설비 높이보다 높은 경로로 하강·전진·선회한다. 위치는 구간별로 부드럽게 보간하고 방향은 끝 시점의 yaw를 최단 각도로, pitch를 직접 보간한다. 선회 중 바라보는 점이 카메라 바로 아래로 접근해 다시 수직 하향으로 꺾이는 현상을 방지한다. 비행 중 화면 밖이나 카메라 뒤로 나간 센서의 라벨은 표시하지 않는다.

- 열화상은 10개 센서 지점 사이를 거리의 세제곱 역수(IDW, power 3)로 보간하며 색이 청→녹→황→적 순으로 부드럽게 번진다. 센서 위치에서는 원래 온도를 그대로 보존하고 보간값도 유효 센서의 최솟값~최댓값 안에 둔다. 구역별 관리 범위와 별개로 모든 공간에 같은 절대 온도 °C 범례를 적용한다. 결측 센서는 보간에서 제외하고 센서 라벨에 ?와 --°C를 표시하며, 전체 센서가 결측이면 열화상은 중립 회색이다. 화면의 “예시 배치 / 센서값 보간” 안내로 설치 공간과 보간 온도의 성격을 명시한다. 저해상도 열화상은 센서값·위치·공간 범위·범례 입력이 바뀔 때만 캐시를 다시 만들며, 재생 중에는 센서 위치에서 퍼지는 마스크를 갱신한다. components/drawEnvironmentThermalGround.ts는 캐시한 이미지를 18×12 격자의 삼각형으로 나눠 같은 공장 카메라에 투영한다. 합성 버퍼와 격자 정점은 재사용하고 near plane 뒤의 정점이 포함된 삼각형·화면 밖 삼각형은 제외한다.

- 공간의 센서 설명창은 infoPanelFrame의 telemetry 외곽·탭·해칭과 drawEnvironmentLink의 강조 연결선을 실제로 재사용한다. 설명창 내부는 배경을 채우지 않아 설비와 열화상이 그대로 보인다. 센서 핀은 공장 투영 후 화면 오프셋을 적용하며 라벨은 회전하지 않는 화면 좌표에서 배치한다. environmentHeatmapLabels는 입력 센서 순서를 유지한 88×38 라벨을 기본 센서 위쪽 위치에 두고, 겹치면 가장 가까운 빈 후보를 선택해 최소 4 논리 좌표 간격을 확보한다. 설치 공간·제목·온도 범례의 영역을 침범하지 않도록 화면 안에서 라벨을 배치한다.

- 온습도 영향 경로: zoneEnvironment.ts(입력·관리 범위 판정·상하 고정 anchor·52초 단계) → environmentGauge.ts(고정 원형 배치·링 조립·연속 회전) / environmentLayout.ts(카드·그래프·원형 테두리 연결점) → components/drawZoneEnvironment.ts(카드·계기 조립) / components/drawEnvironmentGauge.ts(측정 아크·관리 범위·외곽 회전) / components/drawEnvironmentLink.ts(강조 연결선); temperatureHistory.ts(24시간 창·중복/누락 처리·공통 눈금) → components/drawZoneTemperatureHistory.ts(상하 카드 안쪽 이력 그래프). environmentHeatmap.ts는 센서 설치 좌표·공통 온도 범례·IDW 보간을, environmentHeatmapProjection.ts는 상공→하강→전진→선회 카메라·factoryState·센서 투영·라벨 충돌 회피를 담당한다. components/drawEnvironmentThermalField.ts(색 필드 캐시·노출 마스크) → components/drawEnvironmentThermalGround.ts(18×12 원근 격자·합성 버퍼) → components/drawEnvironmentSpace.ts(drawSmtFactory와 같은 원근으로 공간 조립) → components/drawEnvironmentHeatmap.ts(센서 가시성·라벨·범례) 순서로 연결한다. components/drawEnvironmentSensorCallout.ts는 infoPanelFrame.ts의 telemetry 프레임과 drawEnvironmentLink.ts를 공유한다. drawWaveFilm.ts가 단계별 제목·온도 통계·장면을 구성하고 filmProgram.ts가 52초 재생·30초 그래프 미리보기를 등록한다.

- 온습도 데이터 계약: zones에는 id/name/temperature/humidity/temperatureRange/humidityRange와 선택적인 temperatureHistory: { at: Unix 밀리초, value: number | null }[]를 전달한다. 선택적인 historyEnd는 공통 24시간 창의 끝이며 생략하면 전달 이력 중 가장 최근 시각을 사용한다. 이력이 없으면 대기 문구를 표시하고 null·비유한 값·2시간을 넘는 샘플 공백은 선으로 연결하지 않는다. 현재 측정값의 null·비유한 수·물리 범위를 벗어난 습도는 정상 판정에서 제외한다. 공통 플레이어 데이터 API는 아직 설계 단계다. wave ID와 온도계/물방울 메뉴 아이콘은 유지한다. cinemaEnvironmentGauge.test.ts는 고정 크기·원형 접점·연속 회전·정지/역방향 재현을, cinemaZoneEnvironment.test.ts·cinemaTemperatureHistory.test.ts·cinemaEnvironmentHeatmap.test.ts는 상하 5개 배치·중앙 연결점·그래프 경계·값 전달·누락·시간 창·역방향 탐색·단계 순서·보간·공통 색 범례를, cinemaEnvironmentHeatmapProjection.test.ts는 실제 factoryProject와의 일치·상공 센서 가시성·설비 위 비행 경로·시점 연속성·라벨 간격을 검증한다.

- 바이저 3D는 평면과 같은 8공정 순서의 5개 라인·40대를 원근 공간에 유지한다. 정면의 기준은 PCB 로더가 있는 라인 입구다. 로더를 가까이 두고 스크린 프린터→SPI→마운터→MAOI→리플로우→AOI→언로더가 화면 안쪽으로 이어지며, 5개 라인은 좌우로 나란히 놓인다. 카메라는 낮은 원근 시점으로 통로를 따라 이동하며 전체를 한 화면에 축소하지 않는다. 48초 동안 LINE 01 리플로우→LINE 03 MAOI→LINE 05 마운터를 방문한다. 각 16초 구간은 0~3초 입구, 3~4초 통로 진입, 4~6초 전진, 6~12초 진단, 12~14초 입구 후퇴, 14~14.7초 라인 중심 복귀, 14.7~16초 입구 횡단 이동이다. 설비 영역을 가로질러 다음 라인으로 이동하지 않는다. 카메라 앞 절단면을 통과하는 바닥·면·선은 클리핑하고 조작면의 반대편에는 글자 없는 후면을 그린다. 추적과 연결점은 같은 카메라를 사용한다.

- 차트 분석의 선택 막대/파이 조각은 앞으로 다가왔다가 돌아간다. 막대의 원래 기준선·목표와 기준 윤곽은 남겨 확대가 수량 증가로 읽히지 않게 한다. 선택 부품에서 나온 연결선은 투영 후 실제 좌표를 사용하고 데이터 비율은 유지한다.

- 같은 치형 간격을 가진 기어 3개가 접점을 공유한다. 인접 기어는 반대 방향으로 돌고 잇수 비율로 속도를 맞추며, 내부 문자는 고정해 가독성을 유지한다.

- 온도·생산량·양품률이 회전 흐름을 따라 순차적으로 드러난다. 위험 신호와 연결선도 동일한 장면 시간축을 사용한다.

- 스캔은 공정의 이상 설비로 시선을 모으고, 펼침은 숫자 자체를 차트로 변형해 종합 화면으로 연결하며, 추적은 워크오더의 공정 진행과 실적을 보여준다. 연출마다 관찰 목적과 시각적 변화를 구분한다.

- 지표 펼침은 32초 동안 큰 숫자 카운트업 → 동일한 빛 조각의 차트 변형 → 곡선 이동·축소 → 생산 종합 순서로 진행한다. 고정된 네 방향 전개는 사용하지 않는다. 0~2초 도입 후 생산 달성 87.4%, 양품률 96.4%, 사이클 8.2 s, 생산 잔여 183 EA를 6초씩 중앙에서 읽는다. 각 슬롯에서 0으로 등장한 숫자는 0.55~1.95초에 목표값까지 증가하며 끝으로 갈수록 감속한다. 소수점 한 자리와 정수 표기를 유지하고, 자릿수가 늘어도 소수점과 단위 위치를 고정한다. 목표값을 2.5초까지 유지한 뒤 2.5~4초 차트 변형·4~5.7초 정착으로 이어지며, 완성된 차트는 두 열의 서로 다른 크기와 높이로 누적한다. 26~30초에 목표 1,450−실적 1,267=잔여 183 EA를 차트 사이에 연결하고 30~32초 마무리한다. 이전 차트는 새 지표 판독 중 밝기를 낮추고 종합에서 복원한다.

- 펼침의 생산 달성은 실제/목표 비율의 분할 막대, 양품률은 96.4% 링과 기준 99.2% 표시, 사이클은 0~10초 눈금 위 8.2초 실측·7.1초 기준, 잔여는 실적과 잔여로 나뉜 생산 계획 막대다. 숫자 윤곽의 720개 점이 차트의 같은 점으로 연속 이동하며 색·형태·위치를 연결한다. 차트는 실제 값의 비율을 지키고 새로운 추세값을 만들지 않는다. 배경은 투명하며 기존 절단형 정보창의 윤곽과 탭만 차트가 완성될 때 조립한다.

- 펼침 영향 경로: unfoldMetrics.ts(수치·카운트업 표시값·32초 상태·차트 정착) → ribbonNumberGeometry.ts(기존 숫자 윤곽 공유) / metricMorphGeometry.ts(증가하는 숫자 점·수치 비율의 차트 점·연속 변형) → components/drawUnfoldMetric.ts(빛 조각·숫자 두께·투명 윤곽) / drawMetricChart.ts(4종 차트 눈금·기준선·주석) → drawUnfoldFilm.ts(순차 조립·종합 연결). 카운트업은 공통 시간에서 계산하고 지표마다 최근 표시값의 윤곽만 캐시하며, 목표값에 도달하면 차트 변형의 원본 점을 그대로 사용한다. filmProgram.ts와 FilmChapterIcon.tsx가 메뉴·32초 재생·28초 미리보기를 연결한다. cinemaUnfoldMetrics.test.ts와 cinemaMetricMorph.test.ts는 수치 정합·증가 순서와 소수 정밀도·숫자/차트/이동 순서·정착 누적·변형 끝점·정지/역방향 탐색을 검증한다. drawRibbonNumber.ts의 기존 숫자 표현은 같은 윤곽을 재사용한다.

- components/drawInfoPanel.ts는 위치·크기·제목·행 데이터·문자 속도·로컬 시간을 받아 박자형 텍스트와 커서를 그린다. drawGear.ts는 기존 기어 연동 장면에서도 공유한다. drawRotor.ts는 분할 링·타원 궤도·스캔 회전을 제공한다. 모든 부품은 자체 타이머 없이 전달받은 시간으로 그리므로 배속·일시정지·탐색과 함께 동작한다.

- 바이저 시점은 사용자 참고 영상 [All Iron Man HUD Scenes (up to Endgame)](https://www.youtube.com/watch?v=E7-o6a0OUHY)의 대표 구간(0:10, 3:18, 8:16, 13:14)을 관찰한 뒤 만든 독립 벡터 연출이다. 영상 파일과 영화 이미지는 포함하지 않는다. 주변 곡선 계기, 물체에 붙는 타깃 표시, 초점에 따른 정보 강조를 적용한다.

- 생산 라인은 x/y/z 좌표를 가진 공간이다. 바닥·천장·벽·구조물·설비를 동일한 원근 카메라로 투영하며, 카메라의 이동과 회전에 따라 가까운 물체가 크게 이동하고 먼 물체는 작게 움직인다. 확대는 카메라가 설비 쪽으로 전진하는 동작이며, 설비 윗면·옆면과 앞뒤 겹침이 깊이를 드러낸다. 선·면과 거리별 명암으로 공간을 표현한다.

- 대상 괄호는 설비 부피의 투영 경계에서 계산하고 연결선은 같은 3D 열원 좌표를 사용한다. 시야 가장자리 계기는 바이저 좌표에 남는다. 중앙은 탐색 → 고정 → 접근 → 이상 분석 → 정상 복귀 순서로 읽으며, 강조색은 상태 변화 때만 cyan에서 amber로 이동한다.

- drawVisorFilm.ts는 시간과 초점·데이터를 조립한다. inspectionSpace.ts는 카메라·원근 투영·시야 앞면 클리핑·설비 위치를 공유하고, drawInspectionRoom.ts는 공간, drawInspectionField.ts는 깊이 순서의 설비 면을 그린다. drawVisorOverlay.ts는 주변 계기, drawTargetReticle.ts는 추적 괄호를 제공한다. 원근 축소·이동 시차·클리핑·전체 카메라 경로는 cinemaInspectionSpace.test.ts에서 검증한다.

- 바이저 3D 정보는 drawVisorReadout.ts의 VISOR_READOUT_DATA에서 읽는다. SMT 03은 박스형 온도·냉각 정보, SMT 04는 투명한 두께와 회전 아크가 있는 품질 링(1,262/1,280 = 98.6%), SMT 01은 3개 시간대의 가로 입체 막대(860/720/940 EA, 시간당 목표 900 EA, 공통 축 0~1,000 EA)를 펼친다. 각 부품은 360×320 안에서 3초 내 수치가 완성되며, 연결점은 부품의 실제 테두리 좌표에서 가져와 확대 투영 후 연결한다. 색상 테마·질감·배속·탐색 시점은 기존 플레이어와 공유한다.

- 바이저 평면의 냉각부 온도·팬 출력·양품률과 상태는 visorTelemetry.ts의 같은 시뮬레이션에서 읽으며, 추세선도 그 함수의 과거 60초를 그린다. 냉각 중에는 COOLING을 유지하고 기준 온도 복귀 후에만 STABLE/VERIFIED를 표시한다. drawPlanarVisorFilm.ts와 drawInspectionPanorama.ts가 정면 생산 라인의 이동과 리플로우 06 냉각팬의 열원·추적 경계를 함께 계산한다.

- 바이저 3D 영향 경로: smtLine.ts(평면·3D 공통 8공정) → smtFactory.ts(5라인·40대 위치·입구 이동 경로·공정축을 깊이로 변환하는 factoryWorld·추적 경계) → components/drawSmtFactory.ts / drawSmtEntrance.ts(입체·PCB 투입면) / drawSmtEquipment.ts / drawProjectedFilmSurface.ts(공통 조작면 도형·원근 표면) → drawVisorTourFilm.ts(장면 조립) / drawVisorReadout.ts(선택 라인·설비명과 박스·원형·가로 막대). filmProgram.ts는 48초와 입구 미리보기 1.5초를 사용한다. 검증: cinemaSmtFactory.test.ts에서 40대 고유성·공정 깊이 순서·입구 원근 크기·라인 좌우 순서·통로 여유 거리·카메라 이동 연속성·진단 추적 정합을 검사한다.

- 바이저 3D에서 직접 탐색 버튼·마우스 조작은 현재 시점을 유지하며 자동 시간을 정지한다. 왼쪽 드래그는 시점 회전, 휠은 거리 조절, Shift 또는 오른쪽 드래그는 바닥 이동, 짧은 클릭은 가장 가까운 설비 본체 선택이다. 선택은 시안 입체 테두리와 라인·공정 순서·설비명으로 표시한다. 5개 라인·40대 목록과 선택 설비로 이동 버튼은 화면 밖 설비 접근 및 선택 설비 중심 회전을 제공한다. 입구 시점은 최초 로더 앞 시점을 복원하고, 자동 투어/재생은 수동 시점을 해제하고 정지했던 시간에서 재개한다. 장면 선택·타임라인 탐색·처음부터·메인 메뉴에서도 수동 선택을 해제한다. 방향키 회전, Shift+방향키 이동, +/- 거리 조절, Home 입구, Escape 선택 해제, F 선택 설비 이동을 지원한다. 다른 연출은 기존 화면 클릭 재생·정지를 유지한다.

- 직접 탐색 영향 경로: smtFactoryInteraction.ts(orbit 카메라·범위 제한·ray와 본체 교차 선택) → useSmtFactoryInteraction.ts(렌더 ref와 선택 상태) → SmtFactoryExplorer.tsx(포인터 캡처·6px 드래그 구분·키보드·휠) / SmtFactoryControls.tsx / smtInteraction.module.css(선택·복귀 UI) → SignalFilm.tsx / useFilmPlayback.ts(조립·시간 정지·장면 전환) → drawSignalFilm.ts / drawVisorFilm.ts / drawSmtExploreFilm.ts(공통 설비 렌더·선택 테두리). filmViewport.ts의 동일 변환을 그리기와 클릭 역변환에 사용해 DPR·도크·초광폭 화면 가장자리에서도 선택 좌표를 맞춘다. cinemaSmtInteraction.test.ts는 40대 선택·가림·화면 가장자리·초점·회전/팬/줌 한계·자동 카메라 인계를, cinemaFilmViewport.test.ts는 7가지 화면과 DPR 1/2의 포인터 역변환을 검증한다.

- 바이저는 하단의 '바이저 3D'(원근 공간 아이콘)와 '바이저 평면'(좌우 이동 아이콘)이라는 두 개의 독립 메뉴로 바로 선택한다. 각 항목은 visor/visorPan 장면과 고정된 space/pan 렌더 방식에 연결된다. 표시명은 filmProgram.ts에서 가져와 메뉴·현재 장면·접근성 이름을 통일한다.

- 차트 분석은 productionSnapshot.ts의 같은 생산 스냅샷을 막대·선·영역·산포·파이 형식으로 표시한다. 파이 각도는 수량/합계로 계산하고 파이 고정 선택 시 기존의 중심이 채워진 입체 파이 연출을 유지한다. `bars` 장면은 이 차트 데이터와 분리되어 마운터 설비의 픽업률·로스율·인식 오류율·사이클타임·노즐 불량·헤더 불량을 표시한다.

- drawBarChart.ts는 채널별 T1~T5 헤더, 48단 발광 스트립, 평행 빛 레일, 국소 눈금과 목표 표시로 생산량을 그린다. 3D에서는 각 층의 측면과 윗면이 투명하게 이어지고, 2D에서도 분할 발광과 스캔은 유지한다. 스캔은 빛만 움직이며 수량을 임의로 바꾸지 않는다. 선택 막대는 원래 윤곽과 공통 0 기준을 남기고 앞으로 확대되며, 함께 움직이는 눈금은 값과 목표 범위까지 표시해 고정 채널 헤더를 침범하지 않는다. 오른쪽에는 합계·목표 대비 달성률·부족량과 분할 게이지, 아래에는 라인 목표·전체 달성률·목표 도달 라인 수를 표시한다.

- 차트 분석 영향 경로: productionSnapshot.ts(생산량·목표) → drawMultiChartFilm.ts(자동 순환·선·막대·영역·산포) / drawPieFilm.ts(기존 파이 고정 연출) → components/drawBarChart.ts / drawPieChart.ts. 마운터 분석 영향 경로: mounterAnalysis.ts → drawMounterAnalysisFilm.ts. 모든 움직임은 기존 재생 시계 하나를 사용한다.

- drawPieChart.ts는 두께 있는 반투명 유리 조각이 부상하며 조립되고, 회전 뒤 선택 조각이 바깥과 위로 분리되는 입체 파이 부품이다. 윗면·절단면·곡면의 원근과 깊이 순서, 가장자리 반사광과 바닥 반사로 부피를 드러낸다. 막대와 파이는 데이터·위치·크기·선택·시간을 받아 다른 장면에도 사용할 수 있고 파이는 두께와 기울기도 받는다. 두 부품은 실제 그려진 요소의 연결점 좌표를 반환한다.

- 차트 장면은 drawChartStage.ts의 낮은 밝기 공간을 공유하고, 정보창 테두리 없이 차트 자체가 주인공이 된다. drawBarFilm.ts / drawPieFilm.ts가 도입 → 전개 → 선택 → 설명 → 정리의 시간을 조립한다. 배속·정지·탐색은 기존 공용 시계를 따른다.

- 막대·파이 장면의 연출 설정에는 각각 2D 평면 / 3D 입체와 입체 두께 40~160%를 제공한다. 기본은 3D, 두께 100%. 2D에서는 측면과 두께를 없애고 파이를 정면 원형으로 그리며, 선택 대상의 접근·확대·복귀는 유지한다. 두께는 3D에서만 조절하며 2D로 전환했다 돌아오면 선택한 두께를 복원한다. 데이터·현재 재생 위치·정지 상태를 유지하여 같은 시점을 비교할 수 있다.

- 차트 설정 영향 경로: chartPresentation.ts(공유 형태·두께 범위) → FilmChartControls.tsx(현재 차트의 설정) → useFilmPlayback.ts(막대·파이 독립 상태) → drawSignalFilm.ts → drawBarFilm.ts / drawPieFilm.ts → components/drawBarChart.ts / drawPieChart.ts. 장면 전환·배속·처음부터 재생 시 유지하고 새로고침 시 기본값으로 돌아온다. 화면 전체 질감 설정은 차트 형태와 별개로 적용한다.

- 파이 장면은 왼쪽의 큰 입체 조각과 오른쪽의 선택 비중에 시선을 모은다. 선택 조각은 앞쪽 오른편으로 회전한 뒤 들려 올라오며, 그 조각의 실제 투영 좌표에서 설명으로 연결선을 잇는다. 전체 합계와 선택 비중·수량을 순차적으로 드러내고, 나머지 라인은 하단의 짧은 요약으로 표시한다. 유리 조각의 두께 표현은 장면 부품 자체의 재질이며, 공통 화면 질감 설정과 별도로 유지한다.

- 코너 전개는 생산 달성 → 양품률 → 설비 가동 → 사이클 타임을 중앙에 한 개씩 확대 표시한다. 각 정보는 1.6초에 걸쳐 다가와 판독 시간을 주고, 곡선을 따라 깊이 방향으로 물러나며 오른쪽 위 → 오른쪽 아래 → 왼쪽 위 → 왼쪽 아래 순서로 정착한다. 코너에서는 좌우 약 40도·상하 약 7도로 회전해 화면 중앙에 가까운 가장자리가 더 멀고 작게 보인다. 왼쪽 면은 오른쪽 가장자리가, 오른쪽 면은 왼쪽 가장자리가 안으로 들어가는 대칭 구조다. 먼저 이동한 정보는 유지한다. 네 정보가 모두 정착한 뒤 29.2초부터 중앙에 생산 종합을 확대하고, 37.5~40초에 전체 정보가 뒤로 물러나며 사라진다.

- 코너 전개 영향 경로: cornerSequence.ts(4개 데이터·목표/실적·위치·공용 시간) → drawCornerFilm.ts(투영·이동 잔상·연결선·최종 배치) → drawCornerReadout.ts(4가지 정보 부품), drawHolographicCore.ts(원형 중앙 종합), drawCornerField.ts(화면 전체 광학 배경). 배경은 방사선 없이 희미한 곡선 8개만 남기고 조명과 입자로 공간감을 표현한다. 연결점은 정보 면의 실제 윤곽에서 가져온다. 중앙의 183 EA는 목표 1,450−실적 1,267에서 계산하며 생산 달성 87.4%와 같은 원본을 사용한다. filmProgram.ts와 FilmChapterIcon.tsx가 독립 메뉴·40초 반복·전체 연속 재생에 연결한다.

- 마지막 중앙 정보는 보라빛 플라스마 링과 청록색 눈금·분절 링이 겹치는 원형 코어다. cornerCoreGeometry.ts의 같은 원근 투영으로 앞뒤 테두리·투명 측면·눈금·네 연결점을 계산하고, 전달된 장면 시간으로 링의 역방향 회전과 세 개의 밝은 파동을 움직인다. 값·단위·목표 달성률은 읽기 영역에 고정한다. 29.2~31.8초 접근·확대와 37.5~40초 후퇴·축소를 유지하며, 코어의 440×440 범위를 기존 네 귀퉁이와 겹침 검사한다. drawHolographicCore.ts는 제목·값·단위·진행률·설명과 시간을 받아 다른 장면에서도 재사용할 수 있다.

- 코너의 실제 원근 좌표는 cornerProjection.ts가 위치·깊이·회전과 공통 소실점에서 계산한다. drawProjectedFilmSurface.ts는 재사용 캔버스에 그린 면·글자·차트 전체를 같은 격자 투영으로 합성하고, 연결점도 동일한 투영 함수를 쓴다. filmThemeCanvas.ts에서 현재 색상 테마를 물려받으며, 시간 탐색과 일시정지 때도 같은 기하를 재현한다.

- 정착한 네 정보는 2.4초에 걸쳐 부유 움직임을 시작한다. 각기 다른 위상으로 상하 약 7·좌우 약 3.5 논리 좌표, 깊이 약 20과 작은 회전을 더해 천천히 흔들린다. 움직임은 장면 시간에서 계산하며 연결선도 같은 투영에 붙어 움직인다. 중앙 핵심 정보는 안정적으로 유지한다.

- 12~15번은 이후 이름으로 지정해 재사용할 수 있는 독립 장면이다. 공통 holoSpace.ts의 원근 좌표를 모델·선택 부위·빛의 경로·연결점에 함께 적용한다. 각 장면은 입력 데이터, 순수 시간 상태, 그리기 부품, 장면 조립 파일로 분리한다. 렌더러의 마지막 인자에 데이터 스냅샷을 전달할 수 있고 자체 타이머·네트워크 연결을 만들지 않는다. 현재 메뉴는 기본 시뮬레이션 데이터를 사용한다.

| 메뉴 / ID | 데이터·상태 | 재사용 그리기 부품 | 장면 조립 / 동작 |
| --- | --- | --- | --- |
| 13 살아 있는 공정망 / network | processNetwork.ts · ProcessNetworkData / DEFAULT_PROCESS_DATA | components/drawProcessNetwork.ts | drawProcessNetworkFilm.ts · 데이터로 병목 선택, 방향을 가진 흐름·대기 입자, 접근·원인 분석·회복값 보간·전체 복귀 |
| 14 에너지 파동 / energy | energyCore.ts · EnergyCoreData / DEFAULT_ENERGY_DATA, energyDashboard.ts(2막 타임라인·팔레트·패널 배치·이력/매트릭스/점검 파생값·7세그먼트 인코딩) | components/drawHudPanel.ts(모서리 컷 유리 패널·7세그먼트 숫자), components/drawEnergyRing.ts(중앙 링: 톱니 링 ↔ 쐐기·점 궤도 모프), components/drawEnergyHudBoard.ts(1막: 막대+면적, 속도계, 링 게이지, 육각 판독, 홀로그램 받침대), components/drawEnergyInfoBoard.ts(2막: 요약, 파형, 비율 링, 도트 매트릭스, 점검표+그라데이션 바, 산형 추세) | drawEnergyCoreFilm.ts · 0~15초 사이언 HUD 대시보드(네 모서리 유리 패널이 밖에서 미끄러져 들어오고 링이 조립), 15~17.4초 링이 제자리에서 보라·마젠타·오렌지 인포그래픽으로 모프(톱니 → 점 궤도, 분절 호 → 쐐기)하며 패널이 교체, 17.4~30초 2막, 30~32초 페이드. 2초부터 4초마다 전력 → 생산 → 효율 채널을 순환하며 각 패널의 값·바늘·매트릭스가 그 채널을 따른다. 상단 중앙 7세그먼트 판독 띠는 두 막 공통. 배경은 두 막 모두 공통 기본 바탕 #040b10에 HUD 액센트(hud.line)를 4~16% 섞은 그라디언트와 액센트 격자·점 매트릭스만 쓰고 2막에서 틴트만 조금 깊어진다. 장면 전용 남색/보라 배경은 쓰지 않는다(테마 변환기가 액센트만 바꿔 어떤 테마에서도 같은 바탕이 유지되도록). 보라·마젠타는 패널·링·채널 색에만 남는다. 검증: cinemaEnergyBackdrop.test.ts, cinemaFilmFingerprint.test.ts. |
| 15 제품 내부 검사 / product | productInspection.ts · ProductInspectionData / DEFAULT_PRODUCT_DATA | components/drawProductCutaway.ts | drawProductInspectionFilm.ts · 하우징·엔드캡 분리, 축·베어링·권선 검사, 실제값과 공차 비교, PASS/FAIL과 종합 판정 |
| 16 SPC 분석 / spc | spcTypes.ts · SpcData / spcData.ts · DEFAULT_SPC_DATA / spcStatistics.ts / spcScene.ts | components/drawSpcControlCharts.ts · drawSpcHistogram.ts · drawHolographicCore.ts | drawSpcFilm.ts · X̄–R 이상 부분군 확인 → 관리도 후퇴·기울임 → 실측 히스토그램 접근 → 양측 차트 후퇴·중앙 Cpk 코어 확대 → 전체 복귀 |
| 17 CCTV 감시 / cctv | cctvScene.ts · CCTV_CAMERAS(9대 실외·캠퍼스 시점: 정문 게이트·주차장·사거리·사무동 외벽·옥상 스카이라인·물류 야드·보행로·로비 입구·외곽 담장(IR)) / 원통 벽 기하(반지름 1400, 축은 눈 뒤 z −1150, 패널 간격 14°, 330×186) / cctvTourAt(진입 2.6초 → 카메라별 4.2초 슬롯 9개: 이동·접근·판독·후퇴 → 1.4초 접힘 → 고정 다중 화면 12.6초 → 퇴장 1.6초, 총 56초) / 수동 상태(turn·selected) / cctvPick·settle·step | (렌더러 내부) 거리·건물·차량·보행자가 있는 카메라별 합성 영상 9종과 공통 CCTV 오버레이(REC·타임스탬프·스캔라인·글리치·객체 추적 박스(PERSON/VEHICLE + 신뢰도)·중앙 카메라 레티클·신호 막대) | drawCctvFilm.ts · 관제실 배경(소실점 바닥 격자·곡선 레일 2개)과 홀로 투영으로 오목 벽 위 패널을 그리고, 가운데 카메라는 벽 법선 방향으로 300 당겨 확대·강조한다. 수동 모드(CctvExplorer.tsx / useCctvInteraction.ts): 드래그·휠로 벽 회전, 놓으면 가장 가까운 카메라에 정착, 클릭·방향키·숫자키로 선택, 자동 순찰 버튼으로 복귀. 수동 중에는 필름 시계를 멈추되 영상은 벽시계(live)로 계속 움직인다. |

- SPC는 같은 크기의 부분군 2~10개 측정값, 최소 2부분군을 받는다. 기본 시뮬레이션은 외경 25부분군×5개=125개, LSL 9.950mm·USL 10.050mm·설정 Cpk 목표 1.33이다. 군 평균/범위, 3σ 관리한계, 군내 σ=R̄/d₂, Cp=(USL−LSL)/(6σ), Cpk=min((USL−평균)/(3σ),(평균−LSL)/(3σ))를 원시 측정값에서 계산한다. 공식은 [NIST X̄–R 관리도](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc311.htm), [NIST 공정능력](https://www.itl.nist.gov/div898/handbook/pmc/section1/pmc16.htm), d₂/d₃ 상수는 [Minitab 계수표](https://support.minitab.com/en-us/minitab/help-and-how-to/quality-and-process-improvement/control-charts/how-to/variables-charts-for-subgroups/r-chart/methods-and-formulas/estimating-sigma/)를 따른다.

- SPC의 관리한계는 전달된 모든 부분군에서 추정하고 이탈 부분군을 임의로 제외하지 않는다. 관리도에는 UCL/CL/LCL, 히스토그램에는 별도 입력인 LSL/USL과 실제 평균을 표시한다. 규격과 실측 범위를 포함한 12개 등간격 구간에 모두 집계하며 최댓값도 마지막 구간에 포함한다. 기본값은 SG-18 평균만 관리한계를 벗어나며 규격 밖 측정값 2/125개, Cp 1.517·Cpk 1.189이다. 정규성은 검증하지 않았고 3σ 한계 이탈 검사만 제공하므로 공정능력 합격을 단정하지 않는다. 공정 불안정은 참고값으로 표시하고 0군내분산은 Cp/Cpk를 산출 불가로, 음수 Cpk는 음수 그대로 보여준다. 불완전 입력은 전체 오류로 반환한다.

- SPC는 측정선이 쌓임 → 이탈 부분군 확대 → 실측 분포의 입체 막대 상승 → 공정능력 종합으로 시선을 옮긴다. 관리도는 계산된 UCL/LCL 사이에 투명한 범위 면을 두고, X̄는 중심선 편차·R은 0에서의 범위를 가는 기둥과 빛의 선으로 표현한다. 선의 앞쪽 좌표는 실측값이며 뒤쪽 5px 두께는 재질 표현이다. 순차로 그리는 선 끝에는 주사광을, 이탈점에는 앰버 선·십자 표적·한계 초과 길이를 표시한다. 선택 부분군의 원시값·평균·범위·실제 UCL 초과량은 기존 투명 절단형 정보창에서 읽고 연결선은 투영된 실측점에 붙인다. 수집 정보와 상세 정보는 순차로 사라지고 나타나 같은 위치에 글자가 겹치지 않는다.

- SPC 히스토그램은 실측 빈도에 맞는 앞면과 밝은 상단·측면을 사용하고 빈도 숫자가 막대와 함께 증가한다. LSL/USL은 앰버 게이트, 규격 내는 투명 청록 면, 규격 밖은 옅은 앰버 면으로 구별한다. 하단 원시 측정점은 실제 측정값의 가로 위치를 유지하며 겹침만 세로 줄로 분산한다. 규격 밖 원시점만 앰버로 칠하고 일부만 규격을 벗어난 구간의 막대 전체를 불량으로 표시하지 않는다. 세 단계 진행선과 공정능력 코어의 양옆 연결점은 공통 장면 시간을 따르며 실제 데이터·통계·40초 카메라 순서는 유지한다.

- SPC 영향 경로: spcTypes.ts(측정 규격) → spcData.ts(데모 입력) → spcStatistics.ts(통계·이탈·분포) → spcScene.ts(공통 시간·3D 면 투영) → drawSpcFilm.ts(연출 조립) → components/drawSpcControlCharts.ts(범위 면·한계·축) / drawSpcControlTrace.ts(측정선·순차 주사·이탈 표적) / drawSpcInspection.ts(선택 부분군의 투명 상세창) / drawSpcHistogram.ts(입체 빈도·원시 측정점) / drawSpcSequence.ts(단계 진행·코어 연결) / drawHolographicCore.ts(공정능력). 직접 렌더러에 SpcData를 전달할 수 있으며 플레이어 공통 데이터 API는 아직 설계 단계다. 코어의 선택적 progressLabel은 지수에 맞는 목표 문구를 제공하며 기존 달성률 문구의 기본 동작은 유지한다. cinemaSpcStatistics.test.ts는 수작업 계산·단위 변환·0변동·음수·경계 집계·오류 입력을, cinemaSpcScene.test.ts는 전 구간 표면 경계·축소·기울기·역방향 탐색을 검증한다.

- 공정 회복은 보간 비율만으로 완료를 표시하지 않고 라인 처리 능력이 요구량을 충족할 때 완료로 표시한다. 제품 공차는 경계를 포함해 판정하며 누락·유효하지 않은 측정값을 PASS로 바꾸지 않는다. 그래픽 모델은 연출용 도형이며 CAD나 실제 설비 모델을 불러온 것은 아니다.

- 구현: src/cinema/SignalFilm.tsx (화면 조립), useFilmPlayback.ts (재생과 탐색), FilmControls.tsx (장면 선택과 제어), filmProgram.ts (장면 목록과 시간 계산), drawSignalFilm.ts (장면 렌더러 연결), draw*Film.ts (개별 연출), components/ (재사용 연출 부품), filmDrawing.ts (색·글꼴·보간), drawGearTrain.ts (기어와 정보), gearGeometry.ts (접점·회전 관계), film.module.css (외곽).

- 변화 추적은 24초 동안 워크오더 생성 → PCB 로더·스크린프린터·SPI·마운터·MAOI·리플로우·AOI·언로더 → 불량 분리와 양품 생산량 누적 → 작업 실적 확정을 보여준다. 중앙에서 생성된 지시 정보창이 좌측 상단으로 이동하고 같은 PCB 시리얼이 실제 설비 모양 아래의 흐름선을 따라 이동한다. MAOI는 마운터 뒤의 광학 검사다. 시안은 생산 흐름·양품, 앰버는 검사 불량이며 정보창 내부는 투명하고 기존 절단형 윤곽·탭을 유지한다.

- 변화 추적의 현재 장면 반복은 처음 진입할 때만 0~2.4초의 설비 등장과 지시창 이동을 보여준다. 이후에는 설비와 정보창이 완성된 2.4초부터 결과 표시가 끝나는 23초 직전까지 순환한다. 설비·집계 정보의 등장 투명도는 첫 PCB 투입 전에 완성하고, 반복 끝에서는 장면 암전에 진입하지 않는다. 매 순환에서 같은 시연 워크오더의 PCB 투입·검사·실적을 재생하며 누적값을 실제 생산 실적으로 이월하지 않는다. 전체 연속은 기존 24초 후 정보 콘솔로 이동하고, 장면 재선택과 처음부터 재생은 0초 도입을 다시 표시한다. workOrderTraceTiming.ts의 TRACE_TIMING·TRACE_LOOP를 filmProgram.ts와 연출이 공유하며, cinemaTraceLoop.test.ts와 cinemaFrameState.test.ts에서 다중 반복·시간 초과분·설비 및 정보창 유지·암전 방지·전체 연속을 검증한다.

- 변화 추적의 시연 워크오더 WO-260908-001은 지시 120 EA다. 0.6초 생성, 2.4초부터 0.06초 간격 투입, 공정당 1.25초 이동, 19.54초 마지막 언로드로 양품 116 EA·불량 4 EA가 확정된다. SPI 납량 부족 1개, MAOI 부품 위치 편차 2개, AOI 납땜 브리지 1개를 검사 시점에 분리하며 후속 공정으로 보내지 않는다. 대기+재공+양품+불량=지시 수량, 공정 진입=통과+불량+재공을 유지한다. 생산량은 언로더를 통과한 양품만 세며, 아래 누적 그래프도 동일 시뮬레이션의 양품·불량 값을 사용한다. 실제 MES 데이터는 연결하지 않는다.

- 변화 추적 영향 경로: smtLine.ts(공통 8공정) → workOrderTrace.ts(워크오더·시리얼·검사 이력·순수 시간 상태) → components/drawWorkOrderProcess.ts(설비·공정 연결·통과 수량) / drawWorkOrderReadouts.ts(투명 지시창·집계·검사 알림·누적 그래프) → drawTraceFilm.ts(생성·PCB 이동·불량 분리·완료 연출). filmProgram.ts와 FilmChapterIcon.tsx가 기존 05 변화 추적 메뉴에 연결한다. cinemaWorkOrderTrace.test.ts는 수량 보존·공정 순서·검사 시점·불량 이후 공정 제외·정지와 역방향 탐색 재현을 검증한다.

## 참고 자료

- 설비 외형 참고 자료(2026-09-07): [ASYS 매거진 로더·언로더](https://www.asys-group.com/en/smt-solutions/handling/pcb-handling/line-loading-line-unloading), [Yamaha 프린터·마운터 제품군](https://global.yamaha-motor.com/business/smt/lineup/), [Koh Young SPI·AOI](https://kohyoung.com/en/solutions/), [Heller 1936 MK7 리플로우](https://hellerindustries.com/1936-reflow-oven/). 제품 사진을 배포 파일에 넣지 않고 구조적 특징을 자체 Canvas 도형으로 재구성한다.

- Magnific의 HUD 부품 모음(https://www.magnific.com/free-vector/futuristic-user-interface-elements-vector-set_10601013.htm)을 시각적으로 참고해 절단 링·분할 눈금·비대칭 정보창을 자체 SVG/Canvas 도형으로 재구성했다. 원본 이미지 파일을 사용하지 않는다. JarvisHoloGauge.tsx는 반사 테두리와 7px 뒤쪽 링으로 두께를 표현하고, JarvisMiniDial의 arcs/sectors/vernier/double/blocks 옵션은 실제 비율의 값 아크와 장식 회전을 분리한다. JarvisWave.tsx → drawJarvisVoiceField.ts는 같은 원근 안에서 13개 리본 면·교차선·이동광을 그리며 listening 상태에서만 실제 마이크 샘플을 반영한다. useFilmPlayback.ts → drawJarvisBackdrop.ts는 메인 전용 어두운 공간 배경을 그린다. jarvis.module.css와 jarvisStream.module.css가 중앙 파동 크기와 절단형 정보창을 담당한다.

- 이스터에그 순차 실행(2026-09-10): 아크 리액터 클릭 한 번에 우주선 → 구 감전 → 터빈 감전 → 큐브 감전·공전 → 스캐너 구체 비행 중 하나만 실행하고 마지막 다음은 처음으로 돌아간다. 자동 감전 타이머와 스캐너 클릭 비행은 제거한다. 재생 중 리액터 재클릭은 무시하며 큐브는 도킹 복귀까지 대기한다. 현재 표시되지 않거나 조작 중인 대상은 건너뛴다. Escape·페이지 숨김·언마운트 취소 시 실행 잠금을 해제한다. 영향: easterEggSequence → JarvisWave / ReactorMenuPrank / ScannerTeslaEffect; FilmMenuCubeView의 리액터 중복 입력 처리. 검증: cinemaEasterEggSequence.test.ts. 기존 자동 감전·스캐너 클릭 규칙을 대체한다.

- 중앙 기본값과 귀퉁이 초기 표시(2026-09-11): 중앙 문양(네온 HUD)을 저장값 없음·잘못된 저장값·저장소 차단·서버 렌더의 기본값으로 사용한다. 사용자가 명시적으로 저장한 기존 스타일은 유지한다. 큐브·구체는 위치 계산 후, 스캐너는 큐브 배치 후 나타나므로 터빈도 플레이어의 첫 프레임 준비(ready) 후 표시해 초기 HTML에서 혼자 먼저 나타나지 않게 한다. 영향: jarvisCenterBackground.ts / FilmTurbineMenu.tsx. 검증: cinemaCenterBackground.test.ts / cinemaTurbineMenu.test.ts.

- 진입 큐브 네온: hatcheryIntro.module.css에서 면별 pink #ff367c / cyan #28cdff / mint #39ffba / orange #ff983d / ice #d4f5ff / lime #e7ff52를 사용한다. 어두운 면 중심, 밝은 베벨, 면별 발광으로 입체감을 유지한다. 주변 SVG는 다중 분절 링·각도 눈금·회로 연결선과 이동 펄스를 낮은 대비로 배치한다. 장식은 --pass로 함께 사라지고 reduced-motion에서 정지한다. 영향: HatcheryIntro.tsx → hatcheryIntro.module.css. 기존 큐브 섞기·복원·도킹 시간축은 유지한다.

- 진입 첫 페인트: cinema/page.tsx는 인라인 가림 CSS → HatcheryIntro → SignalFilm 순서로 출력한다. 진입 화면이 닫힌 동안 뒤의 main은 opacity:0으로 렌더링·치수 측정을 유지하고, data-online=true가 된 뒤 드러난다. 이미 본 세션 및 reduced-motion 생략은 data-hatchery-intro-seen으로 예외 처리한다. 인트로 재생 결정은 `HatcheryIntro` 인스턴스의 ref에만 보관해 개발 모드 effect 재실행에서는 유지하고, 관리·AI 페이지에서 브라우저 뒤로가기로 돌아와 새 인스턴스가 생기면 sessionStorage를 다시 확인하여 인트로를 재생하지 않는다. 검증: cinemaHatcheryIntroMarkup.test.ts.

- 진입 도킹 인계: data-hatchery-intro가 존재하는 동안 도킹 큐브 shell은 visibility:hidden으로 치수만 유지한다. 부유·자동 면 회전을 대기하고, 비행 완료로 intro 속성이 제거되는 순간 도킹 큐브를 공개한다. 진입 spin의 잔여 회전은 비행 중 0도로 정렬한다.

- 첫 페인트 스크립트가 html에 설정하는 data-hatchery-intro-seen은 의도된 서버/클라이언트 속성 차이다. RootLayout의 html에만 suppressHydrationWarning을 적용하며 하위 화면의 hydration 검증은 유지한다. Next 로컬 가이드 preventing-flash-before-hydration.md의 루트 테마 패턴을 따른다.

- 터빈 시작/정지는 로그아웃/연출설정으로 교체한다. 로그아웃은 음성·카메라·재생을 종료하고 /?intro=1로 돌아간다. 연출설정은 구체 메뉴 상태를 바꾸지 않고 FilmSettingsDialog의 native dialog 모달로 기존 FilmControls를 연다. Escape·닫기와 포커스 복원은 모달에서 처리한다. 인트로는 HUD 준비와 큐브 복원 완료 후 진입 버튼을 활성화하며 클릭 전 자동으로 메인을 공개하지 않는다. 영향: turbineCommands → useFilmTurbine / TurbineBlade / FilmTurbineMenu → SignalFilm / FilmDock; hatcheryIntroTimeline → HatcheryIntro / hatcheryIntro.module.css.

- 축소 구체 정렬: 도킹 Y는 좌측 data-turbine-hub의 실제 중심 높이를 사용한다. 접힘 목표와 idle 축소는 현재 지름으로 같은 기준점을 계산한다. 사용자가 직접 드래그한 위치만 예외로 유지하고 접으면 정렬 위치로 복귀한다. 영향: globeRestingCenter → useFilmMenuGlobe. 검증: cinemaMenuGlobe.test.ts.

- 신호감지기 클릭은 easterEggSequence.play('scanner')로 상태 구체 비행·공전·순차 확대·복귀를 실행한다. 다른 이스터에그 재생 중 중복 실행하지 않고 리액터 순서는 유지한다. 호버 툴팁은 제거하며 연결 상세는 data-connection-detail로 전달한다.

- 연출 설정 영속성: cinema.playback.preferences.v1에 테마·질감·강도·재생 속도·방식·차트 표현·설비 대상을 저장한다. useFilmPlayback은 hydration 이후 최초 렌더 루프 준비 시 읽고 명시적인 설정 변경 때만 기록한다. 재생 위치·일시정지·카메라·음성 세션은 저장하지 않는다. 메뉴 배치는 기존 cinema.menu.layout.v1을 유지한다. 영향: filmPlaybackPreference → useFilmPlayback; 검증: cinemaPlaybackPreference.test.ts 및 설정 변경 후 새로고침.

- 운영자 영상의 거울 모드·얼굴 확대·블러도 cinema.camera.preferences.v1에 저장한다. 카메라 연결은 자동 복원하지 않는다.

- 중앙 배경 선택은 중앙 장면에서 제거하고 FilmCenterControls로 추출해 공용 FilmControls(연출설정)에 배치한다. 기존 centerBackgroundPreference 저장값과 실시간 반영을 유지한다. 인트로 진입은 중앙과 동일한 JarvisIgnition START 컴포넌트(compact)를 재사용하며 음성 대신 진입 콜백에 연결한다.

- 중앙 배경 시안 계기판(cyan-panel): 사용자 참조의 프레임·주계기·보조계기·눈금을 CyanPanelBackdrop SVG로 직접 그린다. 이미지·캡처 문구·워터마크를 사용하지 않으며 썸네일도 동일 SVG를 재사용한다. 연출설정의 중앙 배경에서 선택·저장하며 기존 네온/클래식 선택을 유지한다. 실제 카메라·리액터·입력 동작은 같은 컴포넌트를 유지한다.

- 중앙 배경 선택은 FilmCenterControls의 미리보기 카드 그리드로 제공한다. 현재 네온 HUD·시안 계기판·스틸 오비트·크림슨 코어·시안 헥사·블루 다이아몬드·앰버 오비트 7종을 표시하며 aria-pressed와 선택됨 표시로 현재 선택을 구분한다. 좁은 폭에서는 자동 줄바꿈하며 썸네일 애니메이션은 정지해 설정 화면의 부하를 줄인다.

- 중앙 음성 영역의 START/STOP 위젯을 제거한다. 음성 시작은 터빈 AI대화에서 실행하며 인트로의 JarvisIgnition START 진입 버튼은 유지한다.

- 중앙 배경 갤러리는 네온 HUD, 시안 계기판, 스틸 오비트, 크림슨 코어, 시안 헥사, 블루 다이아몬드, 앰버 오비트 7종. CenterTemplateBackdrop을 미리보기와 실화면에서 공유하며 외부 이미지나 배경 글자를 넣지 않는다. 기존 classic 저장값은 호환 유지한다. 새 벡터 배경은 정적 렌더링으로 애니메이션 부하를 추가하지 않는다.
- 인트로 상태 문구는 큐브 위 링 안쪽, START는 큐브 아래 중앙. 준비 전 회색 disabled, 준비 후 민트 네온 enabled를 사용한다.

- AI 연결 상태와 모델은 좌측 스크롤 SESSION / CONNECTIONS 카드에서만 표시한다. 중앙 레이아웃의 AI 패널과 중복된 자유 대화 AI 요약은 제거한다.
- 카메라는 중앙 고정 슬롯 없이 질문 입력창 위 영상 연결 버튼으로 팝업을 연다. 팝업 내에서 연결·취소·종료하며 닫기/Escape는 camera.stop으로 연결을 종료한다. JarvisCameraPopup에서 팝업을 관리하고 JarvisCamera 캔버스는 열려 있을 때만 마운트한다.
- 영상 팝업은 document.body 포털의 비모달 창이다. 제목줄 포인터 드래그와 방향키로 이동, 우하단 핸들 드래그와 방향키로 크기 조절한다. 최소 크기 260px 및 화면 경계로 제한하고 뷰포트 변경 시 보정한다. 닫고 다시 열어도 현재 페이지에서 위치와 크기를 유지한다.
- 채팅 입력창 앞 JarvisChatTools에 영상·텍스트 첨부·음성인식 아이콘을 배치한다. 영상은 기존 이동/크기 조절 팝업, 음성은 기존 세션 시작·종료를 사용한다. 첨부는 TXT/MD/CSV 내용을 입력창에 로드하며 기존 API의 질문 1,200자 제한을 초과하면 명시적으로 거부한다.
- 인트로 큐브는 ResizeObserver로 조각의 픽셀 위치를 재계산한다. 풀이 완료 후에도 창 크기 변경 시 CSS 조각 크기와 행렬 좌표를 동기화한다. 좁은 화면은 링 기준 단위를 별도로 맞추고 START도 같은 단위로 축소한다.
- 인트로 별도 START와 외부 로딩 캡션 제거. 큐브 자체가 진입 컨트롤이며 준비 전 aria-disabled, 준비 후 클릭/Enter/Space로 진입한다. 네 측면에 HATCHERY·로딩 중/준비 완료·클릭해서 진입 문구를 3D 면 방향으로 표시하고 도킹 시 제거한다.
- 모바일 터빈은 접힌 크기와 펼친 크기를 분리한다. 펼친 메뉴는 화면 경계 안에서 최대 340px, 기울기 8도, 라벨 14px로 표시하고 회전을 멈춰 읽기와 터치를 돕는다.
- 인트로 면 위 문구판을 제거하고 날짜·시간 큐브의 cubeStickerCharacter 좌표 매핑을 재사용한다. 스티커 한 칸마다 한 글자씩 LOADING, 준비 후 ENTER를 표시한다.
- 모바일 구체 둘레 링은 바깥 타일만 가용 공간에 따라 가로 최대 28px, 세로 최대 100px 더 펼친다. 모핑 좌표와 실제 CSS 타일 좌표를 동일하게 적용한다. 터빈 펼침은 최대 290px로 줄인다.
- 하단 링 모드도 열 때 화면 중앙의 고정 오버레이로 표시한다. 열린 상태의 본문 하단 여백은 닫힌 상태와 같은 32px로 유지하여 본문과 브리핑 위치가 바뀌지 않게 한다.
- 중앙 대화 이력은 리액터 뒤 흐림 장식에서 중앙 하단 반투명 전경으로 이동한다. 불투명도·원근·흐림을 제거하고 13px 글자로 표시하며 hover 시 자동 스크롤을 멈춘다.

### 음성·텍스트 설정 명령
- screenCommands.ts의 SCREEN_SETTINGS를 화면 조작 도구 목록과 값 검증의 공통 기준으로 사용한다. 메뉴·장면·설정창·배경·테마·질감·재생·검사 대상·차트·카메라·음성·AI 모델 및 생성 설정을 조회/변경한다. 옵션은 기존 화면 선택 목록을 재사용한다.
- 텍스트·브라우저 음성·Realtime 전사는 `docs/standards/command-map.md`의 한 명령 매핑을 공유한다. 장면 17개와 메인 복귀, 장면·터빈·관리 큐브 메뉴, 화면·재생·차트·카메라·장면 직접 조작·음성·AI 설정을 로컬에서 먼저 판정한다. 영향: jarvisCommands.ts / screenCommands.ts → useScreenCommands.ts / useJarvisVoice.ts → useJarvisLocalVoice.ts / jarvisRealtimeSession.ts.
- 운영자가 조작하는 화면 객체는 `screenObjectRegistry.ts`에 객체 ID·설명·메서드·상태 조회를 등록한다. `ScreenObjectProvider` 아래의 상단 지표, 좌우 스트림, 카드 확대, 신호 감지기, 중앙 리액터, 터빈 메뉴, 관리 큐브, 영상 팝업은 자기 메서드를 직접 게시한다. 재생기·카메라·CCTV·3D 설비·온습도 컨트롤러도 같은 레지스트리 어댑터를 사용한다. `useScreenCommands`는 기존 `control_screen` key를 객체 메서드 호출로 변환하며 DOM selector로 버튼을 대신 클릭하지 않는다. `그리고`로 연결된 문장은 검증된 명령 배치로 순서대로 실행한다. Realtime 전사에서 먼저 실행된 명령은 서명과 결과를 보관하여 모델의 동일 tool call이 화면을 두 번 조작하지 않게 한다. 영향: screenCommands.ts → screenObjectRegistry.ts / ScreenObjectContext.tsx → useScreenCommands.ts → 각 화면 객체 / jarvisRealtimeSession.ts.
- 관리 큐브의 `화면` 타일은 페이지 이동 없이 `ScreenObjectInspector` 모달을 연다. 레지스트리에 등록된 객체의 현재 상태와 메서드를 나열하고, 상단 8개 지표 카드는 `metricObjectManifest.ts`의 단일 매핑으로 피드 ID·장면 키·사용 필드·원본 JSON Schema·현재 스냅샷·출처·피드 상태를 읽기 전용으로 공개한다. 지표 카드의 실행 버튼은 중앙 확대와 연결 상세 연출만 제공하며 피드 데이터 수정은 제공하지 않는다. 모달은 body portal과 main inert를 사용하고 ESC·바깥 클릭·닫기로 종료한 뒤 관리 큐브에 초점을 돌린다. 액션 실행은 모달을 먼저 닫고 다음 프레임에 레지스트리 메서드를 호출하며, 카드 확대를 닫거나 상세 연출에서 메인으로 복귀하면 이전 선택 객체를 유지한 관리창을 다시 연다. 영향: SignalFilm.tsx → FilmMenuCubeView.tsx / ScreenObjectInspector.tsx → screenObjectRegistry.ts / ScreenObjectContext.tsx → JarvisMain.tsx / JarvisMainHeader.tsx / JarvisMetricCards.tsx → metricObjectManifest.ts / domainFeeds.ts.
- 관리 큐브의 `AI` 타일은 `/cinema/ai`로 라우팅하지 않고 `HatcheryAiOverlay`를 body portal로 연다. 메인 `SignalFilm`과 음성·재생·화면 객체 상태는 마운트된 채 유지하며, `화면으로`·닫기·ESC는 오버레이만 닫고 저장된 AI 상태를 다시 읽는다. `/cinema/ai` 독립 주소는 직접 접속용으로 유지한다. 영향: SignalFilm.tsx → admin/HatcheryAiOverlay.tsx → admin/HatcheryAiSettings.tsx → useJarvisVoice.ts.
- SignalFilm → useScreenCommands → useFilmTurbine → useJarvisVoice가 실제 화면 setter를 연결한다. 설정 변경 후 관측한 값을 비교하여 실패를 성공으로 응답하지 않는다. 카메라 연결은 전역 영상 팝업을 열고 브라우저 권한 결과를 확인한다.
- 화면 재생 중 ESC는 `useFilmEscapeToHome`의 전역 capture 단축키로 처리한다. 키 반복은 무시하고 재생·음성·카메라·CCTV·3D 설비·온습도 상호작용을 중지하며, 설정·작업 메뉴·터빈·큐브·영상 팝업·카드 확대를 닫고 메인 화면으로 복귀한다. 장면 내부 ESC 정리 이벤트는 계속 전파해 진행 중인 시각 효과도 취소한다. 영향: useFilmEscapeToHome.ts → SignalFilm.tsx → screenObjectRegistry.ts / useScreenCommands.ts.
- 텍스트: useJarvisLocalVoice의 명확한 로컬 명령 → 공통 executor. 자연어는 서버 openai.ts의 control_screen 도구(타 제공자는 검증된 JSON 명령) → 브라우저 executor. 실제 결과로 응답을 대체한다.
- 실시간 음성: jarvisRealtimeSession의 control_screen → 동일 executor → function_call_output → 후속 응답. 모델/음성 방식 변경은 현재 세션을 유지하고 다음 연결부터 적용한다. 시스템 프롬프트 및 추가 지시도 서버 검증·저장 경로를 이용한다. API 키·비밀번호는 이 도구 카탈로그에 포함하지 않는다.
 - 로컬 음성 입력: useInputDictation은 한 번의 발화를 브라우저 음성 인식으로 받아 입력창에 반영하고, 브라우저가 침묵으로 발화 종료를 확정하면 현재 입력을 한 번 자동 전송한다. 중간 결과·빈 입력·수동 중지·오류·AI 답변 중에는 전송하지 않으며 답변이 시작되면 인식을 중단해 합성 음성이 다시 입력되지 않게 한다.
- 검증: cinemaScreenCommands / cinemaScreenExecution / cinemaOpenAi / cinemaRealtimeSession 테스트. 새 설정은 카탈로그·실제 setter·상태 snapshot·검증을 함께 추가한다.

### 에너지 연출 배경과 숫자 표현
- 전체 배경 격자·점무늬와 HUD 패널 격자를 사용하지 않는다. 테마를 따르는 어두운 그라데이션을 유지한다.
- 중앙 받침대·수직 빛기둥과 불투명 코어 대신, 떠 있는 링과 얇은 순환 광선을 사용한다.
- 에너지 수치·단위는 화면 공통 label 글꼴을 사용한다. 7세그먼트 숫자 표현은 사용하지 않는다.
- 영향 경로: drawEnergyCoreFilm.ts → drawEnergyHudBoard.ts / drawEnergyInfoBoard.ts / drawEnergyRing.ts → drawEnergyValue.ts.

하단 접힌 터빈과 구체는 globeDiameter의 40%를 공통 지름으로 사용하며 좌우 16px, 하단 20px에서 같은 수평 중심선에 놓는다. 기존 50% 크기의 80%에 해당한다. useFilmMenuGlobe / filmMenuGlobe / filmTurbineMenu.module.css가 영향 경로다. 큐브 resize는 크기와 cubie transform을 함께 갱신한다.

터빈의 펼친 블레이드는 청록 강화유리 재질로 표현한다. 금속 테두리와 깊이는 유지하되 거친 입자층을 거의 숨기고 대각선 반사광으로 매끈한 표면을 만든다. 확대 상태의 블레이드·글자·아이콘에는 흐림이나 그림자 필터를 적용하지 않으며, 굵고 또렷한 윤곽으로 표시한다. 영향: TurbineBlade / filmTurbineMenu.module.css.

우측 구체 호버는 위치와 지름을 유지하며 밝기와 테두리 발광으로 표시한다. 구체 둘레 링 클릭 시 화면 중앙으로 즉시 이동한 뒤 펼침을 진행한다. 호버 확대 상태 계산은 useFilmMenuGlobe에서 제거했다.

관리 큐브는 메뉴 도크의 이동·변형 좌표계에 포함하지 않고 SignalFilm의 독립 고정 레이어로 둔다. 구체 둘레 링이 열리면 구체 본체와 클릭 영역을 링과 중앙 장면보다 위에 표시하며, 중앙 구체를 누르면 같은 자리에서 링을 접는다. 영향: SignalFilm / FilmDock / filmMenuGlobe.module.css. 검증: cinemaPersistentDock / cinemaMenuGlobeMarkup 테스트.

접힌 터빈을 누르는 동안 중앙 테두리를 강조하고, 클릭하면 메뉴를 즉시 연다. 전환음은 미리 합성한 짧은 음원을 공용 플레이어로 재생한다.

오른쪽 지구본의 면은 화면 좌표를 기준으로 280ms 동안 각 장면 타일로 이동한다. 두 배치 모두 정면의 아이콘과 이름을 가장 크게 표시하고, 정면에서 좌우로 멀어질수록 연속적으로 줄인다. 드래그 중에는 두 이웃 항목 사이에서 강조가 자연스럽게 넘어간다. 하단 링은 타원 둘레를 따라 항목 사이 간격을 맞추고, 구체 둘레 링은 화면 높이에 맞게 안쪽 타일과 바깥 타일을 벌리고, 높이 500px 이하의 가로 화면에서는 넓은 타원 한 줄에 배치한다. 아이콘과 이름을 누르면 해당 장면이 열리고, 링을 끌면 선택 없이 회전한다. 하단 링은 메뉴 오른쪽 위에, 구체 둘레 링은 중앙 구체에 `메뉴 닫기`를 표시한다. 닫으면 지구본으로 키보드 초점이 돌아온다. 동작 줄이기 설정에서는 이동을 생략한다.

좌우 Jarvis 스크롤의 모든 직접 카드 배경은 클릭하거나 카드 자체에서 Enter/Space를 누르면 중앙 읽기 패널로 확대된다. 카드 안의 버튼·링크·입력·선택·요약 컨트롤은 기존 기능만 실행한다. 확대본은 원본 DOM을 ID 충돌 없이 복제한 읽기 전용 화면이며, Canvas와 현재 테마 변수를 함께 복사한다. 하나의 body 포털이 배경 클릭·닫기·Escape, 포커스 고정과 복원, 주변 화면 inert 처리를 담당하고 열려 있는 동안 두 스트림의 자동 이동만 보류한다. 영향 경로: JarvisMain → JarvisStream / useDriftScroll → JarvisCardFocus / jarvisCardFocus.
# Voice input selection

- 음성 명령의 메뉴 이름을 분리한다. `설정메뉴`/`설정 메뉴`/`터빈 메뉴`는 좌측 하단 터빈형 설정 메뉴를 뜻하고, `작업메뉴`/`화면메뉴`/`구체형 네비게이션 메뉴`는 구체형 네비게이션 메뉴를 뜻한다. 후자는 항상 `menuLayout=orbit`을 먼저 적용한 뒤 연다. 영향: screenCommands.ts → useScreenCommands.ts / jarvis 음성·텍스트 경로.
- 마이크를 직접 끄면 기존 시작음과 같은 음량 기준의 약 0.8초 하강·감쇠 전원 종료음을 재생한다. AI 대화(Realtime/브라우저) 종료와 로컬 받아쓰기 토글 종료에 공통 적용하며, 마이크는 즉시 해제하고 별도 AudioContext에서 효과음만 마친 뒤 자원을 정리한다. 오류·자동 정리에는 재생하지 않는다. 영향: useJarvisVoice.ts / useInputDictation.ts → jarvisShutdownSound.ts.
- `VOICE / 대화 설정`의 선택값은 중앙 마이크 버튼의 실행 기준이다. `OpenAI Realtime`은 AI 음성 세션을 시작하고, `브라우저 음성`은 입력창의 로컬 받아쓰기만 시작하며 자동 전송하지 않는다.
- 터빈의 브라우저 AI 음성 대화와 중앙 받아쓰기는 동시에 마이크를 열지 않는다. AI 음성 대화가 활성화된 경우 중앙 마이크는 해당 대화를 먼저 종료한다.
- 접힌 터빈은 호버나 키보드 포커스로 펼치지 않는다. 호버는 중심 위치를 유지한 채 약 10% 확대하고 표면 광택과 중심 펄스를 표시하며, 투명한 허브 클릭 영역을 넓혀 쉽게 누를 수 있게 한다. 메뉴는 중앙 허브 클릭으로만 펼치거나 접는다.
- 음성 명령이나 텍스트 모델 응답이 연출 장면을 열어도 현재 Realtime 또는 브라우저 음성 세션을 종료하지 않는다. `보여줘`, `열어줘`, `이동`, `전환`, `틀어줘`, `재생`을 모든 장면의 공통 이동 표현으로 해석한다. 안내 음성이 끝난 뒤 장면만 전환하고 같은 연결에서 듣기를 계속하며, 사용자의 명시적 종료·로그아웃·페이지 이탈 때만 세션을 닫는다. Realtime의 장면 안내 응답 ID가 정해진 뒤 들어오는 `input_audio_buffer.speech_started`는 출력 음성의 마이크 재감지일 수 있으므로 대기 장면을 지우지 않는다. 실제 응답 중단의 `output_audio_buffer.cleared`에서만 대기 장면을 취소한다.
- 모든 연출 장면은 좌측 상단 큐브 자리에 구체 메뉴와 같은 지름의 소형 아크리액터를 항상 표시한다. 음성이 꺼져 있으면 AI 설정의 `voiceMode`에 따라 `AI 음성 대기` 또는 `로컬 음성 대기`로 표시하고, 메인 화면에서 켠 채 진입하면 동일한 audioRef와 세션을 유지해 연결·듣기·생각·응답 상태를 이어서 보여준다. 꺼진 채 진입한 경우 터빈의 `AI대화`를 누르면 현재 연출 화면을 유지한 채 저장된 방식(`realtime`은 OpenAI Realtime, `browser`는 브라우저 음성인식)을 시작한다. Realtime을 선택했지만 OpenAI 키가 없으면 로컬 방식으로 임의 전환하지 않고 오류를 표시한다. 활성 소형 리액터를 누르면 음성 연결을 종료한다.

### 연출 렌더링 비용 관리 (2026-09-13)

- 전체 17개 연출 성능 점검(2026-09-14): 동일 브라우저·동일 뷰포트에서 각 장면을 명령으로 직접 열어 초반 프레임 간격을 비교하고, 투영 표면 캐시·오프스크린 캔버스·RAF·타이머·이벤트 수명을 함께 점검한다. 제품 내부 검사는 투명 원통을 24/36분할해 매 프레임 수천 면을 칠하던 비용을 줄여, 외곽 실루엣은 유지하되 소형/대형 원통을 8/10분할하고 반복 권선·축 홈의 보이지 않는 끝면을 생략한다. 베어링 볼과 검사 링도 표시 크기에 맞는 분할 수를 사용하며 제품 장면만 최대 30fps로 그린다. 장면 시계와 음성·입력 처리는 계속 진행한다. 영향: useFilmPlayback.ts → filmFrameGate.ts; drawProductInspectionFilm.ts → components/drawProductCutaway.ts. 검증: cinemaFilmFrameGate / cinemaProductInspection 테스트와 17개 장면 브라우저 순회, 제품 장면 초반·후반 rAF 비교.
- 고온 순찰 완만한 비행(2026-09-14, 아래 경로 설명 대체): 센서를 바라보며 800만큼 후진하는 동안 높이 220에서 460으로 완만하게 상승한다. 다음 구역까지 수평 이동을 계속하며 높이 100의 낮은 사인 곡선을 더해 진입한다. 제자리 상승·하강 구간을 없애고 고온 순서·측면 정지·91초 길이는 유지한다. 영향: environmentHeatmapProjection.ts. 검증: 투영 테스트 12개 통과(후진 상승 기울기·전 구간 설비 충돌·경계 연속성 포함).
- 바이저 3D 설비 표면 캐시는 같은 프레임의 5개 라인에서만 가장 큰 요청 해상도를 공유하고, 다음 프레임에는 현재 투영 크기로 논리 샘플 영역을 다시 낮춘다. 한 번 접근한 설비의 최대 해상도를 이후 프레임에 영구 유지하지 않는다. 설비 내부의 컨베이어·팬·헤드 애니메이션 텍스처는 12fps로 갱신하고 카메라·캐비닛 원근 이동은 화면 프레임률을 유지한다. 자동 순회와 수동 선택에서는 선택 설비 하나만 메시 기반 상세 표면을 합성하며 나머지 39대는 기존 3D 캐비닛 면·윤곽·라벨을 그린다. 영향: components/drawSmtFactory.ts → components/drawProjectedFilmSurface.ts / components/projectedSurfaceMesh.ts. 검증: cinemaProjectedSurface.test.ts와 바이저 초기·후반 rAF 측정.
- 고온 순찰 후진 동작(2026-09-14): 각 센서에서 진입 1.4초 → 측면 확인 2.2초 → 센서를 바라보며 통로 뒤로 400만큼 후진 1.2초를 반복한다. 후진이 끝난 위치에서만 다음 구역으로 이동하며 마지막 센서도 후진 후 상공으로 복귀한다. 총 길이는 91초(온습도 타임라인·페이드·진행선 함께 변경)로 늘려 기존 확인 시간을 유지한다. 각 정지점의 후진 방향·거리·현재 센서 유지와 구역 사이 연속성을 검사하며 전체 진행선 변경에 따른 호출 지문을 갱신한다.
- 고온 순찰의 측면 진입(2026-09-14): 센서 정지 카메라는 높이 1000의 조감 대신 통로 높이 220, 센서 옆 145·뒤 420 위치에서 약 26도 하향으로 바라본다. 구역 간 이동은 먼저 높이 420으로 상승해 설비를 넘고 목적지 통로로 하강한다. 상공에서 최초 진입·마지막 복귀는 연속 보간한다. 고온 순서·센서 중앙 정렬·2.2초 정지·79초 길이는 유지한다. 실제 측면 화면과 전 구간의 설비 충돌 회피·연속성 검사를 확인한다.
- 온습도 고온 순찰(2026-09-14): environmentHeatmapProjection은 실제 rooms의 유효 온도를 내림차순으로 방문한다. 같은 온도는 설치 순서, 미확인값은 순찰 제외이며 전체 센서 표시는 유지한다. 38초까지 상공 조망 후 구역마다 1.4초 이동·2.2초 정지, 마지막 구역 뒤 3초 상공 복귀·2초 페이드로 구성한다. 10개 구역 기준 온습도 장면은 79초이며 ENVIRONMENT_TIMING과 filmProgram이 같은 길이를 사용한다. drawEnvironmentHeatmap은 방문 순번·구역명·온도를 표시하고 현재 센서의 라벨 우선 배치·링 강조를 적용한다. 기존 고정 5지점 비행을 대체하며 지면 합성 영역 제한은 유지한다. 검증: 내림차순·동률·누락·빈 데이터·센서 중앙 정렬·정지 구간·연속 경계·역방향 탐색 및 브라우저 실제 온도 표시. 전체 타임라인 길이 변경으로 모든 장면의 진행선/구간 눈금 좌표가 달라져 호출 지문 51개를 갱신했다.
- 온습도 버드뷰 합성 영역 제한(2026-09-14): drawEnvironmentHeatmap의 실제 클립을 drawEnvironmentSpace → drawEnvironmentThermalGround / drawSmtFactory에 전달한다. filmCanvasClip은 현재 DPR·이동·회전을 적용한 픽셀 경계를 계산한다. 열지도는 이 영역만 같은 픽셀 밀도로 합성하고 삼각형마다 원본의 해당 셀+보간 여백만 복사한다. 설비의 보수적 화면 밖 판정에도 같은 경계를 사용한다. 원근 격자·센서값·카메라 경로는 유지한다. 1920×1080 네이티브 Canvas의 동일 38/42/46초 구간 비교에서 평균 그리기 비용은 27.23→20.51ms, 54.43→38.55ms, 18.99→14.84ms였다(약 22~29% 감소). 이는 개별 측정 환경의 결과이며 전체 화면의 60fps 보장은 아니다. 화면 비교와 clip/온습도/투영/모바일/호출 지문 검사를 사용한다.
- 터빈 확대 보정(2026-09-14): FilmTurbineMenu와 filmTurbineMenu.module.css는 접힘/펼침 모두 300×300 배치 상자를 유지하고 이동·확대만 transform으로 전환한다. 크기·left/top·margin을 상태마다 교체하지 않아 첫 프레임의 중심 이동을 없앤다. 회전각 CSS 변수의 매 프레임 상속 대신 로터와 legendContent에 서로 반대 방향의 transform 애니메이션을 적용하고 호버·포커스·모바일 펼침 시 함께 정지한다. 전체 터빈에 걸던 호버 필터는 제거하고 유리 광택·허브 반응은 유지한다. 실화면에서 확대 전후 배치 좌표 유지, 첫 프레임 중심 유지와 모바일 화면 경계를 확인했다. 기존 전체 장면 FPS 한계를 해결했다는 의미는 아니다.
- 축소 구체의 이전 전체 지름 래스터 규칙을 대체한다. CSS 크기·회전·클릭 좌표는 유지하고 공 비트맵만 실제 표시 지름×DPR에 맞춰 32px 단위로 할당한다. FilmDock의 전달 콜백을 고정해 재생 위치 갱신이 메모화된 FilmChapterMenu를 다시 그리지 않도록 한다.
- useDriftScroll은 범위를 매 프레임 읽지 않고 크기·내용 변경 시 갱신한다. 위치 변경 전에 읽어 강제 레이아웃을 줄인다.
- filmTexture의 흐린 bloom 레이어만 최대 30Hz로 갱신한다. 본 장면과 합성은 RAF를 유지하며 탐색·크기·테마 변경은 캐시를 무효화한다. 타임스탬프 없는 렌더 호출은 기존 결정적 동작을 유지한다.
- filmRenderBudget → useFilmPlayback: 불투명 캔버스와 최대 4K 픽셀 예산을 사용한다. 지속적인 그리기 부담에만 내부 해상도를 12.5%씩, 기본의 75%까지 줄이고 여유가 4초 지속되면 복원한다. CSS 좌표·재생 속도·선택 좌표는 유지한다.
- drawSmtFactory → drawProjectedFilmSurface → projectedSurfaceMesh: 화면 밖 설비를 보수적으로 제외한다. 원근 면은 화면상 중간점 오차 0.5px를 기준으로 최대 12×8까지 분할하며 래스터 크기는 투영 크기에 맞춘다. 같은 설비 그림은 시간·테마·상세 크기가 같을 때 라인 간 재사용하며 최대 24개로 제한한다. 삼각형마다 해당 셀과 보간 여백만 복사하고 투명 경계의 격리 합성은 유지한다.
- 검증: cinemaProjectedSurface/ProjectedSurfaceMesh/FilmRenderBudget/FilmTextureBloom/MenuGlobeIdle/VoiceCore 단위 검사. 화면 밖 그리기 제외로 달라진 visor 호출 지문 3개를 갱신했다. 호출 지문은 실제 화질·FPS 증명이 아니다. 타입 검사와 프로덕션 빌드는 통과했다. 전체 단위 검사에는 기존 CenterTheme 1건, ScreenExecution 2건, StreamCardFocus 1건의 실패가 남아 있다.
- 저사양 입력 반응(2026-09-16): 연출 화면의 버튼 지연은 해상도가 아니라 주 스레드 점유가 원인이다. 무거운 장면의 한 프레임 그리기가 프레임 예산을 넘으면 RAF가 곧바로 다음 그리기를 예약해 유휴 구간이 사라지고, 클릭은 그리기 뒤에서 대기한 다음 React 커밋까지 한 프레임 더 기다린다. 세 가지 규칙으로 유휴 구간을 되돌린다. (1) filmRenderBudget은 해상도(12.5%씩, 기본 75%까지, 바닥에서 4창 더 버티면 50%까지)와 별개로 그리기 주기를 60 → 30 → 20 → 15fps로 낮추고, 여유가 4창 지속되면 해상도를 먼저 복원한 뒤 주기를 푼다. 주기가 걸린 상태의 프레임 간격은 해당 목표치와 비교한다. `hardwareConcurrency ≤ 4` 또는 `deviceMemory ≤ 4`인 기기는 30fps에서 시작한다. (2) useFilmPlayback은 pointerdown·keydown(자동 반복 제외) 이후 90ms 동안 장면·질감 패스를 건너뛰어 입력 처리·React 커밋·페인트를 먼저 보낸다. (3) 모달이 main을 inert로 만든 동안에는 그리지 않는다. 장면 시계·재생 속도·선택 좌표·CSS 배치는 그대로이며 예산 표본의 프레임 간격은 실제로 그린 프레임 기준으로 잰다. 영향: filmRenderBudget.ts → useFilmPlayback.ts. 검증: cinemaFilmRenderBudget.test.ts. 실측(프로덕션 빌드, 1440×900, 바이저 3D, 16코어 중 14개를 점유한 CPU 부하 상태 10초): 롱태스크 8건·총 블로킹 233ms·최대 98ms → 0건·0ms. 부하 없는 빠른 PC에서는 주기 제한이 거의 개입하지 않아 기존과 같은 반응을 유지한다.
- 펼친 구체 둘레 링 정리(2026-09-16): **안·밖 두 반지름의 톱니 배치는 그대로 둔다**(`ORBIT_INNER_SCALE = .74`). 한 겹 원은 18개를 않기에 너무 넓어진다(2026-09-16 사용자 결정). 바꾸는 것은 네 가지다. (1) 타일은 **불투명**이다: 거리별 투명도 램프를 없애고(`opacity: 1`) 육각형 면을 배경색으로 채워 뒷화면이 비치지 않게 한다. (2) 구체 바깥에 곹쳐 그리던 **보조 원(액센트 서클)을 없앵다**. 어두운 딕만 남기고 조금 더 진하게 깔깔한다. (3) 타일과 반지름을 조금 키우고(패드 48→62px, 배율 1.02→1.14) **모든 타일에 이름표를 유지**한다. (4) 이름표는 불투명 판 위에 올리고 각 타일의 `--orbit-angle` 방향으로 바깥으로 밀어, 안쪽 톱니의 글자가 바깥 육각형에 가려 읽히지 않던 문제를 없앵다. 안쪽 톱니가 바깥보다 위로 쌓이고 앞쁳 타일이 맨 위다. 하단 링(dock) 레이아웃은 그대로다. 영향: filmMenuRing.ts / filmMenuRing.module.css / film.module.css. 검증: cinemaMenuRing.test.ts.
- 펼친 링의 중심 고정(2026-09-16): 상단 스트립이 다시 측정되면 `--hatchery-signal-cx`가 다시 게시되고, 그 감시자가 뷰포트 변경 없는 resize를 불렀다. 그 경로에서 `measure()`가 구체를 모서리로 다시 도킹시켜, 이미 펼쳐 있던 링과 18개 타일이 우하단 구석으로 밀려나 절반이 잘렸다. 이제 펼친 상태에서는 뷰포트 변경 여부와 무관하게 링 중심을 다시 주장한다. 접힌 상태의 모서리 도킹과 드래그 기억은 그대로다. 검증: cinemaMenuGlobeAnchor.test.ts.
- 모서리 계기의 상시 비용(2026-09-16): 캔버스가 멈춰 있는 장면에서도 버벅거리는 원인은 도크와 같은 평면의 메뉴다. 측정에서 터빈 메뉴를 숨기는 것만으로 같은 조건의 페이지가 25fps→53fps(프레임 중앙값 35.2ms→16.7ms, 50ms 초과 프레임 35개→5개)가 됐다. 접힌 로터는 100초에 한 바퀴 돌면서 `preserve-3d` 서브트리 안의 블레이드마다 `drop-shadow` 필터와 `mix-blend-mode:screen`을 가지므로 매 프레임 재래스터를 강제한다. 접힌 상태(약 1/5 크기)에서는 그 장식이 보이지 않으므로 필터·블렌드·그림자 블러를 모두 끌다. 펼친 상태의 유리 질감은 그대로다. 구체 메뉴는 접힌 상태에서 30초에 한 바퀴 도는 자전 때문에 18개 면의 transform을 매 프레임 썼다. 이제 자전 그리기는 24fps(가볍게 모드 8fps)로 제한하고 값이 바뀜 때만 DOM에 쓴다. 드래그·모멘텀·감전 연출·펼침 전환은 기존 프레임률을 유지한다. 영향: filmTurbineMenu.module.css / useFilmMenuGlobe.ts.
- 성능 모드(2026-09-16): `filmPerformanceMode.ts`가 `<html data-film-perf>`에 `low`·`full`을 게시하고 CSS와 메뉴 훅이 이것만 본다. 기본값 `auto`는 기기 힌트(`hardwareConcurrency ≤ 4` 또는 `deviceMemory ≤ 4`)와 실측 부담을 함께 본다: 필름 렌더 예산이 그리기 주기를 제한하기 시작하면 `reportRenderPressure`가 low로 내리고, 여유가 돌아오면 다시 풀린다(코어 수만으로는 느린 PC를 놓친다). 사용자는 연출 설정의 `성능 모드`에서 자동·가볍게·최대 품질을 고를 수 있고 선택은 `cinema.performance.v1`에 저장된다. 검증: cinemaFilmPerformanceMode.test.ts.
- 저사양 장식 세트(2026-09-18): 성능 모드 `low`가 이전에는 터빈 메뉴 회전만 멈췄고, 메인 화면의 나머지 상시 장식은 그대로였다. 저사양 PC에서 비싼 것은 캔버스 해상도가 아니라 매 프레임 다시 래스터되는 필터·그림자다. 규칙: (1) CSS는 `:global(html[data-film-perf=low])`로 지표 카드 부유·SVG 대시 흐름·drop-shadow, 스트림 3D 패널·mask-image·회전 게이지·필터, 채팅 입력 box-shadow 펄스, 접힌 구체의 box-shadow 호흡, 큐브 부유, 청록 패널 스윕, 카드 확대의 blur(16px)와 부유, 모든 backdrop-filter를 끈다. SMIL 회전(신호 감지기)은 CSS로 못 멈추므로 JarvisSignalScanner가 `useLowPerformance()`로 `data-still`을 올린다. (2) 캔버스는 `filmShadowGate.ts`가 컨텍스트 인스턴스의 `shadowBlur` 접근자를 가려 low에서 모든 그림자를 블러 0으로 칠한다(렌더러 30여 곳과 draw-call 지문은 그대로). 질감 패스는 `cheap` 옵션으로 블룸과 그레인 패턴을 건너뛴다. 아크 리액터 유휴 주기는 33 → 66ms. (3) 명시적 `low` 또는 힌트상 저사양 기기는 `prefersLowDetail()`로 필름 캔버스·리액터를 1x 이상 래스터하지 않는다(실측 부담은 해상도에 되먹임되므로 여기서 제외). (4) 실측: filmRenderBudget이 그리기 비용이 6ms 이하인데 프레임 간격이 `max(목표+12ms, 40ms)`를 두 창 연속 넘으면 `pressured`를 올린다(캔버스가 아니라 DOM·합성이 원인이므로 주기는 낮추지 않음). 30Hz 모니터(33ms)는 걸리지 않는다. `reportRenderPressure`는 45초 동안 끈적하게 유지돼 low가 장식을 걷어내자마자 full로 되돌아가 두 세트가 번갈아 깜빡이는 것을 막는다. (5) 모드와 무관하게 스트림 스캔선은 `top` 대신 `background-position`으로 움직여(레이아웃 없이 페인트만) 전체 패널의 매 프레임 레이아웃을 없앴다. 영향: filmPerformanceMode.ts(resolvedPerformance 스토어·useLowPerformance·prefersLowDetail·PRESSURE_HOLD_MS) → filmRenderBudget.ts(lowDetail·pressured) → useFilmPlayback.ts / filmShadowGate.ts / filmTexture.ts → JarvisWave.tsx / JarvisSignalScanner.tsx / JarvisStream.tsx → 각 module.css. 검증: cinemaLowPerformanceDecoration.test.ts, cinemaFilmRenderBudget / cinemaFilmTextureBloom 테스트.
- 성능 한계: 1920×1080 개발 브라우저에서 온습도·SPC의 일부 구간은 평균 70fps 이상이었으나 복잡한 3D 구간은 계속 60fps 미달이다. 고정 시간대의 네이티브 Canvas 비교에서도 구간별 편차가 커 전체 장면의 60fps 달성을 주장하지 않는다. GPU 개별 면 합성과 패턴 채우기는 실측 이득이 없어 채택하지 않았다.

- 마운터 외관(2026-09-14): 제공 사진의 흰 판금 캐비닛, 넓은 검은 검사창, 붉은 안전 경계선, 전면 피더 뱅크, 하부 점검 도어와 환기구, 우측 조작 기둥·모니터·펜던트 및 상부 타워램프를 Canvas 벡터로 표현한다. 영향: components/drawMounterCabinet.ts → drawMounterAnalysisFilm.ts. 기존 설비 순회와 PCB 컨베이어는 유지한다.

- 차트 분석 등장 동작: 막대는 항목별 순차 상승, 선은 최종 좌표를 따라 좌→우로 그리기, 영역은 아래→위 채우기, 산포는 고정 좌표에서 점별 확대 등장으로 구분한다. 자동 순환마다 등장 시간을 초기화하며 산포에는 연결선을 그리지 않는다. 메뉴의 bars/pie 약칭은 제거하고 filmProgram의 마운터 분석/차트 분석 제목을 직접 사용한다.

- 상단 지표 카드의 클릭·Enter·Space는 객체의 focus 메소드와 같은 중앙 확대 함수를 실행한다. 8px 넘게 드래그하면 클릭 확대를 건너뛴다. 영향: JarvisMetricCards.tsx → JarvisMain.tsx → JarvisCardFocus.tsx.

- 상단 카드 중앙 확대는 중간 크기(최대 폭 720px, 본문 높이 약 300px)로 표시하며 모바일에서도 화면 높이를 강제로 채우지 않는다.

- 장면 전환 시 FilmBriefing을 장면 id로 교체하고 sceneBriefing.ts가 현재 장면과 동일한 데이터 스냅샷으로 화면 브리핑을 작성한다. 메인 화면은 대화 브리핑을 유지한다. 음성 성별은 서버 저장 후 적용하며 연결 중에도 다음 연결용 설정 저장을 허용한다. 메뉴 배치는 pageshow/storage에서 다시 읽는다.

### SPC 다중 측정 대상 동시 분석
- `spcData.ts`의 SMT·FCT·ICT 시뮬레이션 10개 항목을 기본값으로 사용한다. 규격값은 예시이며 실생산 규격이 아니다.
- 품질 피드의 선택적 `targets[]`는 id/name/unit/nominal/lsl/usl/cpkTarget/subgroups를 가진다. 배열 순서가 오른쪽 목록과 순회 순서이다. 기존 단일 항목 입력은 그대로 지원하며 빈 targets는 빈 화면으로 표시한다.
- `spcTour.ts`가 40초 장면 안에 전체 대상을 순회한다. `drawSpcFilm.ts`는 같은 선택 항목으로 Xbar–R, 히스토그램, `drawSpcCapability.ts`의 측정축 기반 평균·목표·LSL/USL·군내 σ 정규 추정 분포를 동시에 그린다. 계산은 객체 수명에 맞춰 캐시하고 새 스냅샷 수신 시 다시 계산한다.
- 다중 대상은 전체 스냅샷으로 교체한다. 모호한 최상위 부분군 패치는 거부한다. 상위 단일 측정값은 대표 지표용으로 유지한다.
- 입력 영향 경로: `spcTypes.ts` → `domainFeeds.ts` / `feedMapping.ts` → `feedScenes.ts` → `sceneDataRegistry.ts` → `spcTour.ts` → `drawSpcFilm.ts`.

- 마운터 PCB 경로는 장비 작업 높이의 공유 컨베이어 좌표를 사용한다. 장비 간 구간과 후드 내부가 동일한 PCB 위치를 그리며 캐비닛이 외부 시야를 가린다. 포커싱 장비에는 동일 카메라 좌표의 수렴 모서리 프레임·스캔선·추적/락온 상태를 표시한다.

- 바이저 3D: 마지막 진단 후 46~50초에 버드뷰로 상승, 50~62초에 공장 중심을 기준으로 360도 회전, 63~64초에 종료한다. 장비 면 판정은 실제 카메라 좌표를 사용한다. 수동 탐색은 사용자 카메라를 우선한다.

### OEE 설비종합효율
- 메뉴 OEE → 가동률·성능·품질 링 수렴 → 설비별 OEE → 계획 시간 기준 유효 생산/정지/속도/불량 손실 분해. 기본 10개 설비 시드, 설비당 6초씩 60초 순회. DB 연결은 추가하지 않는다.
- 계산: (계획-정지)/계획 × 이상사이클×총수량/(계획-정지) × 양품/총수량. 분모 0과 모순 데이터는 산출 불가로 표시.
- 영향 경로: oeeData → filmSceneData/sceneDataRegistry → drawOeeFilm → drawSignalFilm; 메뉴 filmProgram/FilmChapterIcon; 음성 jarvisCommands/sceneBriefing; 피드 domainFeeds/feedScenes.


- 큐브의 관리/AI는 HatcheryAiOverlay 내부에서 전환한다. SignalFilm은 계속 마운트된 상태를 유지하며 화면으로/닫기/ESC는 오버레이만 닫는다. 독립 관리 URL의 링크와 오버레이 콜백을 구분한다.

### TypeSafe / Jev 명령 판단 설정
- 특정 화면을 직접 선택하면 재생 방식은 해당 화면 반복으로 전환한다. 전체 연속 재생은 사용자가 명시한 현재 세션에서만 적용하고 다음 접속에는 복원하지 않는다.
- AI 설정 상단에 별도 Jev 섹션을 둔다. 기존 프로바이더 선택은 유지하며, 적용 모드(끄기/평가만/명령 실행)·모델·비밀번호형 키 입력·연결 테스트·Jev 전용 저장을 제공한다.
- 기존 hatcheryAdmin의 HUD 색상·글꼴·반응형 grid·버튼 스타일을 사용한다. 인증 상태와 현재 적용 모드를 입력값과 구분한다. 테스트와 저장 중에는 입력을 잠그고 결과를 status 영역으로 알린다.
- 서버 저장 키는 브라우저에 반환하지 않는다. 빈 키는 기존 키를 유지한다. 키 없이 활성 모드를 저장하지 못하게 하며 연결 테스트는 저장 없이 실제 API를 한 번 호출한다.
- 영향: typesafeConfig → feedConfig/hatcheryConfig → typesafeRuntime → admin/typesafe API → TypesafeSettings → HatcheryAiSettings. 실행: screenCommands → commandDecision/commandRouter → useJarvisLocalVoice 및 jarvisRealtimeSession/useJarvisVoice.
- 명령 실행 모드의 Realtime은 route_command로 전사 원문을 판단하며 한 발화의 실행 결과를 재사용한다. 분석 위임은 읽기 전용이다. 세부 정책·검증·운영 절차는 docs/guides/typesafe-integration.md를 따른다.
- 비용 경계: 로컬 명령 해석 뒤 남은 문장 중 명시적인 화면 대상과 조작 동사가 함께 있는 문장만 Jev로 보낸다. 질문·설명·요약·인사는 Jev를 건너뛰고 선택한 텍스트 AI로 바로 전달한다. Jev에는 문장 영역에 맞는 후보만 보낸다(메뉴/재생/차트 스타일/홈/화면). 영역을 판별할 수 없는 명시적 조작만 전체 유한 후보를 사용한다. Realtime은 한 발화에서 만든 판단 Promise를 재사용해 같은 전사에 Jev를 중복 호출하지 않는다.
- 공통 턴 조정: `agentTurn.ts`가 텍스트·브라우저 음성·Realtime 발화를 대화, 분석, 화면 조작, 화면 조작 후 분석으로 분류한다. 화면 조작 후 분석은 먼저 실제 화면 실행 결과를 얻고, 같은 원문을 읽기 전용 분석에 한 번 전달해 두 결과를 순서대로 응답한다. 실행 결과 없이 완료를 만들거나 분석 응답이 화면을 다시 조작하지 못하게 한다.
- 후속 발화 문맥: Jev에는 현재 장면·재생 여부·기본/터빈/큐브 메뉴 상태·현재 차트 형식만 전달한다. `그 메뉴`, `현재 차트` 같은 지시 표현의 근거로 사용하되 API 키와 프롬프트 등 다른 설정은 제외한다. 조작 후 분석은 화면 상태를 다시 조회하고 실제 실행 결과와 함께 읽기 전용 분석에 전달한다.
- 복합 요청 표시: 화면 조작 절만 추출해 Jev에 전달하고 전체 원문은 분석에 사용한다. 장면 전환 직후에는 장면 피드 브리핑을 표시하며 분석 답변이 도착하면 해당 장면의 TEXT BRIEFING에 유지한다. 앱이 표시하는 실행 결과는 분석 모델이 반복하지 않는다.

### 음성/분석 역할 분리
- prompt/instructions는 분석모델, voicePrompt/voiceInstructions는 음성모델 전용. 기존 프롬프트는 분석 쪽에 보존한다.
- 일반 대화는 Realtime이 직접 응답한다. 업무 요청은 delegate_analysis 도구로 전사 원문을 텍스트 분석모델에 전달하고 분석 결과를 읽는다. 음성 세션에는 화면 조작 도구를 노출하지 않는다.
- 설정 변경은 다음 요청/음성 재연결부터 적용. 실제 마이크 왕복은 별도 사용자 확인이 필요하다.


- 음성 직접 조작: realtimeScreenTool이 허용한 화면/재생/메뉴/표시 설정만 control_screen으로 실행한다. 원인 분석과 복합 판단은 delegate_analysis로 위임한다. 함수 호출 ID 중복 방지, 인자 검증, 실패 후 후속 조작 중단, 완료 후 도구 재호출 차단을 적용한다. 조회 후 상대 변경만 추가 도구 호출을 허용한다.
- 온습도 ZONE 카드는 수평 5행 × 2열로 정렬하며 부유·기울기·선택 확대를 사용하지 않는다. 중앙 소형 계기로 순회한 뒤 21.5–23초에 카드가 좌우로 이동하고 안쪽 연결선에서 24시간 온도 이력의 선·면적이 시간순으로 펼쳐진다. 온도값을 합산하지 않으며 누락 구간은 연결하지 않는다. 35초부터 공간 순찰, 89–90초에 카드·차트로 복귀하고 90초부터 고정 모니터링 화면을 유지한다. 현재 장면 반복에서는 온습도 끝에서 시계를 멈춰 머물고, 전체 연속 재생에서는 멈추지 않고 다음 장면으로 흘러간다(2026-09-21 변경 — 온습도가 첫 장면이라 여기서 멈추면 연속 재생이 뒤 장면에 닿지 못했다). 두 경우 모두 피드 수신은 계속하고 데이터 변경 시 다시 그린다. 시연/전달 데이터 구분을 유지한다. 다른 장면은 이번 적용 대상에서 제외한다. 영향: zoneEnvironment.ts → environmentLayout.ts / drawZoneEnvironment.ts / drawZoneTemperatureHistory.ts / environmentMobileLayout.ts / drawWaveFilm.ts; filmProgram.ts → useFilmPlayback.ts / filmFrameGate.ts / drawSignalFilm.ts. 검증: cinemaZoneEnvironment·EnvironmentGauge·EnvironmentMobile·EnvironmentSelection·TemperatureHistory 테스트.
- 공통 재생 제어는 우측 상단의 선형 아이콘(중지·시작·현재 장면 재시작·느리게·현재 배속·빠르게)으로 표시한다. 좌우 중앙 이동은 박스 없는 꺾쇠 아이콘이며 명시적으로 이전/다음 장면으로 이동한다. 온습도 종료 상태에는 MONITORING 표시를 둔다. 영향: FilmQuickMenu.tsx / filmQuickMenu.module.css → SignalFilm.tsx. 검증: cinemaQuickMenu.test.ts 및 Aside 실제 화면.
### 에이전트 대화 연속성

- 화면 대상이 모호하지만 현재 상태로 한 가지 동작을 제안할 수 있으면, 에이전트는 실행하지 않고 확인 질문을 먼저 표시한다.
- 확인 질문의 검증된 화면 명령은 2분 동안만 유지한다. `응`, `그래`, `진행해` 같은 짧은 긍정은 그 명령을 한 번 실행하고, `아니`, `취소`는 실행 없이 폐기한다.
- 확인 질문 뒤에 다른 지시가 오면 이전 제안을 폐기하고 새 요청으로 판단한다. 이 규칙은 텍스트, 브라우저 음성, Realtime 음성에 동일하게 적용한다.
