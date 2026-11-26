import * as THREE from 'three';
import { SnowflakeMaterialId } from '../types';

export interface SnowflakeMaterialMeta {
  id: SnowflakeMaterialId;
  name: string;
  tag: string;
  description: string;
  baseScale: number;
  spinFactor: number;
}

export const SNOWFLAKE_MATERIALS: SnowflakeMaterialMeta[] = [
  {
    id: 'crystal',
    name: '六角冰晶',
    tag: '仿真晶体',
    description: '细腻六瓣树枝状冰晶，4种自然结晶形态',
    baseScale: 1.08,
    spinFactor: 1.0,
  },
  {
    id: 'powder',
    name: '绒毛雪团',
    tag: '自然粉雪',
    description: '轻盈蓬松的冬日绒雪团，柔和边缘层次',
    baseScale: 0.96,
    spinFactor: 0.5,
  },
  {
    id: 'starlight',
    name: '星芒冰花',
    tag: '锐利晶芒',
    description: '璀璨几何星芒冰花，呈现清冽冬夜质感',
    baseScale: 1.05,
    spinFactor: 1.15,
  },
  {
    id: 'festive',
    name: '冬日礼雪',
    tag: '节日混搭',
    description: '冰晶雪花、星耀、菱钻与霜环浪漫组合',
    baseScale: 1.1,
    spinFactor: 0.9,
  },
  {
    id: 'bokeh',
    name: '轻柔光斑',
    tag: '电影景深',
    description: '镜头虚化六角/柔光雪景光斑，氛围梦幻',
    baseScale: 1.28,
    spinFactor: 0.35,
  },
];

const textureCache = new Map<SnowflakeMaterialId, THREE.CanvasTexture>();
const previewCache = new Map<SnowflakeMaterialId, string>();

// Draw a 6-fold stellar dendrite snowflake with custom branching recipe
function drawCrystalFlake(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  variant: number
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Subtle frosted halo behind crystal
  const halo = ctx.createRadialGradient(0, 0, radius * 0.05, 0, 0, radius * 0.95);
  halo.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
  halo.addColorStop(0.35, 'rgba(235, 248, 255, 0.14)');
  halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.95, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const arms = 6;
  const branchSets =
    variant === 0
      ? [
          { pos: 0.32, len: 0.28, w: 3.0 },
          { pos: 0.56, len: 0.34, w: 2.6 },
          { pos: 0.78, len: 0.2, w: 2.0 },
        ]
      : variant === 1
      ? [
          { pos: 0.26, len: 0.22, w: 3.2 },
          { pos: 0.48, len: 0.38, w: 2.8 },
          { pos: 0.68, len: 0.26, w: 2.2 },
          { pos: 0.84, len: 0.14, w: 1.8 },
        ]
      : variant === 2
      ? [
          { pos: 0.38, len: 0.35, w: 2.8 },
          { pos: 0.64, len: 0.28, w: 2.4 },
          { pos: 0.82, len: 0.16, w: 1.8 },
        ]
      : [
          { pos: 0.3, len: 0.26, w: 3.2 },
          { pos: 0.52, len: 0.32, w: 2.5 },
          { pos: 0.74, len: 0.24, w: 2.0 },
        ];

  for (let i = 0; i < arms; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / arms);

    // Main crystalline spine
    ctx.lineWidth = variant === 2 ? 3.2 : 3.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -radius * 0.88);
    ctx.stroke();

    // Side dendritic needles
    for (const b of branchSets) {
      const by = -radius * b.pos;
      const bl = radius * b.len;
      ctx.lineWidth = b.w;
      for (const dir of [-1, 1]) {
        const angle = dir * (Math.PI / 3);
        const ex = Math.sin(angle) * bl;
        const ey = by - Math.cos(angle) * bl;
        ctx.beginPath();
        ctx.moveTo(0, by);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        // Fine secondary sub-needles on variants 0 and 1
        if ((variant === 0 || variant === 1) && b.pos > 0.4 && b.pos < 0.75) {
          ctx.lineWidth = 1.6;
          const mx = ex * 0.55;
          const my = by + (ey - by) * 0.55;
          ctx.beginPath();
          ctx.moveTo(mx, my);
          ctx.lineTo(mx + dir * bl * 0.26, my - bl * 0.14);
          ctx.stroke();
        }
      }
    }

    // Diamond plate / crystal tip accent
    if (variant === 2 || variant === 3) {
      const tipY = -radius * 0.88;
      ctx.beginPath();
      ctx.moveTo(0, tipY - 8);
      ctx.lineTo(6, tipY);
      ctx.lineTo(0, tipY + 8);
      ctx.lineTo(-6, tipY);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, -radius * 0.89, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // Hexagonal ice plate center
  const hexR = radius * (variant === 3 ? 0.28 : 0.19);
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 2;
    const x = Math.cos(a) * hexR;
    const y = Math.sin(a) * hexR;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.fill();
  ctx.stroke();

  // Bright core highlight
  const core = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.16);
  core.addColorStop(0, 'rgba(255,255,255,1)');
  core.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.16, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// Draw soft organic winter powder / fluffy snow cluster
