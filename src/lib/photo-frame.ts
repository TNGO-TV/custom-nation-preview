/* Every product photo in the store stands in a 16:9 frame. The whole product is always kept: a photo is given room, never cut. */
type Picture = ImageBitmap | HTMLImageElement | HTMLCanvasElement;
const WIDE = 16 / 9;
const size = (picture: Picture) => "naturalWidth" in picture ? [picture.naturalWidth, picture.naturalHeight] : [picture.width, picture.height];
function sheet(width: number, height: number, fill = "#fff") {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width)); canvas.height = Math.max(1, Math.round(height));
  const draw = canvas.getContext("2d", { willReadFrequently: true })!;
  draw.imageSmoothingQuality = "high"; draw.fillStyle = fill; draw.fillRect(0, 0, canvas.width, canvas.height);
  return { canvas, draw };
}
/** Where the product stands on a plain background, and that background's colour. Nothing when the photo has a scene around it, or the product runs off its edge. */
export function plain({ data, width, height }: Pick<ImageData, "data" | "width" | "height">): { left: number; top: number; right: number; bottom: number; colour: string } | null {
  const edge: number[] = [];
  for (let x = 0; x < width; x++) edge.push(x, (height - 1) * width + x);
  for (let y = 1; y < height - 1; y++) edge.push(y * width, y * width + width - 1);
  const middle = [0, 1, 2].map(part => edge.map(pixel => data[pixel * 4 + part]).sort((a, b) => a - b)[edge.length >> 1]);
  const away = (pixel: number) => Math.abs(data[pixel * 4] - middle[0]) + Math.abs(data[pixel * 4 + 1] - middle[1]) + Math.abs(data[pixel * 4 + 2] - middle[2]);
  if (edge.filter(pixel => away(pixel) > 30).length > edge.length * 0.01) return null;
  let left = width, top = height, right = -1, bottom = -1;
  for (let pixel = 0; pixel < width * height; pixel++) {
    if (away(pixel) <= 30) continue;
    const x = pixel % width, y = (pixel - x) / width;
    if (x < left) left = x; if (x > right) right = x; if (y < top) top = y; if (y > bottom) bottom = y;
  }
  return right < 0 ? null : { left, top, right: right + 1, bottom: bottom + 1, colour: `rgb(${middle.join(" ")})` };
}
/** The product photo in 16:9. On a plain background the product is centred and fills the frame; any other photo stands whole on a soft copy of itself. */
export function framed(picture: Picture): HTMLCanvasElement {
  const [width, height] = size(picture), scale = Math.min(1, 480 / Math.max(width, height)), look = sheet(width * scale, height * scale);
  look.draw.drawImage(picture, 0, 0, look.canvas.width, look.canvas.height);
  const found = plain(look.draw.getImageData(0, 0, look.canvas.width, look.canvas.height));
  if (found) {
    const by = width / look.canvas.width, wide = (found.right - found.left) * by, tall = (found.bottom - found.top) * by;
    const across = Math.max(wide * 1.14, tall * 1.18 * WIDE), out = Math.min(1600, Math.max(across, 800)), grow = out / across, made = sheet(out, out / WIDE, found.colour);
    made.draw.drawImage(picture, out / 2 - (found.left * by + wide / 2) * grow, out / WIDE / 2 - (found.top * by + tall / 2) * grow, width * grow, height * grow);
    return made.canvas;
  }
  const out = Math.min(1600, Math.max(width, height * WIDE)), made = sheet(out, out / WIDE), whole = Math.min(out / width, out / WIDE / height);
  if (Math.abs(width / height / WIDE - 1) >= 0.02) {
    // Drawn very small and then large again, a photo turns into its own soft colours.
    const soft = sheet(24, 14);
    soft.draw.drawImage(picture, 0, 0, 24, 14); made.draw.drawImage(soft.canvas, 1, 1, 22, 12, 0, 0, made.canvas.width, made.canvas.height);
  }
  made.draw.drawImage(picture, (made.canvas.width - width * whole) / 2, (made.canvas.height - height * whole) / 2, width * whole, height * whole);
  return made.canvas;
}
/** Whether the right side of a wide photo is the calmer one, so the words can stand there without covering what the photo shows. */
export function calmRight(picture: Picture): boolean {
  const { canvas: { width, height }, draw } = sheet(96, 54);
  draw.drawImage(picture, 0, 0, width, height);
  const { data } = draw.getImageData(0, 0, width, height), side = Math.round(width * 0.42), busy = [0, 0];
  const grey = (x: number, y: number) => { const at = (y * width + x) * 4; return data[at] * 0.3 + data[at + 1] * 0.6 + data[at + 2] * 0.1; };
  for (let y = Math.round(height * 0.3); y < height - 1; y++) for (let x = 0; x < side - 1; x++) for (const [half, from] of [0, width - side].entries())
    busy[half] += Math.abs(grey(from + x, y) - grey(from + x + 1, y)) + Math.abs(grey(from + x, y) - grey(from + x, y + 1));
  return busy[1] < busy[0];
}
