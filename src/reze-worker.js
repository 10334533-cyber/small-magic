// Reze's shape, worked out away from the page (reze-body.js).
import { buildGeometry, handed } from './reze-body.js';

self.onmessage = () => {
  const data = buildGeometry();
  self.postMessage(data, handed(data));
};
