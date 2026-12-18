import { lineDamage } from './line-damage.js';

self.onmessage = ({ data: { id, d, grid, a, b, width, depth, lip } }) => {
  const plan = lineDamage(grid, a, b, width, depth, lip);
  self.postMessage({ id, d, plan }, [plan.cells.buffer, plan.delta.buffer, plan.bare.buffer]);
};
