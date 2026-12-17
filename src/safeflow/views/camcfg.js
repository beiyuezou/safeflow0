/* 每个场景的相机预设
   r      环绕半径（米）
   phi    俯仰角（0 = 正俯视）
   theta  水平方位角
   cr     分屏对比时的半径系数（1 = 不变）
   target 视线中心 [x, y, z]
   topH   俯视模式的高度
   fp     第一人称活动范围（盒子）、出生点 sx/sz、视高 y + dy（相对脚下地面；有坡度的场景由 cellY 给出地面高度） */
export const CAMCFG = {
  wait: { r: 38, phi: 1.05, theta: 0.22, cr: 0.82, target: [0, 1, 1], topH: 22, fp: { x0: -38, x1: 38, z0: 0.8, z1: 7.2, y: 1.62, sx: -30, sz: 3 } },
  board: { r: 26, phi: 1.0, theta: 0.28, cr: 0.85, target: [0, 1, 0.4], topH: 20, fp: { x0: -14, x1: 14, z0: 1, z1: 7, y: 1.62, sx: -8, sz: 4 } },
  island: { r: 34, phi: 0.95, theta: 0.2, cr: 0.9, target: [0, 1, 0], topH: 24, fp: { x0: -56, x1: 56, z0: -4, z1: 4, y: 1.62, sx: -40, sz: 1 } },
  retrofit: { r: 38, phi: 0.9, theta: 2.9, cr: 0.86, target: [0, 1, 2.2], topH: 26, fp: { x0: -28, x1: 28, z0: 0.8, z1: 5.4, y: 1.62, sx: -20, sz: 1.8 } },
  entrance: { r: 21, phi: 0.7, theta: 2.95, cr: 0.9, target: [0, -1.2, 4.2], topH: 20, fp: { x0: -1.3, x1: 1.3, z0: -9, z1: 13.6, y: 0, dy: 1.62, sx: 0.7, sz: -4.2 } },
  vertical: { r: 25, phi: 1.14, theta: 0.3, cr: 0.8, target: [4.4, -2.6, 0.3], topH: 26, fp: { x0: -8, x1: 22, z0: -4.2, z1: 4.2, y: 1.62, sx: -6, sz: 0.2 } },
  gates: { r: 34, phi: 1.02, theta: 0.5, cr: 0.76, target: [1, 1.4, 0], topH: 26, fp: { x0: -17, x1: 17, z0: -8, z1: 8, y: 1.62, sx: -14, sz: 2 } },
  corridor: { r: 72, phi: 1.05, theta: 0.85, cr: 1.05, target: [104, 0, 14], topH: 150, fp: { x0: 2, x1: 104, z0: -1.2, z1: 1.2, y: 1.62, sx: 30, sz: 0 } },
  tunnel: { r: 62, phi: 1.0, theta: 0.34, cr: 0.95, target: [0, 2.2, -1], topH: 220, fp: { x0: -58, x1: 58, z0: -3.4, z1: -2.6, y: 1.2, dy: 1.62, sx: -30, sz: -3.1 } },
  carinside: { r: 21, phi: 0.78, theta: 0.22, cr: 0.85, target: [0, 1.1, 0], topH: 7, fp: { x0: -9.4, x1: 9.4, z0: -0.7, z1: 0.7, y: 0, dy: 1.62, sx: -8.9, sz: 0.4 } },
};
