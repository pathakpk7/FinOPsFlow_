import { createContext, useContext, type ReactNode } from 'react';
import MagicBento, { type MagicBentoItem } from '../ui/MagicBento';

const ThemeContext = createContext<'dark' | 'light'>('dark');

export function ThemeModeProvider({
  theme,
  children,
}: {
  theme: 'dark' | 'light';
  children: ReactNode;
}) {
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useDashboardTheme(): 'dark' | 'light' {
  return useContext(ThemeContext);
}

interface BentoSectionGridProps {
  items: MagicBentoItem[];
  columns?: number;
  rowHeight?: number;
  autoHeight?: boolean;
  gap?: number;
  radius?: number;
  glowColor?: string;
  enableTilt?: boolean;
  enableStars?: boolean;
  intro?: boolean;
  textAutoHide?: boolean;
  onItemClick?: (item: MagicBentoItem, index: number) => void;
  className?: string;
}

/**
 * Shared MagicBento wrapper pre-configured to FinOpsFlow's theme, glow, and responsiveness.
 */
export function BentoGrid({
  items,
  columns = 4,
  rowHeight = 140,
  autoHeight = true,
  gap = 16,
  radius = 14,
  glowColor = '#38bdf8',
  enableTilt = false,
  enableStars = false,
  intro = true,
  textAutoHide = false,
  onItemClick,
  className = '',
}: BentoSectionGridProps) {
  const theme = useDashboardTheme();

  return (
    <MagicBento
      items={items}
      columns={columns}
      rowHeight={rowHeight}
      autoHeight={autoHeight}
      gap={gap}
      radius={radius}
      theme={theme}
      glowColor={glowColor}
      enableBorderGlow
      enableSpotlight
      spotlightRadius={300}
      clickEffect
      enableTilt={enableTilt}
      enableStars={enableStars}
      intro={intro}
      textAutoHide={textAutoHide}
      onItemClick={onItemClick}
      className={className}
    />
  );
}