function drawPowderFlake(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  variant: number
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Soft enveloping cloud glow
  const baseGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.92);
  baseGrad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  baseGrad.addColorStop(0.32, 'rgba(250, 253, 255, 0.72)');
  baseGrad.addColorStop(0.65, 'rgba(232, 245, 255, 0.26)');
  baseGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.92, 0, Math.PI * 2);
  ctx.fill();

  // Organic fluffy sub-puffs for realistic clumped snow
  const puffCount = 6 + variant;
  for (let i = 0; i < puffCount; i++) {
    const angle = (i / puffCount) * Math.PI * 2 + variant * 0.7;
    const dist = radius * (0.18 + ((i * 37 + variant * 19) % 10) * 0.022);
    const pr = radius * (0.28 + ((i * 13 + variant * 7) % 10) * 0.018);
    const px = Math.cos(angle) * dist;
    const py = Math.sin(angle) * dist;

    const pGrad = ctx.createRadialGradient(px, py, 0, px, py, pr);
    pGrad.addColorStop(0, 'rgba(255, 255, 255, 0.62)');
    pGrad.addColorStop(0.55, 'rgba(245, 252, 255, 0.25)');
    pGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny icy sparkle specks inside the puff
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  for (let i = 0; i < 4; i++) {
    const a = variant * 1.4 + i * 1.6;
    const d = radius * (0.08 + i * 0.06);
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// Draw crisp geometric frost starburst
function drawStarlightFlake(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  variant: number
) {
  ctx.save();
  ctx.translate(cx, cy);

  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.9);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
  glow.addColorStop(0.28, 'rgba(220, 245, 255, 0.32)');
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.9, 0, Math.PI * 2);
  ctx.fill();

  const spikes = variant % 2 === 0 ? 8 : 6;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';

  for (let i = 0; i < spikes; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / spikes);
    const isMajor = variant % 2 === 0 ? i % 2 === 0 : true;
    const len = radius * (isMajor ? 0.9 : 0.62);
    const width = isMajor ? 8.5 : 5.5;

    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.lineTo(width, -radius * 0.12);
    ctx.lineTo(0, 0);
    ctx.lineTo(-width, -radius * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Delicate frost ring on variants 1 & 3
  if (variant === 1 || variant === 3) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.42, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

// Draw festive winter mix (crystal, 4-point Bethlehem star, frosted diamond, constellation ring)
function drawFestiveFlake(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  variant: number
) {
  if (variant === 0) {
    drawCrystalFlake(ctx, cx, cy, radius, 0);
    return;
  }

  ctx.save();
  ctx.translate(cx, cy);

  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.9);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
  glow.addColorStop(0.35, 'rgba(255, 245, 220, 0.28)');
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.9, 0, Math.PI * 2);
  ctx.fill();

  if (variant === 1) {
    // 4-point Bethlehem sparkle star
    ctx.fillStyle = 'rgba(255, 255, 255, 0.98)';
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 2);
      ctx.beginPath();
      ctx.moveTo(0, -radius * 0.92);
      ctx.quadraticCurveTo(radius * 0.12, -radius * 0.12, radius * 0.92, 0);
      ctx.quadraticCurveTo(radius * 0.12, radius * 0.12, 0, radius * 0.92);
      ctx.quadraticCurveTo(-radius * 0.12, radius * 0.12, -radius * 0.92, 0);
      ctx.quadraticCurveTo(-radius * 0.12, -radius * 0.12, 0, -radius * 0.92);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (variant === 2) {
    // Frosted diamond crystal with inner facet
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.fillStyle = 'rgba(255,255,255,0.38)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -radius * 0.78);
    ctx.lineTo(radius * 0.56, 0);
    ctx.lineTo(0, radius * 0.78);
    ctx.lineTo(-radius * 0.56, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -radius * 0.78);
    ctx.lineTo(0, radius * 0.78);
    ctx.moveTo(-radius * 0.56, 0);
    ctx.lineTo(radius * 0.56, 0);
    ctx.stroke();
  } else {
    // Snow ring + mini 6-dot wreath
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.52, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * radius * 0.72, Math.sin(a) * radius * 0.72, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// Draw cinematic photographic lens bokeh discs
function drawBokehFlake(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  variant: number
) {
  ctx.save();
  ctx.translate(cx, cy);

  if (variant === 0 || variant === 2) {
    // Hexagonal camera aperture bokeh
    const hexR = radius * (variant === 0 ? 0.78 : 0.68);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 6;
      const x = Math.cos(a) * hexR;
      const y = Math.sin(a) * hexR;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();

    const grad = ctx.createRadialGradient(0, 0, hexR * 0.15, 0, 0, hexR);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
    grad.addColorStop(0.75, 'rgba(240, 248, 255, 0.62)');
    grad.addColorStop(0.95, 'rgba(255, 255, 255, 0.85)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fill();
  } else {
    // Soft luminous circular bokeh orb with delicate bright rim
    const r = radius * (variant === 1 ? 0.82 : 0.72);
    const grad = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
    grad.addColorStop(0.68, 'rgba(245, 250, 255, 0.45)');
    grad.addColorStop(0.86, 'rgba(255, 255, 255, 0.78)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawVariant(
  material: SnowflakeMaterialId,
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  variant: number
) {
  switch (material) {
    case 'crystal':
      drawCrystalFlake(ctx, cx, cy, radius, variant);
      break;
    case 'powder':
      drawPowderFlake(ctx, cx, cy, radius, variant);
      break;
    case 'starlight':
      drawStarlightFlake(ctx, cx, cy, radius, variant);
      break;
    case 'festive':
      drawFestiveFlake(ctx, cx, cy, radius, variant);
      break;
    case 'bokeh':
      drawBokehFlake(ctx, cx, cy, radius, variant);
      break;
  }
}

export function getSnowflakeAtlasTexture(material: SnowflakeMaterialId): THREE.CanvasTexture {
  const existing = textureCache.get(material);
  if (existing) return existing;

  const size = 512;
  const cell = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  for (let v = 0; v < 4; v++) {
    const col = v % 2;
    const row = Math.floor(v / 2);
    const cx = col * cell + cell / 2;
    const cy = row * cell + cell / 2;
    drawVariant(material, ctx, cx, cy, cell * 0.44, v);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  textureCache.set(material, texture);
  return texture;
}

export function getSnowflakePreviewUrl(material: SnowflakeMaterialId): string {
  const cached = previewCache.get(material);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 96, 96);
  drawVariant(material, ctx, 48, 48, 42, 0);
  const url = canvas.toDataURL('image/png');
  previewCache.set(material, url);
  return url;
}
