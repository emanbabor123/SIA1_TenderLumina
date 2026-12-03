// Six folded-paper facets, like the reference image. Each facet is one colour.
const V = [[50, 4], [89.8, 27], [89.8, 73], [50, 96], [10.2, 73], [10.2, 27]]
const C = ['#f3c04e', '#eab3bd', '#a9c9b2', '#ee6a43', '#74b9ea', '#f7e9c8']

export default function Logo({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="TenderLumina logo">
      <g stroke="#14121b" strokeWidth="2" strokeLinejoin="round">
        {V.map((p, i) => (
          <polygon key={i} fill={C[i]} points={`50,50 ${p.join(',')} ${V[(i + 1) % 6].join(',')}`} />
        ))}
      </g>
    </svg>
  )
}
