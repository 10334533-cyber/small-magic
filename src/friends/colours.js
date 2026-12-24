// A seat keeps its colour across the wizard, compass and map.
export const FRIEND_COLOURS = ['#ffe2a0', '#8af3db', '#d5b7ff', '#ffa695'];

export function friendName(player) {
  return (typeof player.name === 'string' && player.name.trim()) || 'Wizard ' + (player.seat + 1);
}
