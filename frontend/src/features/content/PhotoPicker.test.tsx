// @vitest-environment jsdom
/**
 * The picture upload area: reachable by keyboard, opens the file picker,
 * and explains problems right next to it.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_ORIGINAL_BYTES, PhotoPicker } from './PhotoPicker';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const onChange = vi.fn();
beforeEach(() => {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  onChange.mockReset();
  act(() => root.render(<PhotoPicker label="Picture" value={null} onChange={onChange} />));
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const area = () => container.querySelector<HTMLElement>('[role="button"]')!;
async function drop(file: File) {
  await act(async () => {
    const e = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(e, 'dataTransfer', { value: { files: [file] } });
    area().dispatchEvent(e);
  });
}

describe('picture upload area', () => {
  it('is a keyboard-reachable button that opens the file picker with Enter', () => {
    expect(area().tabIndex).toBe(0);
    expect(container.textContent).toContain('Tap to add a photo');
    const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]:not([capture])')!;
    const click = vi.spyOn(fileInput, 'click').mockImplementation(() => {});
    act(() => area().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));
    expect(click).toHaveBeenCalledTimes(1);
  });

  it('offers "Take photo" (camera) and "Choose from device"', () => {
    const labels = [...container.querySelectorAll('button')].map((b) => b.textContent?.trim());
    expect(labels).toEqual(expect.arrayContaining(['Take photo', 'Choose from device']));
    expect(container.querySelector('input[capture="environment"]')).not.toBeNull();
  });

  it('explains a wrong file type next to the area', async () => {
    await drop(new File(['%PDF'], 'notes.pdf', { type: 'application/pdf' }));
    expect(container.querySelector('[role="alert"]')?.textContent).toMatch(/JPG, PNG or WebP/);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('explains a file that is too big', async () => {
    const big = new File(['x'], 'huge.jpg', { type: 'image/jpeg' });
    Object.defineProperty(big, 'size', { value: MAX_ORIGINAL_BYTES + 1 });
    await drop(big);
    expect(container.querySelector('[role="alert"]')?.textContent).toMatch(/too big/);
    expect(onChange).not.toHaveBeenCalled();
  });
});
