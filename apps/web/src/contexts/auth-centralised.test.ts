import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

describe('auth — centralised polling in AuthContext', () => {
  it('AuthContext.tsx exists', () => {
    expect(existsSync(resolve(process.cwd(), 'src/contexts/AuthContext.tsx'))).toBe(true);
  });

  it('AuthContext.tsx owns the setInterval polling', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/contexts/AuthContext.tsx'), 'utf-8');
    expect(src).toContain('setInterval');
  });

  it('useAuth.ts no longer defines its own setInterval (delegates to context)', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/hooks/useAuth.ts'), 'utf-8');
    expect(src).not.toContain('setInterval');
  });

  it('AppShell.tsx wraps content with AuthProvider', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/components/AppShell.tsx'), 'utf-8');
    expect(src).toContain('AuthProvider');
  });
});
