/** Petit graphique de l'évolution du prix, avec la ligne du prix cible en pointillés. */
export function Sparkline({ points, target }: { points: number[]; target: number }) {
  if (points.length < 2) {
    return <p className="text-xs text-slate-400">Historique en cours de constitution…</p>;
  }
  const w = 220;
  const h = 48;
  const pad = 4;
  const min = Math.min(...points, target);
  const max = Math.max(...points, target);
  const range = max - min || 1;
  const x = (i: number) => pad + (i * (w - 2 * pad)) / (points.length - 1);
  const y = (v: number) => h - pad - ((v - min) * (h - 2 * pad)) / range;
  const d = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-12 w-full max-w-[220px]" role="img" aria-label="Évolution du prix">
      <line x1={pad} x2={w - pad} y1={y(target)} y2={y(target)} stroke="#f97316" strokeDasharray="4 3" strokeWidth="1" />
      <path d={d} fill="none" stroke="#0f172a" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx={x(points.length - 1)} cy={y(points[points.length - 1])} r="2.5" fill="#0f172a" />
    </svg>
  );
}
