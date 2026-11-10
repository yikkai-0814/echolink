/**
 * Decode images ahead of time so they appear instantly (Performance).
 * Used by the learning engine before a session and by the AAC board.
 *
 * Keep a reference to the returned elements while the screen is open: that
 * stops the browser from throwing the decoded pictures away.
 */
export function preloadImages(urls: string[]): Promise<HTMLImageElement[]> {
  return Promise.all(
    [...new Set(urls)].map((src) => {
      const img = new Image();
      img.src = src;
      return img.decode().then(
        () => img,
        () => img,
      );
    }),
  );
}
