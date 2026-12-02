// The Divine General's shape, worked out away from the page: it takes a second or two (mahoraga-body.js).
import { buildGeometry, handed } from './mahoraga-body.js';

self.onmessage = () => {
  const data = buildGeometry();
  self.postMessage(data, handed(data));
};
