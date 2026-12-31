import { canvasTexture } from '../../../core/builder';
import { lastMail } from './panorama';

// A reply in the same inks as the print above the counter. Paint it
// once, when the last leaf turns. The saloon keeps its own impression
// so the texture can outlive the roadside, but only for this service.
export function reply() {
  const ink = canvasTexture(1280, 800, c => {
    const paper = c.createLinearGradient(0, 0, 0, 800);
    paper.addColorStop(0, '#e0bd80');
    paper.addColorStop(0.56, '#fff0cd');
    paper.addColorStop(1, '#f4dba7');
    c.fillStyle = paper;
    c.fillRect(0, 0, 1280, 800);
    c.save();
    c.translate(19, 17);
    c.scale(1242 / 1600, 1);
    lastMail(c);
    c.restore();

    const blue = '#102d37',
      wine = '#963324';
    c.fillStyle = blue;
    c.fillRect(24, 435, 1232, 5);
    c.fillRect(25, 451, 1230, 2);
    c.save();
    c.translate(45, 562);
    c.rotate(-0.021);
    c.font = 'italic 92px Georgia,serif';
    c.fillText('Evelyn,', 12, 0);
    c.font = 'italic 84px Georgia,serif';
    c.fillText('I saved you one more night.', 9, 105, 845);
    c.font = 'italic 94px Georgia,serif';
    c.fillText('Marek', 545, 196, 306);
    c.restore();
    c.translate(1104, 619);
    c.rotate(-0.236);
    c.lineWidth = 8;
    c.strokeStyle = c.fillStyle = wine;
    for (const r of [137, 120]) {
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.stroke();
    }
    c.textAlign = 'center';
    c.font = 'bold 101px Georgia,serif';
    c.fillText('31', 0, 17);
    c.font = 'bold 38px Georgia,serif';
    c.fillText('DEC', 0, 66);
    c.font = 'bold 24px Georgia,serif';
    c.fillText('LINE 13', 0, -66);
    c.fillRect(-71, 26, 142, 4);
  });
  ink.name = 'December 31 · Night Office';
  return ink;
}
