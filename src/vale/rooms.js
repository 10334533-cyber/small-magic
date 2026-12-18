// Visual fittings belong to their supporting walls, counters and furniture.
// Only called in the rendered world, after the authored physical kit is complete.
import { dressMarket } from './rooms-bellbridge.js';
import { dressPort } from './rooms-saltwind.js';
import { dressCountry } from './rooms-country.js';
import { dressUpstairs } from './rooms-upstairs.js';
import { dressUnderstairs } from './rooms-understairs.js';
import { fitSills } from './rooms-workshop.js';

export function dressRooms(a) {
  const site = a.id.split('/')[0];
  if (site === 'bellbridge') dressMarket(a);
  else if (site === 'saltwind') dressPort(a);
  else if (site === 'academy' || site === 'cider' || site === 'copper') dressCountry(a);
  // Hushwood has its own per-cabin decorator and no second floor.
  if (a.tall) {
    fitSills(a);
    dressUpstairs(a);
    dressUnderstairs(a);
  }
}
