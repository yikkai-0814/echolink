import { describe, expect, it } from 'vitest';
import { extensionFor, formatSeconds, pickRecordingMimeType, promptFor, scaledSize } from './recording';

describe('voice recording', () => {
  it('records WebM/Opus where the browser can (Chrome, Edge, Android)', () => {
    expect(pickRecordingMimeType(() => true)).toBe('audio/webm;codecs=opus');
  });

  it('falls back to MP4 on Safari / iPad', () => {
    expect(pickRecordingMimeType((t) => t === 'audio/mp4')).toBe('audio/mp4');
  });

  it("lets the browser choose when it supports none of the listed formats", () => {
    expect(pickRecordingMimeType(() => false)).toBe('');
  });

  it('names the uploaded file after its format', () => {
    expect(extensionFor('audio/webm;codecs=opus')).toBe('webm');
    expect(extensionFor('audio/mp4')).toBe('m4a');
    expect(extensionFor('audio/ogg;codecs=opus')).toBe('ogg');
    expect(extensionFor('')).toBe('webm');
  });

  it('shows the script the teacher reads out, in the recording language', () => {
    expect(promptFor('water bottle', 'en')).toBe('Find the water bottle');
    expect(promptFor('botol air', 'ms')).toBe('Cari botol air');
    expect(formatSeconds(1234)).toBe('1.2 s');
  });
});

describe('photo resizing', () => {
  it('scales a big camera photo so its longest side is 800 px, keeping the shape', () => {
    expect(scaledSize(4032, 3024)).toEqual({ width: 800, height: 600 });
    expect(scaledSize(3024, 4032)).toEqual({ width: 600, height: 800 });
  });

  it('never enlarges a small picture', () => {
    expect(scaledSize(300, 200)).toEqual({ width: 300, height: 200 });
  });
});
