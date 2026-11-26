import { GreetingSettings, ThemePalette } from '../../types';

interface GreetingOverlayProps {
  greeting: GreetingSettings;
  theme: ThemePalette;
}

export function GreetingOverlay({ greeting, theme }: GreetingOverlayProps) {
  if (!greeting.visible) return null;

  const trimmedName = greeting.name.trim();
  const trimmedMain = greeting.mainText.trim();
  const trimmedSub = greeting.subText.trim();

  if (!trimmedMain && !trimmedName && !trimmedSub) return null;

  return (
    <div
      className="greeting-overlay fixed z-10 pointer-events-none select-none
        inset-x-4 text-center bottom-[calc(8.75rem+env(safe-area-inset-bottom))]
        md:inset-x-auto md:bottom-auto md:left-[5.5vw] md:top-[48%] md:-translate-y-1/2 md:text-left md:max-w-[44vw]"
    >
      {trimmedMain && (
        <h1
          className="font-script leading-[1.14] md:whitespace-nowrap tracking-wide"
          style={{
            fontSize: 'clamp(34px, 5.2vw, 72px)',
            color: theme.greetingText,
            textShadow: `0 0 18px ${theme.greetingGlowPrimary}, 0 0 44px ${theme.greetingGlowSecondary}, 0 2px 26px rgba(0, 0, 0, 0.65)`,
          }}
        >
          {trimmedMain}
        </h1>
      )}

      {trimmedName && (
        <div
          className="mt-2.5 md:mt-3.5 font-semibold text-white tracking-[0.26em] md:tracking-[0.34em]"
          style={{
            fontSize: 'clamp(18px, 2.5vw, 32px)',
            textShadow: `0 0 14px ${theme.greetingGlowPrimary}, 0 0 32px ${theme.greetingGlowSecondary}, 0 2px 16px rgba(0, 0, 0, 0.7)`,
          }}
        >
          {trimmedName}
        </div>
      )}

      {trimmedSub && (
        <p
          className="mt-2 md:mt-3 tracking-[0.16em] md:tracking-[0.2em] leading-relaxed"
          style={{
            fontSize: 'clamp(12px, 1.35vw, 16px)',
            color: 'rgba(255, 248, 244, 0.84)',
            textShadow: `0 0 12px ${theme.greetingGlowSecondary}, 0 1px 12px rgba(0, 0, 0, 0.8)`,
          }}
        >
          {trimmedSub}
        </p>
      )}
    </div>
  );
}
