// One canvas per picture. Keep the thin gilded rebate even on Low.
// Coordinates are measured on the wall with +Z into the room.
export const landscapes = ['hayfields', 'evening', 'harbour', 'vessel', 'stream', 'college'];

export function framedView(face, painting, y, width = 1.704, frame = 0x533027) {
  const h = width * .625;
  const gilt = painting === 'evening' ? 0xc68845 : 0xd79c42;
  const basic = { detail: 1 };
  face(0, y, .034, width+.16, h+.16, .077, frame, 'wood', basic);
  face(0, y, .076, width+.05, h+.05, .023, gilt, 'metal', basic);
  face(0, y, .088, width, h, .013, 0xe6cda7, painting, basic);
  // Catch the side light on the outer edge of the moulding.
  for (const k of [-1,1]) {
    face(k*(width*.5+.052), y, .076, .061, h+.157, .073, frame, 'moulding', { detail: 2 });
    face(0, y+k*(h*.5+.052), .076, width+.043, .061, .073, frame, 'moulding', { detail: 2 });
  }
}
