/**
 * Uploads in Cloudinary (production). Uses Cloudinary's REST upload API
 * directly with signed requests, so no extra package is needed.
 *
 * - Pictures are "image" resources, recordings are "video" resources
 *   (Cloudinary keeps audio under video), the generated SVG placeholder
 *   avatar is a "raw" file.
 * - The public id is <folder>/uploads/<uuid>, chosen by our server.
 * - Files are delivered over HTTPS from res.cloudinary.com with CORS, so the
 *   tablet's audio player and the service worker's offline cache can use them.
 *
 * Signing (https://cloudinary.com/documentation/authentication_signatures):
 * sort the signed parameters by name, join as a=1&b=2, append the API secret,
 * SHA-1 it. The secret itself is never sent.
 */
import { createHash } from 'node:crypto';
import { HttpError } from '../../middleware/errorHandler';
import type { MediaStorage, StoredKind } from './mediaStorage';

export interface CloudinaryOptions {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  folder: string;
}

type ResourceType = 'image' | 'video' | 'raw';

const resourceTypeFor = (kind: StoredKind): ResourceType => (kind === 'audio' ? 'video' : kind === 'generated-svg' ? 'raw' : 'image');

/** Pure (tested): Cloudinary's request signature for these parameters. */
export function cloudinarySignature(params: Record<string, string | number>, apiSecret: string): string {
  const toSign = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return createHash('sha1').update(toSign + apiSecret).digest('hex');
}

export class CloudinaryStorage implements MediaStorage {
  constructor(
    private readonly opts: CloudinaryOptions,
    private readonly http: typeof fetch = (...args) => fetch(...args),
    private readonly now: () => number = () => Date.now(),
  ) {}

  private endpoint(type: ResourceType, action: 'upload' | 'destroy') {
    return `https://api.cloudinary.com/v1_1/${this.opts.cloudName}/${type}/${action}`;
  }

  private signedForm(params: Record<string, string | number>): FormData {
    const form = new FormData();
    for (const [k, v] of Object.entries(params)) form.append(k, String(v));
    form.append('api_key', this.opts.apiKey);
    form.append('signature', cloudinarySignature(params, this.opts.apiSecret));
    return form;
  }

  async save(bytes: Buffer, name: string, ext: string, kind: StoredKind): Promise<string> {
    const type = resourceTypeFor(kind);
    // Raw files keep their extension in the public id; images and video get it from the format.
    const publicId = `${this.opts.folder}/uploads/${name}${type === 'raw' ? `.${ext}` : ''}`;
    const form = this.signedForm({ public_id: publicId, timestamp: Math.floor(this.now() / 1000) });
    form.append('file', new Blob([new Uint8Array(bytes)]), `${name}.${ext}`);

    const res = await this.http(this.endpoint(type, 'upload'), { method: 'POST', body: form, signal: AbortSignal.timeout(20_000) });
    const body = (await res.json().catch(() => ({}))) as { secure_url?: string; error?: { message?: string } };
    if (!res.ok || !body.secure_url) {
      console.error('[storage] Cloudinary upload failed:', res.status, body.error?.message);
      throw new HttpError(502, 'The file could not be stored. Please try again.');
    }
    return body.secure_url;
  }

  owns(url: string): boolean {
    return url.startsWith(`https://res.cloudinary.com/${this.opts.cloudName}/`);
  }

  /**
   * https://res.cloudinary.com/<cloud>/<type>/upload/v<version>/<public id>[.<ext>]
   * -> resource type + public id (without the extension, except for raw files).
   */
  static parseUrl(url: string): { type: ResourceType; publicId: string } | null {
    const m = url.match(/^https:\/\/res\.cloudinary\.com\/[^/]+\/(image|video|raw)\/upload\/(?:v\d+\/)?(.+)$/);
    if (!m) return null;
    const type = m[1] as ResourceType;
    const path = decodeURIComponent(m[2]);
    return { type, publicId: type === 'raw' ? path : path.replace(/\.[a-z0-9]+$/i, '') };
  }

  async remove(url: string): Promise<void> {
    if (!this.owns(url)) return;
    const parsed = CloudinaryStorage.parseUrl(url);
    if (!parsed) return;
    const form = this.signedForm({ public_id: parsed.publicId, timestamp: Math.floor(this.now() / 1000) });
    const res = await this.http(this.endpoint(parsed.type, 'destroy'), { method: 'POST', body: form }).catch(() => null);
    // A failed delete only leaves an unused file behind; it never blocks the teacher.
    if (!res?.ok) console.warn('[storage] Cloudinary delete failed for', parsed.publicId, res?.status);
  }
}
