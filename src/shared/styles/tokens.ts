/**
 * Цвета интерфейса для JS-потребителей: тема Ant Design (app/theme.ts) и
 * графики Dashboard. Ant Design и G2 принимают только готовые значения, а не
 * CSS-переменные, поэтому палитра продублирована здесь. Значения держать
 * синхронно с одноимёнными переменными в global.css.
 */
export const colors = {
  bgCanvas: "#f3f5f9",
  bgHover: "#e9edf3",
  surface: "#ffffff",
  surfaceSubtle: "#f7f8fb",
  border: "#e5e9f0",
  borderControl: "#8893a4",
  divider: "#eef1f5",
  text: "#18202f",
  textSecondary: "#5b6679",
  textTertiary: "#687285",
  primary: "#3268ed",
  primaryText: "#2f5fd8",
  primarySoft: "#eef3fe",
  success: "#1f7a4d",
  successSoft: "#e8f5ee",
  warning: "#8a5a00",
  warningSoft: "#fff4db",
  danger: "#b42318",
  dangerSoft: "#fdedec",
  neutral: "#5b6679",
  neutralSoft: "#f0f2f6",
  neutralData: "#a9b2c0",
} as const;

export const fontFamily =
  '"Inter Variable", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
