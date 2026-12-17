// 星钻圣诞树 · 竖屏构图自适应
// 参考工程为横屏桌面机位（距离 30.2，树仅占约 66% 高度）。
// 手机竖屏（约 20:9）下按“树基 → 顶星占画面高度约 84%”反解相机距离与注视点，
// 使主体顶到标题下方、底部留出雪花余量；相机高度沿用参考机位的比例（7.2 / 30.2）。

export const CAMERA_FOV = 44;
export const CAMERA_SLOPE = 7.2 / 30.2;
export const TREE_BASE_Y = -5.4;
export const TREE_TOP_Y = 11.12; // 树尖 10.6 + 顶星中心抬升 0.52
export const TREE_BASE_RADIUS = 5.35;
export const TARGET_TREE_HEIGHT_FRACTION = 0.84;
export const TARGET_TOP_MARGIN = 0.085; // 顶部避开“Merry Christmas”弧标题与菜单按钮

const MIN_DISTANCE = 8;
const MAX_DISTANCE = 120;

/**
 * 把世界坐标点投影到 NDC。
 * @param {{x:number,y:number,z:number}} point
 * @param {number} distance 相机到注视点的水平距离（即 ctrl.zoom）
 * @param {number} lookAtY 注视点高度
 * @param {number} aspect 宽高比
 */
export function projectPoint(point, distance, lookAtY, aspect) {
  const camX = 0;
  const camY = distance * CAMERA_SLOPE;
  const camZ = distance;

  let fx = 0, fy = lookAtY - camY, fz = -distance;
  const fl = Math.hypot(fx, fy, fz);
  fx /= fl; fy /= fl; fz /= fl;

  // right = normalize(cross(forward, worldUp(0,1,0))) = (-fz, 0, fx)
  let rx = -fz, rz = fx;
  const rl = Math.hypot(rx, rz);
  rx /= rl; rz /= rl;

  // up = cross(right, forward)，right 的 y 分量为 0：
  // ( -rz*fy, rz*fx - rx*fz, rx*fy )
  const ux = -rz * fy;
  const uy = rz * fx - rx * fz;
  const uz = rx * fy;

  const vx = point.x - camX;
  const vy = point.y - camY;
  const vz = point.z - camZ;
  const depth = vx * fx + vy * fy + vz * fz;
  const tanHalfFov = Math.tan((CAMERA_FOV / 2) * Math.PI / 180);
  const ndcX = (vx * rx + vz * rz) / (depth * tanHalfFov * aspect);
  const ndcY = (vx * ux + vy * uy + vz * uz) / (depth * tanHalfFov);
  return {
    ndcX,
    ndcY,
    screenY: (1 - ndcY) / 2, // 0 = 顶部，1 = 底部
    screenX: (ndcX + 1) / 2,
  };
}

function solveDistance(aspect, lookAtY) {
  let lo = MIN_DISTANCE, hi = MAX_DISTANCE;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    const top = projectPoint({ x: 0, y: TREE_TOP_Y, z: 0 }, mid, lookAtY, aspect).screenY;
    const bottom = projectPoint({ x: 0, y: TREE_BASE_Y, z: 0 }, mid, lookAtY, aspect).screenY;
    // 距离越近，树在画面里越高（占比越大）
    if (bottom - top > TARGET_TREE_HEIGHT_FRACTION) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

function solveLookAtY(aspect, distance) {
  let lo = -10, hi = 20;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    const top = projectPoint({ x: 0, y: TREE_TOP_Y, z: 0 }, distance, mid, aspect).screenY;
    // 注视点越高，画面内容越往下移，顶星 screenY 越大
    if (top < TARGET_TOP_MARGIN) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * 计算竖屏/任意宽高比下的相机参数。
 * 竖直视角固定，因此竖直构图与宽高比无关；宽高比只影响树基两侧的横向裁切。
 * @param {number} aspect window.innerWidth / window.innerHeight
 */
export function computeFraming(aspect) {
  const safeAspect = Number.isFinite(aspect) && aspect > 0.15 ? aspect : 9 / 20;

  let lookAtY = 2.45;
  let distance = solveDistance(safeAspect, lookAtY);
  // 两轮交替求解，让高度占比与顶部余量同时精确成立
  for (let i = 0; i < 2; i++) {
    lookAtY = solveLookAtY(safeAspect, distance);
    distance = solveDistance(safeAspect, lookAtY);
  }

  const top = projectPoint({ x: 0, y: TREE_TOP_Y, z: 0 }, distance, lookAtY, safeAspect);
  const bottom = projectPoint({ x: 0, y: TREE_BASE_Y, z: 0 }, distance, lookAtY, safeAspect);
  const baseEdge = projectPoint(
    { x: TREE_BASE_RADIUS, y: TREE_BASE_Y, z: 0 },
    distance, lookAtY, safeAspect,
  );

  return {
    fov: CAMERA_FOV,
    aspect: safeAspect,
    distance,
    cameraY: distance * CAMERA_SLOPE,
    lookAtY,
    topFraction: top.screenY,
    bottomFraction: bottom.screenY,
    heightFraction: bottom.screenY - top.screenY,
    baseEdgeNdcX: baseEdge.ndcX,
  };
}
