import type { Config } from 'tailwindcss';

export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
    '../../packages/shared-ui/*.{js,ts,jsx,tsx}'
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        "on-secondary": "#690000",
        "metallic-gold": "#D4AF37",
        "tertiary-fixed-dim": "#c6c6cb",
        "primary-fixed-dim": "#c7c6c9",
        "on-tertiary": "#2e3034",
        "trend-up": "#E2E8F0",
        "on-primary": "#303033",
        "background": "#101415",
        "outline-variant": "#45474a",
        "on-error-container": "#ffdad6",
        "trend-down": "#EF4444",
        "inverse-primary": "#5e5e61",
        "secondary-fixed-dim": "#ffb4a8",
        "surface-container-lowest": "#0b0f10",
        "tertiary": "#c6c6cb",
        "on-primary-container": "#7a7a7c",
        "secondary-fixed": "#ffdad4",
        "surface-container-high": "#272a2c",
        "surface-dim": "#101415",
        "sidebar-red-end": "#3A0000",
        "on-surface": "#e0e3e5",
        "on-primary-fixed-variant": "#464749",
        "on-surface-variant": "#c6c6ca",
        "metallic-gray-mid": "#484B52",
        "surface": "#101415",
        "on-primary-fixed": "#1b1c1e",
        "error": "#ffb4ab",
        "on-tertiary-container": "#797a7f",
        "on-secondary-container": "#ff9a8a",
        "inverse-on-surface": "#2d3133",
        "on-background": "#e0e3e5",
        "on-secondary-fixed-variant": "#8f0f07",
        "primary-container": "#0b0c0e",
        "primary": "#c7c6c9",
        "on-tertiary-fixed-variant": "#45474b",
        "surface-container": "#1d2022",
        "inverse-surface": "#e0e3e5",
        "surface-tint": "#c7c6c9",
        "surface-container-highest": "#323537",
        "deep-gold": "#AA7C11",
        "outline": "#909094",
        "tertiary-fixed": "#e2e2e7",
        "secondary": "#ffb4a8",
        "primary-fixed": "#e3e2e5",
        "on-secondary-fixed": "#410000",
        "secondary-container": "#8f0f07",
        "on-tertiary-fixed": "#1a1c1f",
        "tertiary-container": "#0a0c10",
        "surface-container-low": "#191c1e",
        "metallic-gray-end": "#1E2023",
        "surface-variant": "#323537",
        "on-error": "#690005",
        "error-container": "#93000a",
        "surface-bright": "#363a3b",
        "bg-canvas": "#0B0C0E",
        "bg-frame": "#121316",
        "btn-red-cta": "#800000",
        "btn-red-cta-hover": "#A00000"
      },
      borderRadius: {
        "DEFAULT": "0.25rem",
        "lg": "0.5rem",
        "xl": "0.75rem",
        "full": "9999px"
      },
      spacing: {
        "gutter": "clamp(12px, 2vw, 16px)",
        "block-padding": "clamp(12px, 1.5vw, 16px)",
        "sidebar-width": "260px",
        "header-height": "64px",
        "stack-gap": "8px",
        "canvas-padding": "clamp(16px, 3vw, 24px)"
      },
      fontFamily: {
        "brand-display": ["Cinzel", "serif", "system-ui"],
        "block-header": ["Inter", "sans-serif", "system-ui"],
        "input-text": ["Inter", "sans-serif", "system-ui"],
        "metric-primary": ["JetBrains Mono", "monospace", "system-ui"],
        "metric-badge": ["Inter", "sans-serif", "system-ui"],
        "brand-tagline": ["Playfair Display", "serif", "system-ui"],
        "headline-dashboard": ["Inter", "sans-serif", "system-ui"],
        "label-ui": ["Inter", "sans-serif", "system-ui"]
      },
      fontSize: {
        "brand-display": ["clamp(20px, 3vw, 24px)", { lineHeight: "1.2", letterSpacing: "0.02em", fontWeight: "700" }],
        "block-header": ["clamp(13px, 1.5vw, 14px)", { lineHeight: "1.3", fontWeight: "600" }],
        "input-text": ["12px", { lineHeight: "14px", fontWeight: "400" }],
        "metric-primary": ["clamp(16px, 2vw, 20px)", { lineHeight: "1.2", fontWeight: "700" }],
        "metric-badge": ["12px", { lineHeight: "12px", fontWeight: "600" }],
        "brand-tagline": ["clamp(9px, 1vw, 11px)", { lineHeight: "1.4", letterSpacing: "0.1em", fontWeight: "500" }],
        "headline-dashboard": ["clamp(16px, 2.5vw, 20px)", { lineHeight: "1.3", fontWeight: "600" }],
        "label-ui": ["11px", { lineHeight: "14px", fontWeight: "400" }]
      },
      backgroundImage: {
        'block-gradient': 'linear-gradient(135deg, #2B2D31 0%, #484B52 50%, #1E2023 100%)',
        'sidebar-gradient': 'linear-gradient(180deg, #800000 0%, #3A0000 100%)',
        'gold-gradient': 'linear-gradient(135deg, #BF953F 0%, #FCF6BA 25%, #B38728 50%, #FBF5B7 75%, #AA771C 100%)'
      },
      boxShadow: {
        'block': 'inset 0px 1px 1px rgba(255, 255, 255, 0.15), 0px 8px 16px rgba(0, 0, 0, 0.6)'
      }
    }
  },
  plugins: [],
} satisfies Config;
