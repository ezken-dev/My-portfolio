const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The part of an <img>/<video> box that really shows the picture. */
export function shown(el: HTMLElement): DOMRect {
  const r = el.getBoundingClientRect(), i = el as HTMLImageElement & HTMLVideoElement, w = i.naturalWidth || i.videoWidth, h = i.naturalHeight || i.videoHeight;
  if (!w || getComputedStyle(el).objectFit !== 'contain') return r;
  const k = Math.min(r.width / w, r.height / h);
  return new DOMRect(r.x + (r.width - w * k) / 2, r.y + (r.height - h * k) / 2, w * k, h * k);
}

/** A still of whatever a picture or a playing clip shows right now. */
export function still(el: HTMLElement): HTMLElement {
  if (el instanceof HTMLVideoElement && el.videoWidth) {
    const c = document.createElement('canvas'); c.width = el.videoWidth; c.height = el.videoHeight;
    c.getContext('2d')!.drawImage(el, 0, 0);
    return c;
  }
  const i = new Image(); i.src = el instanceof HTMLVideoElement ? el.poster : (el as HTMLImageElement).currentSrc || (el as HTMLImageElement).src;
  return i;
}

/** Carry one picture from a card to its new place (or back) so that it never blinks out. */
export async function fly(pic: HTMLElement, a: DOMRect, b: DOMRect, ra: number, rb: number, host: HTMLElement, ms = 780) {
  if (calm()) return;
  Object.assign(pic.style, { position: 'fixed', zIndex: '90', margin: '0', maxWidth: 'none', objectFit: 'cover', objectPosition: '50% 0', pointerEvents: 'none', willChange: 'left, top, width, height' });
  host.append(pic);
  const at = (r: DOMRect, q: number) => ({ left: `${r.x}px`, top: `${r.y}px`, width: `${r.width}px`, height: `${r.height}px`, borderRadius: `${q}px` });
  await pic.animate([at(a, ra), at(b, rb)], { duration: ms, easing: 'cubic-bezier(.3, 0, .08, 1)', fill: 'forwards' }).finished.catch(() => {});
}
export const onScreen = (r?: DOMRect | null) => !!r && r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
