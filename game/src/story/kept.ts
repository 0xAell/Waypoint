import { CanvasTexture, SRGBColorSpace } from 'three';
import type { BusModel } from '../bus/model';
import type { VisorCard } from '../bus/postcard';
import type { Negative } from './film';

/** One copy of Pip's chosen portrait for both views of the same coach.
 * The street can start before the walkable aisle has been constructed.
 * Decode lazily and discard late answers from a previous playthrough. */
export class KeptPortrait {
  private texture: CanvasTexture | null = null;
  private shot?: Negative;
  private inStory?: VisorCard;
  constructor(private road: BusModel) {}

  refresh(shot: Negative | undefined, inside?: VisorCard) {
    if (inside && this.inStory !== inside) {
      this.inStory = inside;
      inside.set(this.texture);
    }
    if (this.shot === shot) return;
    this.shot = shot;
    if (!shot) {
      this.mount(null);
      return;
    }
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      if (this.shot !== shot) return;
      const { naturalWidth: w, naturalHeight: h } = image;
      if (w > 960 || h > 600 || w < 1 || h < 1 || w * 5 !== h * 8) {
        this.mount(null);
        return;
      }
      const sheet = document.createElement('canvas');
      sheet.width = w;
      sheet.height = h;
      const ink = sheet.getContext('2d', { alpha: false });
      if (!ink) {
        this.mount(null);
        return;
      }
      ink.drawImage(image, 0, 0);
      const texture = new CanvasTexture(sheet);
      texture.name = 'A copy for the driver';
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = 4;
      this.mount(texture);
    };
    image.onerror = () => {
      if (this.shot === shot) this.mount(null);
    };
    image.src = shot.data;
  }

  private mount(texture: CanvasTexture | null) {
    const old = this.texture;
    this.texture = texture;
    this.road.setPostcard(texture);
    this.inStory?.set(texture);
    old?.dispose();
  }
}
