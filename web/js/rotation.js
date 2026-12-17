// 星钻圣诞树 · 屏幕方向到 3D 旋转的映射（纯逻辑，可在 Node 中单测）
// 翻转状态是相机绕视线滚转 180°：屏幕坐标轴相对世界轴取反，所以拖拽增量和俯仰约束都按
// “视觉方向 / 视觉俯仰”换算，手指向右/向下时，树在屏幕上的反应与未翻转时保持一致。
export const DRAG_ROT_Y_PER_PX = 0.0065;
export const DRAG_ROT_X_PER_PX = 0.0045;
export const ROT_X_MIN = -0.42;
export const ROT_X_MAX = 0.55;

// 屏幕上的俯仰范围固定为 [ROT_X_MIN, ROT_X_MAX]；翻转后世界俯仰取反，约束区间随之取反。
function worldPitchRange(flip) {
  return flip ? { min: -ROT_X_MAX, max: -ROT_X_MIN } : { min: ROT_X_MIN, max: ROT_X_MAX };
}

export function dragToRotation({ dx, dy, flip, rotX }) {
  const dir = flip ? -1 : 1;
  const dRotY = dx * DRAG_ROT_Y_PER_PX * dir;
  const dRotX = dy * DRAG_ROT_X_PER_PX * dir;
  const { min, max } = worldPitchRange(flip);
  const nextRotX = Math.max(min, Math.min(max, rotX + dRotX));
  return { dRotY, rotX: nextRotX };
}
