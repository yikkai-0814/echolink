/**
 * Prepares a chosen photo for upload: big camera photos (often 3–5 MB) are
 * scaled to at most 800 px and saved as JPEG, so the child's tablet can
 * preload them quickly (Performance). Small pictures are sent unchanged.
 */
import { MAX_UPLOAD_BYTES, scaledSize } from './recording';

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];

export async function preparePhoto(file: File): Promise<Blob> {
  if (!ACCEPTED.includes(file.type)) throw new Error('Please choose a JPG, PNG or WebP picture.');

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('That picture could not be opened.');
  }
  const { width, height } = scaledSize(bitmap.width, bitmap.height);
  if (width === bitmap.width && file.size <= MAX_UPLOAD_BYTES) {
    bitmap.close();
    return file; // already small enough
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff'; // JPEG has no transparency
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
  if (!blob) throw new Error('That picture could not be prepared.');
  return blob;
}
