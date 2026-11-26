import * as THREE from 'three';

interface PolaroidArtwork {
  title: string;
  subtitle: string;
  bgTop: string;
  bgBottom: string;
  accent: string;
  motif: 'cabin' | 'star' | 'wreath' | 'bells' | 'aurora' | 'snowman' | 'gift' | 'moon';
}

const DEFAULT_ARTWORKS: PolaroidArtwork[] = [
  {
    title: 'MERRY EVE',
    subtitle: 'Dec 24 · Snowy Night',
    bgTop: '#081b33',
    bgBottom: '#1c4268',
    accent: '#ffd966',
    motif: 'cabin',
  },
  {
    title: 'STARLIGHT',
    subtitle: 'Golden Wish',
    bgTop: '#160d2b',
    bgBottom: '#3c1e5c',
    accent: '#ffe29a',
    motif: 'star',
  },
  {
    title: 'WINTER WREATH',
    subtitle: 'Pine & Berries',
    bgTop: '#0a231c',
    bgBottom: '#164a37',
    accent: '#ff595e',
    motif: 'wreath',
  },
  {
    title: 'JINGLE BELLS',
    subtitle: 'Warm Chimes',
    bgTop: '#2b0d14',
    bgBottom: '#5e1a26',
    accent: '#ffca3a',
    motif: 'bells',
  },
  {
    title: 'NORTHERN LIGHTS',
    subtitle: 'Arctic Glow',
    bgTop: '#051624',
    bgBottom: '#134e6f',
    accent: '#72efdd',
    motif: 'aurora',
  },
  {
    title: 'FIRST SNOW',
    subtitle: 'Frosty Friend',
    bgTop: '#0d263d',
    bgBottom: '#2d5c84',
    accent: '#ffffff',
    motif: 'snowman',
  },
  {
    title: 'WARM GIFT',
    subtitle: 'Holiday Joy',
    bgTop: '#291212',
    bgBottom: '#59231f',
    accent: '#ffd166',
    motif: 'gift',
  },
  {
    title: 'SILENT NIGHT',
    subtitle: 'Peace & Hope',
    bgTop: '#070e21',
    bgBottom: '#192a56',
    accent: '#f8e9a1',
    motif: 'moon',
  },
];

let defaultTexturesCache: THREE.CanvasTexture[] | null = null;

