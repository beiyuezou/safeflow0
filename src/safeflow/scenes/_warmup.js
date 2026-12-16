/* 预热：按 12 Hz 空跑 sec 秒，让“随时间累积客流”的场景一打开就是稳定人流。
   不预热的话，列车/高峰类场景打开瞬间是空场，指标会从 0 跳起来。 */
/* 入场预热：让随时间累积客流的场景一打开就是稳定人流，而不是从 0 人开始 */
export function warmUp(sim, sec) {
  const n = Math.round(sec * 12);
  for (let i = 0; i < n; i++) sim.step(1 / 12);
}
