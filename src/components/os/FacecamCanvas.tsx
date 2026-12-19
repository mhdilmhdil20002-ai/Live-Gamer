import { useEffect, useRef } from 'react';
import { CharacterCustomization } from '../../types/game';
import { computePortraitSkinFilter, getPresetById } from '../../data/characterPresets';

interface FacecamCanvasProps {
  character: CharacterCustomization;
  speaking?: boolean;
  mood?: 'happy' | 'excited' | 'neutral' | 'focused';
  width?: number;
  height?: number;
  className?: string;
}

export function FacecamCanvas({
  character,
  speaking = false,
  mood = 'happy',
  width = 160,
  height = 120,
  className = '',
}: FacecamCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const portraitImgRef = useRef<{ src: string; img: HTMLImageElement; ready: boolean } | null>(null);

  useEffect(() => {
    const src = character.portraitSrc;
    if (!src) {
      portraitImgRef.current = null;
      return;
    }
    if (portraitImgRef.current?.src === src) return;
    const img = new Image();
    img.src = src;
    const entry = { src, img, ready: false };
    img.onload = () => {
      entry.ready = true;
    };
    portraitImgRef.current = entry;
  }, [character.portraitSrc]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      const w = width;
      const h = height;
      ctx.clearRect(0, 0, w, h);

      // Subtle RGB creator room backdrop
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(0.55, '#1e1b4b');
      grad.addColorStop(1, '#0c4a6e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Soft ambient neon bars in background
      const hue1 = (t * 28) % 360;
      const hue2 = (hue1 + 140) % 360;
      ctx.fillStyle = `hsla(${hue1}, 85%, 58%, 0.25)`;
      ctx.fillRect(10, 12, 4, h * 0.65);
      ctx.fillStyle = `hsla(${hue2}, 85%, 60%, 0.22)`;
      ctx.fillRect(w - 14, 18, 4, h * 0.55);

      // Gentle breathing / head sway
      const bobY = Math.sin(t * 2.1) * 1.8 + (speaking ? Math.sin(t * 9) * 0.8 : 0);
      const swayX = Math.cos(t * 1.3) * 1.2;
      const cx = w / 2 + swayX;
      const cy = h * 0.52 + bobY;
      const scale = Math.min(w, h) / 120;

      // Render high-resolution cropped reference portrait if player selected one
      if (character.portraitSrc && portraitImgRef.current?.ready) {
        const preset = getPresetById(character.portraitId);
        const talkScale = speaking ? 1 + Math.abs(Math.sin(t * 11)) * 0.03 : 1;
        const drawH = h * 0.96 * (character.jawHeight ?? 1) * talkScale;
        const drawW = drawH * (character.faceWidth ?? 1);
        ctx.save();
        ctx.fillStyle = character.clothingColor || '#1e3a5f';
        ctx.beginPath();
        ctx.ellipse(w / 2, h + 6, w * 0.42, h * 0.28, 0, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.filter = computePortraitSkinFilter(character.skinColor, preset?.baseSkinColor);
        ctx.drawImage(
          portraitImgRef.current.img,
          cx - drawW / 2,
          h - drawH + bobY * 0.7 - 2,
          drawW,
          drawH,
        );
        ctx.filter = 'none';
        if (character.gender === 'male' && character.beardStyle && character.beardStyle !== 'none') {
          ctx.fillStyle = character.beardColor || character.hairColor || '#1f1b18';
          const by = h - drawH * (1 - (preset?.beardAnchorY ?? 0.72)) + bobY * 0.7 - 2;
          ctx.globalAlpha = character.beardStyle === 'stubble' ? 0.28 : 0.85;
          if (character.beardStyle === 'mustache' || character.beardStyle === 'handlebar' || character.beardStyle === 'goatee' || character.beardStyle === 'beard_mustache') {
            ctx.beginPath();
            ctx.ellipse(cx, by, drawW * 0.14, drawH * 0.032, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          if (character.beardStyle === 'stubble' || character.beardStyle === 'short_beard' || character.beardStyle === 'full_beard' || character.beardStyle === 'beard_mustache' || character.beardStyle === 'goatee') {
            ctx.beginPath();
            ctx.ellipse(cx, by + drawH * 0.095, drawW * (character.beardStyle === 'goatee' ? 0.09 : 0.21), drawH * 0.085, 0, 0, Math.PI);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
        ctx.restore();

        // Speaking equalizer bar + CAM badge
        if (speaking) {
          ctx.fillStyle = '#22c55e';
          for (let i = 0; i < 4; i++) {
            const bh = 3 + Math.abs(Math.sin(t * 14 + i * 1.2)) * 8;
            ctx.fillRect(8 + i * 4, h - 8 - bh, 2.5, bh);
          }
        }
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(w - 38, 6, 32, 13);
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(w - 31, 12.5, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 7.5px sans-serif';
        ctx.fillText('CAM', w - 25, 15);

        rafId = requestAnimationFrame(draw);
        return;
      }

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);

      // Shoulders / clothing
      ctx.fillStyle = character.clothingColor || '#1e3a5f';
      ctx.beginPath();
      ctx.ellipse(0, 52, 44, 28, 0, Math.PI, Math.PI * 2);
      ctx.lineTo(44, 70);
      ctx.lineTo(-44, 70);
      ctx.closePath();
      ctx.fill();

      // Collar detail
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 26, 12, 0.2, Math.PI - 0.2);
      ctx.stroke();

      // Neck
      ctx.fillStyle = character.skinColor || '#e0b08a';
      ctx.fillRect(-9, 14, 18, 18);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.beginPath();
      ctx.ellipse(0, 16, 10, 5, 0, 0, Math.PI);
      ctx.fill();

      // Back hair for long/wavy/ponytail
      ctx.fillStyle = character.hairColor || '#1f1b18';
      if (character.hairStyle === 'long' || character.hairStyle === 'wavy') {
        ctx.beginPath();
        ctx.roundRect(-29, -30, 58, 66, 20);
        ctx.fill();
      } else if (character.hairStyle === 'ponytail') {
        ctx.beginPath();
        ctx.ellipse(22, -4, 9, 22, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ears
      ctx.fillStyle = character.skinColor || '#e0b08a';
      ctx.beginPath();
      ctx.ellipse(-24, -4, 5, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(24, -4, 5, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Earrings accessory
      if (character.accessory === 'earrings') {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(-25, 4, 2.5, 0, Math.PI * 2);
        ctx.arc(25, 4, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Face shape
      ctx.fillStyle = character.skinColor || '#e0b08a';
      ctx.beginPath();
      if (character.faceShape === 'round') {
        ctx.ellipse(0, -6, 25, 25, 0, 0, Math.PI * 2);
      } else if (character.faceShape === 'square') {
        ctx.roundRect(-24, -30, 48, 50, 12);
      } else if (character.faceShape === 'heart') {
        ctx.moveTo(0, 21);
        ctx.bezierCurveTo(-24, 6, -28, -28, 0, -30);
        ctx.bezierCurveTo(28, -28, 24, 6, 0, 21);
      } else if (character.faceShape === 'diamond') {
        ctx.moveTo(0, -32);
        ctx.lineTo(24, -4);
        ctx.lineTo(0, 22);
        ctx.lineTo(-24, -4);
        ctx.closePath();
      } else {
        ctx.ellipse(0, -5, 23, 27, 0, 0, Math.PI * 2);
      }
      ctx.fill();

      // Freckles / beauty mark
      if (character.freckles === 'freckles') {
        ctx.fillStyle = 'rgba(120,62,38,0.45)';
        [[-11, 1], [-8, 3], [-14, 3], [11, 1], [8, 3], [14, 3]].forEach(([fx, fy]) => {
          ctx.beginPath();
          ctx.arc(fx, fy, 1.1, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (character.freckles === 'beauty_mark') {
        ctx.fillStyle = '#3b2314';
        ctx.beginPath();
        ctx.arc(10, 6, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Natural blinking cycle
      const blinkCycle = t % 3.8;
      const isBlinking = blinkCycle > 3.62;
      const eyeH = isBlinking ? 1 : character.eyeShape === 'wide' || character.eyeShape === 'round' ? 4.8 : 3.8;

      // Eyes
      [-9.5, 9.5].forEach((ex) => {
        if (!isBlinking) {
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.ellipse(ex, -6, 5.4, eyeH, 0, 0, Math.PI * 2);
          ctx.fill();

          const lookX = Math.sin(t * 0.7) * 0.9;
          ctx.fillStyle = character.eyeColor || '#4b2e19';
          ctx.beginPath();
          ctx.arc(ex + lookX, -6, 2.7, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(ex + lookX, -6, 1.3, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(ex + lookX + 1, -7.2, 0.9, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.strokeStyle = '#1e1b18';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(ex - 5, -6);
          ctx.lineTo(ex + 5, -6);
          ctx.stroke();
        }

        // Eyelashes
        if (character.eyelashes === 'long' || character.eyelashes === 'bold') {
          ctx.strokeStyle = '#111827';
          ctx.lineWidth = character.eyelashes === 'bold' ? 1.8 : 1.2;
          ctx.beginPath();
          ctx.moveTo(ex - 5, -9);
          ctx.quadraticCurveTo(ex, -11.2, ex + 5, -9);
          ctx.stroke();
        }
      });

      // Eyebrows
      const browLift = mood === 'excited' ? -2.2 : mood === 'focused' ? 1.1 : 0;
      ctx.strokeStyle = character.hairColor || '#1f1b18';
      ctx.lineWidth = character.eyebrows === 'thick' ? 3 : 2;
      ctx.lineCap = 'round';
      [-9.5, 9.5].forEach((ex, i) => {
        const dir = i === 0 ? -1 : 1;
        ctx.beginPath();
        if (character.eyebrows === 'arched') {
          ctx.moveTo(ex - 5, -13 + browLift);
          ctx.quadraticCurveTo(ex, -16.5 + browLift, ex + 5, -13 + browLift);
        } else {
          ctx.moveTo(ex - 5, -13 + browLift + (mood === 'focused' ? dir * 1 : 0));
          ctx.lineTo(ex + 5, -13 + browLift - (mood === 'focused' ? dir * 1 : 0));
        }
        ctx.stroke();
      });

      // Nose
      ctx.strokeStyle = 'rgba(90,50,30,0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      if (character.noseShape === 'button') {
        ctx.arc(0, 1.5, 2.2, 0.2, Math.PI - 0.2);
      } else {
        ctx.moveTo(0, -4);
        ctx.lineTo(character.noseShape === 'wide' ? 3 : 2, 2);
        ctx.lineTo(-2, 2.5);
      }
      ctx.stroke();

      // Mouth with speaking lip-sync
      const talkOpen = speaking ? Math.abs(Math.sin(t * 14)) * 5.2 + 1.5 : 0;
      if (speaking || mood === 'excited') {
        ctx.fillStyle = '#7f1d1d';
        ctx.beginPath();
        ctx.ellipse(0, 10.5, 6.2, Math.max(2.6, talkOpen), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-3.8, 8.6, 7.6, 1.8);
      } else {
        ctx.strokeStyle = '#7c2d12';
        ctx.lineWidth = character.mouthShape === 'full' ? 2.6 : 1.9;
        ctx.beginPath();
        if (mood === 'neutral') {
          ctx.moveTo(-5.5, 10.5);
          ctx.lineTo(5.5, 10.5);
        } else {
          ctx.moveTo(-6.5, 9.5);
          ctx.quadraticCurveTo(0, 14.5, 6.5, 9.5);
        }
        ctx.stroke();
      }

      // Front Hair
      ctx.fillStyle = character.hairColor || '#1f1b18';
      if (character.hairStyle === 'buzz') {
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(0, -14, 24, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (character.hairStyle === 'curly') {
        [-16, -8, 0, 8, 16].forEach((hx, i) => {
          ctx.beginPath();
          ctx.arc(hx, -24 - (i % 2) * 3, 9.5, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (character.hairStyle === 'bob') {
        ctx.beginPath();
        ctx.arc(0, -14, 26, Math.PI, Math.PI * 2);
        ctx.fillRect(-26, -15, 8, 28);
        ctx.fillRect(18, -15, 8, 28);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, -14, 25, Math.PI * 0.96, Math.PI * 2.04);
        ctx.lineTo(20, -21);
        ctx.quadraticCurveTo(2, -16, -22, -20);
        ctx.closePath();
        ctx.fill();
      }

      // Accessories: Glasses / Cap / Headphones
      if (character.accessory === 'glasses') {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(-16, -10.5, 12.5, 8.5);
        ctx.strokeRect(3.5, -10.5, 12.5, 8.5);
        ctx.beginPath();
        ctx.moveTo(-3.5, -6.5);
        ctx.lineTo(3.5, -6.5);
        ctx.stroke();
      }
      if (character.accessory === 'cap') {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(0, -17, 25, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(-22, -19, 44, 6);
      }
      if (character.accessory === 'headphones') {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, -8, 27, Math.PI * 1.08, Math.PI * 1.92);
        ctx.stroke();
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.roundRect(-30, -12, 8, 17, 4);
        ctx.roundRect(22, -12, 8, 17, 4);
        ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-29, -8, 2, 9);
        ctx.fillRect(27, -8, 2, 9);
      }

      ctx.restore();

      // Subtle LIVE REC dot + Speaking bar
      if (speaking) {
        ctx.fillStyle = '#22c55e';
        for (let i = 0; i < 4; i++) {
          const bh = 3 + Math.abs(Math.sin(t * 14 + i * 1.2)) * 8;
          ctx.fillRect(8 + i * 4, h - 8 - bh, 2.5, bh);
        }
      }
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(w - 38, 6, 32, 13);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(w - 31, 12.5, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 7.5px sans-serif';
      ctx.fillText('CAM', w - 25, 15);

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [character, speaking, mood, width, height]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      aria-label="In-game Facecam"
      className={`rounded-lg border border-sky-400/70 shadow-lg block ${className}`}
    />
  );
}
