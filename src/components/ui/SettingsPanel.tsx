import { useMemo, useRef, useState } from 'react';
import {
  X,
  Snowflake,
  TreePine,
  RotateCcw,
  Upload,
  Trash2,
  Wind,
  Sparkles,
  Check,
  Heart,
  Link2,
} from 'lucide-react';
import { GreetingSettings, SceneSettings, SnowSettings, SnowTintId, ThemeId } from '../../types';
import { BLESSING_PRESETS, SNOW_PRESETS, SNOW_TINTS, THEME_LIST } from '../../config/themes';
import { SNOWFLAKE_MATERIALS, getSnowflakePreviewUrl } from '../../utils/snowflakeTextures';

interface SettingsPanelProps {
  open: boolean;
  onClose: () => void;
  snowSettings: SnowSettings;
  onUpdateSnow: (patch: Partial<SnowSettings>) => void;
  sceneSettings: SceneSettings;
  onUpdateScene: (patch: Partial<SceneSettings>) => void;
  greetingSettings: GreetingSettings;
  onUpdateGreeting: (patch: Partial<GreetingSettings>) => void;
  onCopyShareLink: () => void;
  onResetAll: () => void;
  customPhotoCount: number;
  presetPhotoCount: number;
  onUploadPhotos: (files: FileList) => void;
  onClearCustomPhotos: () => void;
}

interface SliderRowProps {
  label: string;
  valueDisplay: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (val: number) => void;
}

function SliderRow({ label, valueDisplay, min, max, step, value, onChange }: SliderRowProps) {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-300">{label}</span>
        <span className="font-mono text-amber-200/95">{valueDisplay}</span>
      </div>
      <div className="relative flex items-center">
        <div
          className="pointer-events-none absolute left-0 h-1 rounded-full bg-gradient-to-r from-sky-300 to-amber-300"
          style={{ width: `${pct}%` }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="snow-slider relative z-10 w-full"
        />
      </div>
    </div>
  );
}

interface ToggleRowProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}

