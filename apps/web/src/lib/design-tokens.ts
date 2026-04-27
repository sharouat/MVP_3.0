/**
 * Stitch Design System — Centralized Tokens
 *
 * Single source of truth for all design tokens used across the ARAMIS UI.
 * Values are extracted from the production Stitch Tailwind config
 * (runs_dashboard/code.html) and the DESIGN.md specification.
 *
 * Usage:
 *   import { COLORS, TYPOGRAPHY, ELEVATION, ANIMATION, RADIUS } from '@/lib/design-tokens';
 *   <div style={{ background: COLORS.surface.base }} />
 *
 * These are compile-time constants (`as const`). They do NOT import from
 * tailwind.config.ts — no circular dependency risk.
 */

// ---------------------------------------------------------------------------
// COLORS
// ---------------------------------------------------------------------------

export const COLORS = {
  // Surface hierarchy — "stacked sheets of obsidian and frosted glass"
  surface: {
    base: '#111319',
    dim: '#111319',
    bright: '#373940',
    containerLowest: '#0c0e14',
    containerLow: '#191b22',
    container: '#1e1f26',
    containerHigh: '#282a30',
    containerHighest: '#33343b',
    variant: '#33343b',
    tint: '#bac3ff',
  },

  // On-surface text / icon colors
  onSurface: {
    base: '#e2e2eb',
    variant: '#c4c5d7',
  },

  // Background (aliases surface.base in M3 dark)
  background: {
    base: '#111319',
    onBackground: '#e2e2eb',
  },

  // Primary — action accent & links
  primary: {
    base: '#bac3ff',
    container: '#4361ee',
    fixed: '#dee1ff',
    fixedDim: '#bac3ff',
    onPrimary: '#00218d',
    onContainer: '#f4f2ff',
    onFixed: '#001159',
    onFixedVariant: '#0031c4',
  },

  // Secondary — supporting UI
  secondary: {
    base: '#b9c8de',
    container: '#39485a',
    fixed: '#d4e4fa',
    fixedDim: '#b9c8de',
    onSecondary: '#233143',
    onContainer: '#a7b6cc',
    onFixed: '#0d1c2d',
    onFixedVariant: '#39485a',
  },

  // Tertiary — success / "training complete"
  tertiary: {
    base: '#4edea3',
    container: '#007f57',
    fixed: '#6ffbbe',
    fixedDim: '#4edea3',
    onTertiary: '#003824',
    onContainer: '#ccffe2',
    onFixed: '#002113',
    onFixedVariant: '#005236',
  },

  // Error — destructive actions & warnings
  error: {
    base: '#ffb4ab',
    container: '#93000a',
    onError: '#690005',
    onContainer: '#ffdad6',
  },

  // Warning — caution states (amber, not destructive)
  warning: {
    base: '#ffb950',
    container: '#7a4f00',
    onWarning: '#3d2700',
    onContainer: '#ffddb5',
  },

  // Inverse tokens (for snackbars, tooltips on light surfaces)
  inverse: {
    surface: '#e2e2eb',
    onSurface: '#2e3037',
    primary: '#2e4edc',
  },

  // Outline / borders
  outline: {
    base: '#8e8fa1',
    variant: '#444655',
  },
} as const;

// ---------------------------------------------------------------------------
// TYPOGRAPHY
// ---------------------------------------------------------------------------

export const TYPOGRAPHY = {
  // Font stacks
  fontDisplay: "'Manrope', system-ui, sans-serif",
  fontHeadline: "'Manrope', system-ui, sans-serif",
  fontBody: "'Inter', system-ui, sans-serif",
  fontLabel: "'Inter', system-ui, sans-serif",
  fontData: "'Roboto Mono', ui-monospace, monospace",

  // Type scale — sizes in rem
  size: {
    displayLg: '3.5625rem',  // 57px
    displayMd: '2.8125rem',  // 45px
    displaySm: '2.25rem',    // 36px
    headlineLg: '2rem',      // 32px
    headlineMd: '1.75rem',   // 28px
    headlineSm: '1.5rem',    // 24px
    titleLg: '1.375rem',     // 22px
    titleMd: '1rem',         // 16px
    titleSm: '0.875rem',     // 14px
    bodyLg: '1rem',          // 16px
    bodyMd: '0.875rem',      // 14px
    bodySm: '0.75rem',       // 12px
    labelLg: '0.875rem',     // 14px
    labelMd: '0.75rem',      // 12px
    labelSm: '0.6875rem',    // 11px
  },

  // Line heights
  lineHeight: {
    display: '1.12',
    headline: '1.25',
    title: '1.35',
    body: '1.5',
    label: '1.4',
  },

  // Letter spacing (DESIGN.md §3 — tight for headlines)
  letterSpacing: {
    tighter: '-0.02em',
    tight: '-0.01em',
    normal: '0em',
    wide: '0.02em',
    widest: '0.08em',  // uppercase labels / version tags
  },

  // Font weights
  weight: {
    regular: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
    extrabold: 800,
  },
} as const;