function drawMotif(
  ctx: CanvasRenderingContext2D,
  motif: PolaroidArtwork['motif'],
  accent: string
) {
  ctx.save();
  // Soft snow dots across photo
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  for (let i = 0; i < 28; i++) {
    const x = ((i * 73) % 230) + 12;
    const y = ((i * 47) % 190) + 12;
    const r = (i % 3) + 1.2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  switch (motif) {
    case 'cabin': {
      // Snowy hills
      ctx.fillStyle = '#d9ecf7';
      ctx.beginPath();
      ctx.ellipse(128, 225, 160, 52, 0, 0, Math.PI * 2);
      ctx.fill();
      // Cozy wooden cabin
      ctx.fillStyle = '#5c341f';
      ctx.fillRect(88, 134, 80, 56);
      // Snowy roof
      ctx.fillStyle = '#f5f9fc';
      ctx.beginPath();
      ctx.moveTo(74, 138);
      ctx.lineTo(128, 92);
      ctx.lineTo(182, 138);
      ctx.closePath();
      ctx.fill();
      // Warm glowing window
      ctx.fillStyle = accent;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 18;
      ctx.fillRect(114, 150, 28, 24);
      ctx.shadowBlur = 0;
      break;
    }
    case 'star': {
      const grad = ctx.createRadialGradient(128, 124, 4, 128, 124, 78);
      grad.addColorStop(0, accent);
      grad.addColorStop(1, 'rgba(255,226,154,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(128, 124, 78, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff9e6';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 52 : 20;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const x = 128 + Math.cos(a) * r;
        const y = 124 + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'wreath': {
      ctx.strokeStyle = '#2d936c';
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.arc(128, 126, 54, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#52b788';
      ctx.lineWidth = 8;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.arc(128, 126, 54, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      // Holly berries & bow
      ctx.fillStyle = accent;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.arc(128 + Math.cos(a) * 54, 126 + Math.sin(a) * 54, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(128, 178, 12, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'bells': {
      ctx.fillStyle = accent;
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(128 + dir * 24, 130);
        ctx.rotate(dir * 0.28);
        ctx.beginPath();
        ctx.arc(0, -18, 22, Math.PI, 0);
        ctx.lineTo(28, 24);
        ctx.lineTo(-28, 24);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#e63946';
      ctx.beginPath();
      ctx.arc(128, 92, 13, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'aurora': {
      const ribbon = ctx.createLinearGradient(20, 60, 236, 160);
      ribbon.addColorStop(0, 'rgba(114, 239, 221, 0.1)');
      ribbon.addColorStop(0.5, 'rgba(114, 239, 221, 0.8)');
      ribbon.addColorStop(1, 'rgba(199, 125, 255, 0.55)');
      ctx.strokeStyle = ribbon;
      ctx.lineWidth = 34;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(24, 132);
      ctx.bezierCurveTo(85, 65, 165, 165, 232, 88);
      ctx.stroke();
      // Silhouette pines
      ctx.fillStyle = '#04101c';
      for (const px of [58, 118, 174, 212]) {
        ctx.beginPath();
        ctx.moveTo(px, 148);
        ctx.lineTo(px - 22, 218);
        ctx.lineTo(px + 22, 218);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'snowman': {
      ctx.fillStyle = '#eef8ff';
      ctx.beginPath();
      ctx.arc(128, 168, 36, 0, Math.PI * 2);
      ctx.arc(128, 118, 24, 0, Math.PI * 2);
      ctx.fill();
      // Red scarf
      ctx.fillStyle = '#e63946';
      ctx.fillRect(106, 136, 44, 10);
      ctx.fillRect(136, 138, 10, 26);
      // Eyes & carrot nose
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(120, 114, 3, 0, Math.PI * 2);
      ctx.arc(136, 114, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fb8500';
      ctx.beginPath();
      ctx.moveTo(128, 119);
      ctx.lineTo(145, 123);
      ctx.lineTo(128, 126);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'gift': {
      ctx.fillStyle = '#c1121f';
      ctx.fillRect(82, 108, 92, 82);
      ctx.fillStyle = accent;
      ctx.fillRect(120, 108, 16, 82);
      ctx.fillRect(82, 140, 92, 16);
      ctx.beginPath();
      ctx.ellipse(112, 100, 18, 11, -0.35, 0, Math.PI * 2);
      ctx.ellipse(144, 100, 18, 11, 0.35, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'moon': {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(128, 112, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#122146';
      ctx.beginPath();
      ctx.arc(146, 102, 36, 0, Math.PI * 2);
      ctx.fill();
      // Tiny pine tree beneath moon
      ctx.fillStyle = '#1d6f54';
      ctx.beginPath();
      ctx.moveTo(128, 146);
      ctx.lineTo(94, 212);
      ctx.lineTo(162, 212);
      ctx.closePath();
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

export function getDefaultPolaroidTextures(): THREE.CanvasTexture[] {
  if (defaultTexturesCache) return defaultTexturesCache;

  defaultTexturesCache = DEFAULT_ARTWORKS.map((art) => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, art.bgTop);
    grad.addColorStop(1, art.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    drawMotif(ctx, art.motif, art.accent);

    // Subtle vintage vignette
    const vig = ctx.createRadialGradient(128, 128, 70, 128, 128, 165);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.34)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, 256, 256);

    // Bottom caption strip inside the art
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(art.title, 128, 224);
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.font = '11px sans-serif';
    ctx.fillText(art.subtitle, 128, 242);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  });

  return defaultTexturesCache;
}

export function createTextureFromImageUrl(url: string): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      // Center-crop to 512x512 square so portrait/landscape photos never stretch on Polaroid frames
      const size = 512;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }

      const sw = img.naturalWidth || img.width;
      const sh = img.naturalHeight || img.height;
      const side = Math.min(sw, sh);
      const sx = (sw - side) / 2;
      const sy = (sh - side) / 2;

      ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.needsUpdate = true;
      resolve(tex);
    };
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

// Automatically bundle any photos placed in src/assets/photos/
const presetPhotoModules = import.meta.glob<string>(
  '../assets/photos/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP,AVIF}',
  { eager: true, import: 'default' }
);

export function getPresetPhotoUrls(): string[] {
  return Object.keys(presetPhotoModules)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .map((key) => presetPhotoModules[key]);
}

export async function loadPresetPolaroidTextures(): Promise<THREE.Texture[]> {
  const urls = getPresetPhotoUrls();
  if (urls.length === 0) return [];
  const results = await Promise.allSettled(urls.map((u) => createTextureFromImageUrl(u)));
  return results
    .filter((r): r is PromiseFulfilledResult<THREE.Texture> => r.status === 'fulfilled')
    .map((r) => r.value);
}
