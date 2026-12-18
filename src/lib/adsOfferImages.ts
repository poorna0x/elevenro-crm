/** Instant cart/checkout thumbs: reuse decoded card pixels, else a tiny JPEG. */

const offerDecodedThumbs = new Map<string, string>();

export function rememberOfferPhoto(src: string, img: HTMLImageElement) {
  if (!src || !img.naturalWidth || offerDecodedThumbs.has(src)) return;
  try {
    const size = 168;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const sw = img.naturalWidth;
    const sh = img.naturalHeight;
    const side = Math.min(sw, sh);
    const sx = (sw - side) / 2;
    const sy = (sh - side) / 2;
    ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
    offerDecodedThumbs.set(src, canvas.toDataURL('image/jpeg', 0.82));
  } catch {
    /* canvas may be blocked; tiny JPEG fallback still works */
  }
}

export function cartPhotoSrc(image: string, thumb?: string) {
  return offerDecodedThumbs.get(image) || thumb || image;
}

export function preloadOfferThumbs(urls: string[]) {
  urls.forEach((url) => {
    const img = new Image();
    img.decoding = 'sync';
    try {
      img.fetchPriority = 'high';
    } catch {
      /* older browsers */
    }
    img.src = url;
  });
}
