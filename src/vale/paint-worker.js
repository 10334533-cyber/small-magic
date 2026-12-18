import { chartPixels } from './orchard-chart-pixels.js';
import { cloudPixels } from './cloud-pixels.js';
import { stormPixels } from './veil-pixels.js';
import { brushPixels } from './surface-pixels.js';
import { portraitPixels } from './room-portrait-pixels.js';

function send(name, pixels) {
  self.postMessage({ name, pixels }, [pixels.buffer]);
}

self.onmessage = ({ data }) => {
  // The sky binds the chart first, then the clouds, before the town loads.
  if (data.chart) send('chart', chartPixels());
  if (data.clouds) send('clouds', cloudPixels());
  if (data.brush) send('brush', brushPixels());
  if (data.portraits) send('portraits', portraitPixels());
  if (data.storm) send('storm', stormPixels());
  self.postMessage(null);
  self.close();
};
