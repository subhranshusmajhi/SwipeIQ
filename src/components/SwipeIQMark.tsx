import '../styles/brand.css'

interface SwipeIQMarkProps {
  symbolOnly?: boolean
  monochrome?: boolean
  onLight?: boolean
  className?: string
}

// Three dynamic angled prism facets with an intelligence apex node.
// Original geometric mark communicating precision, momentum, and financial clarity.
const prismPaths = [
  { id: '1', d: 'M6 12.5 19.5 6.5 23.5 14.5 10 20.5Z' },
  { id: '2', d: 'M12 22.5 27.5 15.5 31.5 23.5 16 30.5Z' },
  { id: '3', d: 'M18 32.5 34.5 25 38.5 33 22 40.5Z' },
] as const

export function SwipeIQMark({
  symbolOnly = false,
  monochrome = false,
  onLight = false,
  className = '',
}: SwipeIQMarkProps) {
  const classes = [
    'swipeiq-mark',
    monochrome && 'swipeiq-mark--monochrome',
    onLight && 'swipeiq-mark--on-light',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <span className={classes} aria-hidden="true">
      <svg viewBox={symbolOnly ? '0 0 46 46' : '0 0 198 46'} focusable="false">
        <g className="swipeiq-mark__facets">
          {prismPaths.map(({ id, d }) => (
            <path key={id} className={'swipeiq-mark__facet swipeiq-mark__facet--' + id} d={d} />
          ))}
          <circle className="swipeiq-mark__node" cx="35.5" cy="11.5" r="3.6" />
        </g>
        {!symbolOnly && (
          <text
            x="52"
            y="31"
            className="swipeiq-mark__wordmark"
            fill="currentColor"
            fontFamily="'Fraunces Variable', Georgia, serif"
            fontSize="24"
            fontWeight="600"
            letterSpacing="-0.02em"
          >
            Swipe<tspan className="swipeiq-mark__iq">IQ</tspan>
          </text>
        )}
      </svg>
    </span>
  )
}
