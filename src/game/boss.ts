export interface MathQuestion {
  prompt: string;
  answer: number;
  options: number[];
}

export interface MathZone {
  id: number;
  x: number;
  y: number;
  radius: number;
  value: number;
  isCorrect: boolean;
}

export function generateMathQuestion(): MathQuestion {
  const op = Math.random();
  let prompt = '';
  let answer = 0;

  if (op < 0.35) {
    const a = 12 + Math.floor(Math.random() * 24);
    const b = 3 + Math.floor(Math.random() * 5);
    const c = 8 + Math.floor(Math.random() * 25);
    answer = a * b - c;
    prompt = `${a} x ${b} - ${c} = ?`;
  } else if (op < 0.7) {
    const divisor = 3 + Math.floor(Math.random() * 10);
    const quotient = 6 + Math.floor(Math.random() * 14);
    const dividend = divisor * quotient;
    const add = 10 + Math.floor(Math.random() * 25);
    answer = quotient + add;
    prompt = `${dividend} : ${divisor} + ${add} = ?`;
  } else {
    const a = 32 + Math.floor(Math.random() * 48);
    const b = 15 + Math.floor(Math.random() * 40);
    const c = 6 + Math.floor(Math.random() * 16);
    answer = a + b - c;
    prompt = `${a} + ${b} - ${c} = ?`;
  }

  const optionsSet = new Set<number>([answer]);
  while (optionsSet.size < 4) {
    const delta = (Math.floor(Math.random() * 9) - 4) * (Math.random() < 0.5 ? 2 : 1);
    if (delta !== 0 && answer + delta > 0) {
      optionsSet.add(answer + delta);
    }
  }

  const options = Array.from(optionsSet);
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }

  return { prompt, answer, options };
}

export function createMathFloorZones(
  roomX: number,
  roomY: number,
  roomW: number,
  roomH: number,
  q: MathQuestion,
): MathZone[] {
  const positions = [
    { x: roomX + 185, y: roomY + 125 },
    { x: roomX + roomW - 185, y: roomY + 125 },
    { x: roomX + 185, y: roomY + roomH - 115 },
    { x: roomX + roomW - 185, y: roomY + roomH - 115 },
  ];

  return q.options.map((val, idx) => ({
    id: idx + 1,
    x: positions[idx].x,
    y: positions[idx].y,
    radius: 75,
    value: val,
    isCorrect: val === q.answer,
  }));
}

export function generateQuadraticQuestion(): MathQuestion {
  const roots = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const r1 = roots[Math.floor(Math.random() * roots.length)];
  let r2 = roots[Math.floor(Math.random() * roots.length)];
  while (r2 === r1) {
    r2 = roots[Math.floor(Math.random() * roots.length)];
  }
  const b = r1 + r2;
  const c = r1 * r2;
  const askLarger = Math.random() < 0.5;
  const answer = askLarger ? Math.max(r1, r2) : Math.min(r1, r2);
  const prompt = `x² - ${b}x + ${c} = 0 · Chọn nghiệm ${askLarger ? 'LỚN' : 'NHỎ'}!`;

  const opts = new Set<number>([answer, askLarger ? Math.min(r1, r2) + 10 : Math.max(r1, r2) + 10]);
  while (opts.size < 4) {
    const cand = 1 + Math.floor(Math.random() * 14);
    if (cand !== r1 && cand !== r2) opts.add(cand);
  }
  const options = Array.from(opts);
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return { prompt, answer, options };
}

export function shouldTransitionToPhase2(hp: number, maxHp: number, currentPhase: 1 | 2): boolean {
  return currentPhase === 1 && hp > 0 && hp <= maxHp * 0.5;
}