// ---------------------------------------------------------------------------
// RADIUS
// ---------------------------------------------------------------------------

export const RADIUS = {
  xs: '0.125rem',   // 2px  — production default
  sm: '0.25rem',    // 4px
  md: '0.5rem',     // 8px  — standard card
  lg: '0.75rem',    // 12px — generous card corner
  xl: '0.75rem',    // 12px — generous card corner (DESIGN.md §5)
  pill: '9999px',   // status pills & chips (DESIGN.md §7 Radius-Full)
} as const;

// ---------------------------------------------------------------------------
// ELEVATION — tonal layering, no heavy drop shadows
// ---------------------------------------------------------------------------

export const ELEVATION = {
  // Ambient shadow for floating elements (DESIGN.md §4)
  ambientShadow: '0 10px 40px -5px rgba(226, 226, 235, 0.06)',

  // Ghost border — 15% opacity outline-variant for input fields (DESIGN.md §4)
  ghostBorder: '1px solid rgba(68, 70, 85, 0.15)',

  // Glassmorphism backdrop for modals / wizard steppers (DESIGN.md §2)
  glassBackdrop: 'blur(20px)',

  // Navigation overlay backdrop (DESIGN.md §6)
  navBackdrop: 'blur(12px)',

  // Layered shadow tiers
  shadow: {
    xs: '0 1px 2px 0 rgba(0, 0, 0, 0.2)',
    sm: '0 1px 3px 0 rgba(0, 0, 0, 0.25)',
    md: '0 4px 16px -4px rgba(0, 0, 0, 0.35)',
    lg: '0 10px 40px -5px rgba(0, 0, 0, 0.4)',
  },
} as const;

// ---------------------------------------------------------------------------
// ANIMATION
// ---------------------------------------------------------------------------

export const ANIMATION = {
  // Tailwind class strings for consistent micro-interactions
  transitionSmooth: 'transition-all duration-200 ease-out',
  transitionSlow: 'transition-all duration-300 ease-out',

  // Active step pulse (wizard stepper — DESIGN.md §5)
  pulseActive: 'animate-pulse',

  // Button press
  scalePress: 'active:scale-95',

  // Hover lift for interactive cards
  hoverLift: 'hover:translate-x-1 transition-all',
} as const;

// ---------------------------------------------------------------------------
// CHART — semantic tokens for SVG / canvas visualizations
// ---------------------------------------------------------------------------

export const CHART = {
  // Positive outcome — champion model, completed phase, upward trend
  success: '#00c853',
  // Caution — baseline marker, in-progress, orange accent
  warning: '#ff6d00',
  // Negative outcome — failed phase, downward trend
  error: '#d50000',
  // Ordered series palette — assign to models/bars by index
  series: ['#4edea3', '#4361ee', '#bac3ff', '#b9c8de', '#ffb4ab'],
  // Neutral text used inside SVG elements (not CSS classes)
  neutral: {
    text:       '#616161',
    subtleText: '#9e9e9e',
    dimText:    '#b0b0b0',
  },
} as const;

// ---------------------------------------------------------------------------
// Convenience type exports
// ---------------------------------------------------------------------------

export type StitchColors = typeof COLORS;
export type StitchTypography = typeof TYPOGRAPHY;
export type StitchRadius = typeof RADIUS;
export type StitchElevation = typeof ELEVATION;
export type StitchAnimation = typeof ANIMATION;
