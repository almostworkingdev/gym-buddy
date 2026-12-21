import fs from 'fs';
import path from 'path';

// Orange is for three things only: the set done button, the protein ring and progress lines.
const ALLOWED = [
  'src/features/workout/SetRow.tsx', // next set's done button
  'src/features/workout/RestSheet.tsx', // rest progress line
  'src/features/workout/WarmupScreen.tsx', // warm-up countdown ring (a progress line)
  'src/features/home/FoodRings.tsx', // protein ring
  'src/features/goals/GoalCard.tsx', // goal progress bar
  'src/features/progress/ProgressScreen.tsx', // chart line
];

function tsxFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    return d.isDirectory() ? tsxFiles(p) : p.endsWith('.tsx') ? [p] : [];
  });
}

it('only the allowed files use the orange tokens', () => {
  const root = path.join(__dirname, '../..');
  const users = ['src/features', 'src/app', 'src/widgets']
    .flatMap((d) => tsxFiles(path.join(root, d)))
    .filter((f) => /color\.primary\b|color\.accent\b|primarySoft/.test(fs.readFileSync(f, 'utf8')))
    .map((f) => path.relative(root, f).split(path.sep).join('/'));
  expect(users.filter((f) => !ALLOWED.includes(f))).toEqual([]);
});

it('the widget is graphite with orange only on protein left', () => {
  const src = fs.readFileSync(path.join(__dirname, '../../src/widgets/today.tsx'), 'utf8');
  expect(src).toContain("background('#0C0C0D')");
  expect(src.match(/#FF6B35/g)).toHaveLength(1);
  expect(src).toMatch(/#FF6B35"[^>]*>\{`\$\{props\.proteinLeft\} g`\}/);
});
