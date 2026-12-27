import type { GateResult } from './race';

const MARK: Record<GateResult, string> = { right: '🟩', wrong: '🟥', late: '🟨', missed: '⬜' };

export function formatTime(seconds: number): string {
  const tenths = Math.round(seconds * 10);
  const m = Math.floor(tenths / 600);
  return `${m}:${((tenths % 600) / 10).toFixed(1).padStart(4, '0')}`;
}

/** Shows how the run went without giving away any question or answer. */
export function shareText(day: string, total: number, results: readonly GateResult[], streak = 0, link = ''): string {
  const right = results.filter((r) => r === 'right').length;
  return `Trivia Slalom ${day}\n⛷️ ${formatTime(total)} · ${right}/${results.length} right${streak > 1 ? ` · ${streak}-day streak` : ''}\n${results.map((r) => MARK[r]).join('')}${link ? `\n${link}` : ''}`;
}
