import { Snowflake, Sparkles, SlidersHorizontal, Flame, Palette, Pause, Play } from 'lucide-react';
import { SnowSettings, ThemePalette, TreeState } from '../../types';

interface BottomControlBarProps {
  treeState: TreeState;
  onToggleTreeState: () => void;
  snowSettings: SnowSettings;
  onSnowSpeedChange: (speed: number) => void;
  onToggleSnowEnabled: () => void;
  theme: ThemePalette;
  onCycleTheme: () => void;
  onLaunchFirework: () => void;
  settingsOpen: boolean;
  onToggleSettings: () => void;
}

export function BottomControlBar({
  treeState,
  onToggleTreeState,
  snowSettings,
  onSnowSpeedChange,
  onToggleSnowEnabled,
  theme,
  onCycleTheme,
  onLaunchFirework,
  settingsOpen,
  onToggleSettings,
}: BottomControlBarProps) {
  const speedPercent = Math.round((snowSettings.speed / 3.5) * 100);

  return (
    <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-20 w-[calc(100%-1.5rem)] max-w-4xl pointer-events-none flex justify-center">
      <div className="pointer-events-auto flex flex-wrap sm:flex-nowrap items-center justify-center gap-2 sm:gap-2.5 px-3 sm:px-4 py-2.5 rounded-2xl sm:rounded-full bg-[#07111f]/75 border border-white/15 backdrop-blur-xl shadow-[0_12px_42px_rgba(0,0,0,0.55)]">
        {/* Real-time Snow Speed Control */}
        <div className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-full bg-white/[0.06] border border-white/10">
          <button
            type="button"
            onClick={onToggleSnowEnabled}
            title={snowSettings.enabled ? '暂停/关闭飘雪 (S)' : '开启飘雪 (S)'}
            className={`flex items-center gap-1.5 text-xs font-medium transition-colors ${
              snowSettings.enabled ? 'text-sky-200 hover:text-white' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <Snowflake
              className={`w-4 h-4 ${snowSettings.enabled && snowSettings.speed > 0 ? 'animate-spin' : ''}`}
              style={{ animationDuration: `${Math.max(2.2, 8 - snowSettings.speed * 1.8)}s` }}
            />
            <span className="hidden md:inline whitespace-nowrap">雪花速度</span>
          </button>

          <div className="relative flex items-center w-24 sm:w-32 md:w-36">
            <div
              className="pointer-events-none absolute left-0 h-1 rounded-full bg-gradient-to-r from-sky-300 via-amber-200 to-amber-400"
              style={{ width: `${snowSettings.enabled ? speedPercent : 0}%` }}
            />
            <input
              type="range"
              aria-label="实时调整雪花飘落速度"
              min={0}
              max={3.5}
              step={0.05}
              value={snowSettings.speed}
              onChange={(e) => onSnowSpeedChange(parseFloat(e.target.value))}
              className="snow-slider relative z-10 w-full"
            />
          </div>

          <button
            type="button"
            onClick={() => onSnowSpeedChange(snowSettings.speed > 0 ? 0 : 1.0)}
            title={snowSettings.speed > 0 ? '定格雪花' : '恢复飘落'}
            className="flex items-center gap-1 min-w-[48px] justify-center px-1.5 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-mono text-amber-200 transition-colors"
          >
            {snowSettings.speed === 0 ? (
              <Play className="w-2.5 h-2.5 fill-current" />
            ) : (
              <Pause className="w-2.5 h-2.5" />
            )}
            <span>{snowSettings.speed.toFixed(1)}x</span>
          </button>
        </div>

        {/* Divider */}
        <div className="hidden sm:block w-px h-6 bg-white/12" />

        {/* Assemble / Disperse Primary CTA */}
        <button
          type="button"
          onClick={onToggleTreeState}
          title="空格键切换聚合与散开"
          className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-semibold tracking-wide whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer ${
            treeState === 'FORMED'
              ? 'bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-400 text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.4)] hover:brightness-110'
              : 'bg-white/12 text-amber-200 border border-amber-300/40 hover:bg-white/20'
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{treeState === 'FORMED' ? '散作星尘' : '聚合圣诞树'}</span>
        </button>

        {/* Fireworks Button */}
        <button
          type="button"
          onClick={onLaunchFirework}
          title="绽放烟花 (F 或双击夜空)"
          className="flex items-center gap-1.5 px-3 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 bg-white/[0.08] hover:bg-white/[0.16] text-rose-100 border border-white/10 transition-all active:scale-95"
        >
          <Flame className="w-4 h-4 text-rose-300 shrink-0" />
          <span className="hidden sm:inline">烟花</span>
        </button>

        {/* Quick Theme Cycle */}
        <button
          type="button"
          onClick={onCycleTheme}
          title="切换圣诞配色主题 (T)"
          className="flex items-center gap-1.5 px-3 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 bg-white/[0.08] hover:bg-white/[0.16] text-slate-100 border border-white/10 transition-all"
        >
          <span
            className="w-2.5 h-2.5 rounded-full ring-2 ring-white/30 shrink-0"
            style={{ backgroundColor: theme.accentHex }}
          />
          <Palette className="w-3.5 h-3.5 text-slate-300 hidden md:block shrink-0" />
          <span className="hidden sm:inline">{theme.name}</span>
        </button>

        {/* Settings Panel Toggle */}
        <button
          type="button"
          onClick={onToggleSettings}
          title="打开雪花与场景设置面板"
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 border transition-all ${
            settingsOpen
              ? 'bg-sky-400/20 border-sky-300/50 text-sky-100 shadow-[0_0_16px_rgba(56,189,248,0.28)]'
              : 'bg-white/[0.08] hover:bg-white/[0.16] border-white/10 text-slate-100'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4 shrink-0" />
          <span>设置</span>
        </button>
      </div>
    </div>
  );
}
