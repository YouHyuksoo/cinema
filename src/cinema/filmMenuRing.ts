/** Continuous turns are measured in menu slots; index zero is at the front. */
export function ringIndex(turn: number, count: number) {
  return ((Math.round(turn) % count) + count) % count;
}

export function nearestRingTurn(turn: number, index: number, count: number) {
  return index + Math.round((turn - index) / count) * count;
}

export function dragRingTurn(start: number, deltaX: number, width: number, count: number) {
  return start - deltaX / Math.max(1, width) * count;
}

export const ringDepth = (radius: number) => Math.max(110, Math.min(268, 352 - radius * .6));
// Leave room above and below the projected ellipse for the enlarged foreground tile and its name.
export const RING_TILE_SPACE = 140;

// Equal angles crowd the buttons at the ends of a wide ellipse. Measure its perimeter once per size.
const ARC_STEPS = 128;
let arcRadius = -1, arcDepth = -1;
const arcLengths = new Float64Array(ARC_STEPS + 1);
function ringAngle(fraction: number, radius: number, depth: number) {
  const step = 2 * Math.PI / ARC_STEPS;
  if (radius !== arcRadius || depth !== arcDepth) {
    arcRadius = radius; arcDepth = depth;
    for (let i = 1; i <= ARC_STEPS; i++) {
      const mid = (i - .5) * step;
      arcLengths[i] = arcLengths[i - 1] + Math.hypot(radius * Math.cos(mid), depth * Math.sin(mid)) * step;
    }
  }
  const distance = fraction * arcLengths[ARC_STEPS];
  const end = arcLengths.findIndex(length => length >= distance);
  if (end <= 0) return 0;
  return (end - 1 + (distance - arcLengths[end - 1]) / (arcLengths[end] - arcLengths[end - 1])) * step;
}

// Use distance in slots so the foreground stays distinct even on a very wide ellipse.
function foregroundWeight(fraction: number) {
  const distance = Math.sin(Math.PI * fraction) ** 2;
  return (1 - distance) / (1 + 12 * distance);
}

// Reserve more perimeter for the larger tiles as they rotate into the foreground.
const ringFraction = (fraction: number) => fraction + .28 * Math.sin(2 * Math.PI * fraction) / (2 * Math.PI);

export function ringPose(index: number, turn: number, count: number, radius: number, vertical = ringDepth(radius)) {
  const offset = ((index - turn) % count + count) % count;
  const angle = ringAngle(ringFraction(offset / count), radius, vertical);
  const depth = Math.cos(angle), front = (depth + 1) / 2;
  return { x: Math.sin(angle) * radius, y: depth * vertical, z: depth * 105,
    yaw: -Math.sin(angle) * 32, scale: .82 + front * .32 + .83 * foregroundWeight(offset / count), opacity: .58 + front * .42 };
}

/** How the folded globe unfolds: into the bottom dock ring, or into a circle around the globe itself. */
export type MenuLayout = 'dock' | 'orbit';
export const MENU_LAYOUTS = [
  { value: 'dock', label: '하단 링' },
  { value: 'orbit', label: '구체 둘레 링' },
] as const satisfies readonly { value: MenuLayout; label: string }[];
export const isMenuLayout = (value: unknown): value is MenuLayout => MENU_LAYOUTS.some(item => item.value === value);

export const ORBIT_FRONT_ANGLE = -Math.PI / 2;
/** Inner teeth sit at this fraction of the outer radius so adjacent hexes nest instead of sharing one circle. */
export const ORBIT_INNER_SCALE = .74;
/** Outer orbit radius for a globe diameter: sawtooth packing needs less pad than a single circle.
 *  The pad also has to seat the tile names, which sit under each hex. */
export const orbitRadius = (diameter: number) => (Number.isFinite(diameter) ? Math.max(0, diameter) : 0) * .5 + 62;
export const orbitTooth = (index: number) => index % 2 === 0 ? 1 : ORBIT_INNER_SCALE;

export function orbitGeometry(width: number, height: number, radius: number) {
  const landscape = height <= 500 && width > height;
  const compact = width <= 680;
  const horizontalRoom = Math.max(0, width / 2 - radius - 46);
  const preferredSpread = landscape ? 210 : compact ? 28 : Math.min(132, (width - 680) * .28 + 28);
  const spreadX = Math.min(preferredSpread, horizontalRoom);
  const verticalRoom = Math.max(0, height / 2 - radius - 100);
  const extraY = Math.min(54, verticalRoom);
  const spreadY = compact && !landscape ? Math.min(100, verticalRoom - extraY) : 0;
  return { spreadX, spreadY, extraY, aspect: landscape ? (radius + spreadX) / (radius + extraY) : 1 };
}

/** The front slot is at twelve o'clock. Short landscape views use one wide ellipse for label clearance. */
export function orbitPose(index: number, turn: number, count: number, radius: number, aspect = 1) {
  const offset = ((index - turn) % count + count) % count;
  const fraction = ringFraction(offset / count);
  const around = aspect > 1 ? ringAngle(fraction, aspect, 1) : fraction * Math.PI * 2;
  const angle = ORBIT_FRONT_ANGLE + around;
  const tooth = aspect > 1 ? 1 : orbitTooth(index);
  const r = radius * tooth;
  // Keep orbit tiles opaque so the scene behind them does not show through.
  return { x: Math.cos(angle) * r, y: Math.sin(angle) * r, z: 0, yaw: 0, angle, radius: r, tooth,
    scale: 1.05 + 1.13 * foregroundWeight(offset / count), opacity: 1 };
}

/** Quantize only the CSS boundary: JS engines may differ in the final bits of sin/cos. */
export function menuPoseStyle(pose:ReturnType<typeof ringPose>|ReturnType<typeof orbitPose>) {
  const cssNumber=(value:number)=>String(Number(value.toFixed(6)));
  const appearance={'--ring-scale':cssNumber(pose.scale),'--ring-opacity':cssNumber(pose.opacity)};
  return 'angle' in pose
    ? {...appearance,'--orbit-angle':`${cssNumber(pose.angle)}rad`,'--orbit-tooth':cssNumber(pose.tooth),'--orbit-outer':pose.tooth === 1 ? '1' : '0'}
    : {...appearance,'--ring-x':`${cssNumber(pose.x)}px`,'--ring-y':`${cssNumber(pose.y)}px`,
      '--ring-z':`${cssNumber(pose.z)}px`,'--ring-yaw':`${cssNumber(pose.yaw)}deg`};
}