function ToggleRow({ label, description, checked, onChange }: ToggleRowProps) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="w-full flex items-center justify-between gap-3 py-2 px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.07] border border-white/8 transition-colors text-left"
    >
      <div>
        <div className="text-xs font-medium text-slate-100">{label}</div>
        {description && <div className="text-[11px] text-slate-400 mt-0.5">{description}</div>}
      </div>
      <div
        className={`relative w-10 h-5 rounded-full transition-colors shrink-0 ${
          checked ? 'bg-amber-400/90' : 'bg-white/15'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </div>
    </button>
  );
}

export function SettingsPanel({
  open,
  onClose,
  snowSettings,
  onUpdateSnow,
  sceneSettings,
  onUpdateScene,
  greetingSettings,
  onUpdateGreeting,
  onCopyShareLink,
  onResetAll,
  customPhotoCount,
  presetPhotoCount,
  onUploadPhotos,
  onClearCustomPhotos,
}: SettingsPanelProps) {
  const [tab, setTab] = useState<'snow' | 'scene'>('snow');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const previews = useMemo(() => {
    const map: Record<string, string> = {};
    SNOWFLAKE_MATERIALS.forEach((m) => {
      map[m.id] = getSnowflakePreviewUrl(m.id);
    });
    return map;
  }, []);

  return (
    <>
      {/* Mobile tap-outside scrim */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 z-20 bg-black/45 backdrop-blur-[2px] transition-opacity duration-300 sm:hidden ${
          open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      <aside
        aria-label="雪花与圣诞树设置面板"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        className={`fixed z-30 flex flex-col bg-[#07111f]/94 border border-white/15 backdrop-blur-2xl shadow-[0_24px_64px_rgba(0,0,0,0.68)] transition-all duration-300
          inset-x-2 bottom-2 max-h-[78dvh] rounded-3xl
          sm:inset-x-auto sm:top-4 sm:right-4 sm:bottom-24 sm:max-h-none sm:w-[360px]
          ${
            open
              ? 'translate-y-0 sm:translate-x-0 opacity-100 pointer-events-auto'
              : 'translate-y-8 sm:translate-y-0 sm:translate-x-8 opacity-0 pointer-events-none'
          }`}
      >
        {/* Mobile sheet drag pill */}
        <div className="flex justify-center pt-2 pb-0.5 sm:hidden">
          <span className="w-10 h-1 rounded-full bg-white/25" />
        </div>
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-white/10">
        <div>
          <h2 className="text-sm font-semibold text-white tracking-wide flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-300" />
            圣诞视觉与粒子实验室
          </h2>
          <p className="text-[11px] text-slate-400 mt-0.5">实时调节雪花素材、物理风场与树体氛围</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭设置面板"
          className="p-1.5 rounded-full bg-white/8 hover:bg-white/16 text-slate-300 hover:text-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-1.5 p-2 mx-4 mt-3 rounded-2xl bg-white/[0.05] border border-white/10">
        <button
          type="button"
          onClick={() => setTab('snow')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold transition-all ${
            tab === 'snow'
              ? 'bg-gradient-to-r from-sky-400/25 to-amber-300/25 text-white border border-sky-300/35 shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Snowflake className="w-3.5 h-3.5" />
          <span>雪花效果</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('scene')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold transition-all ${
            tab === 'scene'
              ? 'bg-gradient-to-r from-emerald-400/25 to-amber-300/25 text-white border border-amber-300/35 shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <TreePine className="w-3.5 h-3.5" />
          <span>圣诞树与场景</span>
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto glass-scroll px-5 py-4 space-y-5">
        {tab === 'snow' ? (
          <>
            {/* Master Snow Toggle */}
            <ToggleRow
              label="启用 3D 仿真飘雪"
              description="三层景深雪花，支持空气扰流与树光折射"
              checked={snowSettings.enabled}
              onChange={(enabled) => onUpdateSnow({ enabled })}
            />

            {/* Quick Weather Presets */}
            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                雪景气候预设
              </div>
              <div className="grid grid-cols-2 gap-2">
                {SNOW_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onUpdateSnow(preset.patch)}
                    className="px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/10 hover:border-sky-300/40 text-xs text-slate-200 font-medium transition-all text-left flex items-center justify-between"
                  >
                    <span>{preset.label}</span>
                    <span className="text-[10px] font-mono text-sky-300/80">
                      {preset.patch.speed?.toFixed(1)}x
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Snowflake Material Selector (5 Procedural Sprite Atlases) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  雪花素材库 ({SNOWFLAKE_MATERIALS.length} 套)
                </span>
                <span className="text-[10px] text-sky-300/80">每套含 4 种随机形态</span>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {SNOWFLAKE_MATERIALS.map((mat) => {
                  const active = snowSettings.material === mat.id;
                  return (
                    <button
                      key={mat.id}
                      type="button"
                      onClick={() => onUpdateSnow({ material: mat.id, enabled: true })}
                      className={`flex items-center gap-3 p-2.5 rounded-2xl border text-left transition-all ${
                        active
                          ? 'bg-sky-400/15 border-sky-300/55 shadow-[0_0_18px_rgba(56,189,248,0.16)]'
                          : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/10'
                      }`}
                    >
                      <div className="w-11 h-11 rounded-xl bg-[#050d1a] border border-white/12 flex items-center justify-center shrink-0 overflow-hidden">
                        <img
                          src={previews[mat.id]}
                          alt={mat.name}
                          className="w-9 h-9 object-contain"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-white">{mat.name}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/10 text-sky-200">
                            {mat.tag}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          {mat.description}
                        </p>
                      </div>
                      {active && (
                        <div className="w-5 h-5 rounded-full bg-sky-400 text-slate-950 flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Real-time Physics Sliders */}
            <div className="space-y-3.5 pt-1">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Wind className="w-3.5 h-3.5 text-sky-300" />
                实时粒子与风场参数
              </div>

              <SliderRow
                label="飘落速度（与底部滑块实时同步）"
                valueDisplay={`${snowSettings.speed.toFixed(2)}x`}
                min={0}
                max={3.5}
                step={0.05}
                value={snowSettings.speed}
                onChange={(speed) => onUpdateSnow({ speed })}
              />

              <SliderRow
                label="雪花密度 / 数量"
                valueDisplay={`${snowSettings.count} 枚`}
                min={300}
                max={4000}
                step={100}
                value={snowSettings.count}
                onChange={(count) => onUpdateSnow({ count })}
              />

              <SliderRow
                label="雪花颗粒尺寸"
                valueDisplay={`${snowSettings.size.toFixed(2)}x`}
                min={0.4}
                max={2.2}
                step={0.05}
                value={snowSettings.size}
                onChange={(size) => onUpdateSnow({ size })}
              />

              <SliderRow
                label="侧向风力与风向"
                valueDisplay={
                  snowSettings.wind === 0
                    ? '静风 0.0'
                    : `${snowSettings.wind > 0 ? '右风 +' : '左风 '}${snowSettings.wind.toFixed(2)}`
                }
                min={-2.0}
                max={2.0}
                step={0.05}
                value={snowSettings.wind}
                onChange={(wind) => onUpdateSnow({ wind })}
              />

              <SliderRow
                label="空气扰流与旋涡"
                valueDisplay={`${Math.round(snowSettings.turbulence * 100)}%`}
                min={0}
                max={2.0}
                step={0.05}
                value={snowSettings.turbulence}
                onChange={(turbulence) => onUpdateSnow({ turbulence })}
              />

              <SliderRow
                label="雪花亮度与透明度"
                valueDisplay={`${Math.round(snowSettings.opacity * 100)}%`}
                min={0.25}
                max={1.0}
                step={0.05}
                value={snowSettings.opacity}
                onChange={(opacity) => onUpdateSnow({ opacity })}
              />
            </div>

            {/* Snow Tint Selector */}
            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                雪花光泽色调
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(SNOW_TINTS) as SnowTintId[]).map((tintId) => {
                  const cfg = SNOW_TINTS[tintId];
                  const active = snowSettings.tint === tintId;
                  return (
                    <button
                      key={tintId}
                      type="button"
                      onClick={() => onUpdateSnow({ tint: tintId })}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs transition-all ${
                        active
                          ? 'bg-white/14 border-amber-300/60 text-white font-semibold'
                          : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/10 text-slate-300'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/30"
                        style={{
                          background: `linear-gradient(135deg, ${cfg.color}, ${cfg.secondary})`,
                        }}
                      />
                      <span>{cfg.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Custom Greeting & Share Link Builder */}
            <div className="space-y-3 p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <Heart className="w-3.5 h-3.5 text-rose-300" />
                  专属祝福与名字定制
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateGreeting({ visible: !greetingSettings.visible })}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-medium border transition-colors ${
                    greetingSettings.visible
                      ? 'bg-amber-400/20 border-amber-300/45 text-amber-200'
                      : 'bg-white/5 border-white/15 text-slate-400'
                  }`}
                >
                  {greetingSettings.visible ? '显示中' : '已隐藏'}
                </button>
              </div>

              <div className="space-y-2">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    专属名字（留空则不显示）
                  </label>
                  <input
                    type="text"
                    value={greetingSettings.name}
                    onChange={(e) => onUpdateGreeting({ name: e.target.value, visible: true })}
                    placeholder="例如：小雪 / Dear Friend"
                    maxLength={24}
                    className="w-full px-3 py-1.5 rounded-xl bg-[#050d1a]/80 border border-white/12 focus:border-amber-300/60 focus:outline-none text-xs text-white placeholder:text-slate-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">主标题（手写艺术体）</label>
                  <input
                    type="text"
                    value={greetingSettings.mainText}
                    onChange={(e) => onUpdateGreeting({ mainText: e.target.value, visible: true })}
                    placeholder="Merry Christmas"
                    maxLength={36}
                    className="w-full px-3 py-1.5 rounded-xl bg-[#050d1a]/80 border border-white/12 focus:border-amber-300/60 focus:outline-none text-xs text-white placeholder:text-slate-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">圣诞祝福语</label>
                  <input
                    type="text"
                    value={greetingSettings.subText}
                    onChange={(e) => onUpdateGreeting({ subText: e.target.value, visible: true })}
                    placeholder="写一句想对 TA 说的话..."
                    maxLength={60}
                    className="w-full px-3 py-1.5 rounded-xl bg-[#050d1a]/80 border border-white/12 focus:border-amber-300/60 focus:outline-none text-xs text-white placeholder:text-slate-500"
                  />
                </div>

                {/* Quick Blessing Chips */}
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {BLESSING_PRESETS.map((line) => (
                    <button
                      key={line}
                      type="button"
                      onClick={() => onUpdateGreeting({ subText: line, visible: true })}
                      className="px-2 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/8 text-[10px] text-slate-300 hover:text-white transition-colors truncate max-w-full"
                    >
                      {line}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={onCopyShareLink}
                className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-gradient-to-r from-amber-300/20 to-rose-300/20 hover:from-amber-300/30 hover:to-rose-300/30 border border-amber-300/40 text-xs font-medium text-amber-100 transition-all"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>复制专属定制分享链接</span>
              </button>
            </div>

            {/* Theme Picker */}
            <div className="space-y-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                圣诞配色主题
              </div>
              <div className="grid grid-cols-1 gap-2">
                {THEME_LIST.map((t) => {
                  const active = sceneSettings.theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onUpdateScene({ theme: t.id as ThemeId })}
                      className={`flex items-center justify-between p-3 rounded-2xl border text-left transition-all ${
                        active
                          ? 'bg-white/12 border-amber-300/60 shadow-md'
                          : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/10'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-semibold text-white">{t.name}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{t.subtitle}</div>
                      </div>
                      <div className="flex items-center -space-x-1">
                        {t.swatch.map((hex, i) => (
                          <span
                            key={i}
                            className="w-4 h-4 rounded-full border border-slate-900"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scene Elements */}
            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                圣诞树装饰元素
              </div>
              <ToggleRow
                label="金属彩球与礼盒"
                description="树身悬浮彩球与树底圣诞礼盒"
                checked={sceneSettings.showOrnaments}
                onChange={(showOrnaments) => onUpdateScene({ showOrnaments })}
              />
              <ToggleRow
                label="星光螺旋丝带"
                description="环绕树体的暖光粒子光带"
                checked={sceneSettings.showGarland}
                onChange={(showGarland) => onUpdateScene({ showGarland })}
              />
              <ToggleRow
                label="拍立得记忆画廊"
                description="双面悬浮节日插画或自定义照片"
                checked={sceneSettings.showPolaroids}
                onChange={(showPolaroids) => onUpdateScene({ showPolaroids })}
              />
              <ToggleRow
                label="冰霜地面辉光"
                description="树底柔和的雪地光环反射"
                checked={sceneSettings.showGroundGlow}
                onChange={(showGroundGlow) => onUpdateScene({ showGroundGlow })}
              />
            </div>

            {/* Custom Polaroid Photos */}
            <div className="space-y-2 p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">自定义拍立得照片</span>
                <span className="text-[11px] text-amber-300">
                  {customPhotoCount > 0
                    ? `临时上传 ${customPhotoCount} 张`
                    : presetPhotoCount > 0
                    ? `已预置 ${presetPhotoCount} 张`
                    : '默认节日插画'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                仅在本地浏览器内存中渲染，不上传至任何服务器，保护隐私。
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    onUploadPhotos(e.target.files);
                    e.target.value = '';
                  }
                }}
              />
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/40 text-xs font-medium text-amber-100 transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>选择照片</span>
                </button>
                {customPhotoCount > 0 && (
                  <button
                    type="button"
                    onClick={onClearCustomPhotos}
                    className="flex items-center justify-center gap-1 py-2 px-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/35 text-xs text-rose-200 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>清除</span>
                  </button>
                )}
              </div>
            </div>

            {/* Rendering & Camera Controls */}
            <div className="space-y-3.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                光影与视角
              </div>
              <SliderRow
                label="电影级辉光强度 (Bloom)"
                valueDisplay={sceneSettings.bloomIntensity.toFixed(2)}
                min={0.3}
                max={2.2}
                step={0.05}
                value={sceneSettings.bloomIntensity}
                onChange={(bloomIntensity) => onUpdateScene({ bloomIntensity })}
              />
              <ToggleRow
                label="树体自动优雅旋转"
                checked={sceneSettings.autoRotate}
                onChange={(autoRotate) => onUpdateScene({ autoRotate })}
              />
              {sceneSettings.autoRotate && (
                <SliderRow
                  label="自动旋转速度"
                  valueDisplay={`${sceneSettings.rotateSpeed.toFixed(2)}x`}
                  min={0.1}
                  max={2.0}
                  step={0.05}
                  value={sceneSettings.rotateSpeed}
                  onChange={(rotateSpeed) => onUpdateScene({ rotateSpeed })}
                />
              )}
            </div>
          </>
        )}
      </div>

      {/* Footer Reset */}
      <div className="px-5 py-3 border-t border-white/10 flex items-center justify-between">
        <span className="text-[11px] text-slate-400">双击夜空也可放烟花</span>
        <button
          type="button"
          onClick={onResetAll}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.07] hover:bg-white/[0.14] text-xs text-slate-200 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>恢复默认</span>
        </button>
      </div>
      </aside>
    </>
  );
}
