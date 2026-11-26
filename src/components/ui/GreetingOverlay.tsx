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
        inset-x-4 text-center top-[calc(3.35rem+env(safe-area-inset-top))]
        md:inset-x-auto md:top-[46%] md:-translate-y-1/2 md:left-[4.5vw] md:text-left md:max-w-[38vw]"
    >
      {trimmedMain && (
        <h1
          className="font-script leading-[1.12] tracking-wide md:whitespace-nowrap"
          style={{
            fontSize: 'clamp(32px, 4.3vw, 64px)',
            color: theme.greetingText,
            textShadow: `0 0 18px ${theme.greetingGlowPrimary}, 0 0 42px ${theme.greetingGlowSecondary}, 0 2px 24px rgba(0, 0, 0, 0.65)`,
          }}
        >
          {trimmedMain}
        </h1>
      )}

      {trimmedName && (
        <div
          className="mt-1.5 md:mt-3.5 font-semibold text-white tracking-[0.24em] md:tracking-[0.32em]"
          style={{
            fontSize: 'clamp(17px, 2.2vw, 30px)',
            textShadow: `0 0 14px ${theme.greetingGlowPrimary}, 0 0 32px ${theme.greetingGlowSecondary}, 0 2px 16px rgba(0, 0, 0, 0.7)`,
          }}
        >
          {trimmedName}
        </div>
      )}

      {trimmedSub && (
        <p
          className="mt-1.5 md:mt-3 tracking-[0.14em] md:tracking-[0.18em] leading-relaxed"
          style={{
            fontSize: 'clamp(12px, 1.2vw, 15px)',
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
