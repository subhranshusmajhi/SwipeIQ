import '../styles/brand.css'

interface TriptychMarkProps {
  symbolOnly?: boolean
  monochrome?: boolean
  onLight?: boolean
  className?: string
}

// Three angled precision facets evoking a physical triptych of metallic cards.
const panels = [
  { id: '1', d: 'M8 10.5 18.5 5v33L8 43.5Z' },
  { id: '2', d: 'M20 7.5 30 4v36l-10 3.5Z' },
  { id: '3', d: 'M31.5 9.5 41.5 14v25.5l-10-4.5Z' },
] as const

const wordmark = [
  [0, 'M0 0h18v6.1h-1.25L15.1 2h-4.55v19.85l4.03 1V24H3.4v-1.15l4.03-1V2H2.9L1.25 6.1H0Z'],
  [22, 'M0 0h10.8c4.95 0 7.2 2.35 7.2 6.3 0 3.3-2.2 5.45-5.1 6.06l5.85 9.78 2.15.75V24h-5.4L8.7 12.7H5.65v9.2l3.2 1V24H0v-1.1l2.5-1V2.1L0 1.1Zm5.65 1.78v9.2h4.02c3.24 0 4.9-1.66 4.9-4.62 0-3.02-1.63-4.58-4.94-4.58Z'],
  [46, 'M0 0h8.6v1.1l-2.74 1v19.8l2.74 1V24H0v-1.1l2.74-1V2.1L0 1.1Z'],
  [58, 'M0 0h10.38c5.12 0 7.88 2.55 7.88 6.76 0 4.25-2.8 6.9-7.88 6.9H5.65v8.24l3.55 1V24H0v-1.1l2.5-1V2.1L0 1.1Zm5.65 1.78v10.08h4.11c3.38 0 5.12-1.73 5.12-5.08 0-3.28-1.74-5-5.12-5Z'],
  [79, 'M0 0h18v6.1h-1.25L15.1 2h-4.55v19.85l4.03 1V24H3.4v-1.15l4.03-1V2H2.9L1.25 6.1H0Z'],
  [100, 'M0 0h9.2v1.1l-2.82.88 5.6 9.53 5.55-9.53-2.82-.88V0H22v1.1l-2.4 1.02-6.75 11.34v8.44l3.51 1V24H6.2v-1.1l3.51-1v-8.34L2.82 2.12 0 1.1Z'],
  [125, 'M11.93-.45c3.08 0 5.18.78 7.07 1.82v5.15h-1.23L16.4 2.95c-1.13-.89-2.52-1.45-4.47-1.45-5.4 0-8.52 4.41-8.52 10.43 0 6.04 3.12 10.6 8.52 10.6 2.14 0 3.76-.64 4.85-1.58l1.4-3.44h1.22v5.1c-2.1 1.18-4.37 1.84-7.47 1.84C4.56 24.45 0 19.4 0 11.93 0 4.52 4.62-.45 11.93-.45Z'],
  [148, 'M0 0h8.51v1.1l-2.86 1v8.65h11.2V2.1L14 1.1V0h8.5v1.1l-2.5 1v19.8l2.5 1V24H14v-1.1l2.85-1v-9.25H5.65v9.25l2.86 1V24H0v-1.1l2.5-1V2.1L0 1.1Z'],
] as const

export function TriptychMark({ symbolOnly = false, monochrome = false, onLight = false, className = '' }: TriptychMarkProps) {
  const classes = [
    'triptych-mark',
    monochrome && 'triptych-mark--monochrome',
    onLight && 'triptych-mark--on-light',
    className,
  ].filter(Boolean).join(' ')

  return (
    <span className={classes} aria-hidden="true">
      <svg viewBox={symbolOnly ? '0 0 48 48' : '0 0 228 48'} focusable="false">
        <g className="triptych-mark__panels">
          {panels.map(({ id, d }) => (
            <path key={id} className={'triptych-mark__panel triptych-mark__panel--' + id} d={d} />
          ))}
        </g>
        {!symbolOnly && (
          <g fill="currentColor" fillRule="evenodd" transform="translate(57 12)">
            {wordmark.map(([offset, d]) => <path key={offset} d={d} transform={'translate(' + offset + ' 0)'} />)}
          </g>
        )}
      </svg>
    </span>
  )
}
