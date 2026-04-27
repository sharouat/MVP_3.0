import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const src = readFileSync(resolve(process.cwd(), 'src/app/runs/page.tsx'), 'utf-8');

describe('runs/page.tsx — hero "Last Completed Run"', () => {
  it('calcule lastCompleted depuis le state runs avec status COMPLETED', () => {
    expect(src).toMatch(/lastCompleted/);
    expect(src).toMatch(/COMPLETED.*lastCompleted|lastCompleted.*COMPLETED/s);
  });

  it('affiche le label "Last Completed" ou "Last completed run"', () => {
    expect(src).toMatch(/[Ll]ast [Cc]ompleted/);
  });

  it('affiche lastCompleted.bestScore', () => {
    expect(src).toMatch(/lastCompleted\.bestScore/);
  });

  it('contient un lien vers la page de détail du dernier run complété', () => {
    expect(src).toMatch(/\/runs\/.*lastCompleted\.id|lastCompleted\.id.*href/s);
  });

  it('n\'affiche le hero que si lastCompleted existe (guard conditionnel)', () => {
    expect(src).toMatch(/lastCompleted\s*&&|lastCompleted\s*\?/);
  });
});
