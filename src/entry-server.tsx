import { renderToString } from 'react-dom/server'
import App from './App'
import { getRouteMeta, parseRoute } from './lib/router'

export function render(path = '/') {
  const html = renderToString(<App initialPath={path} />)
  const meta = getRouteMeta(parseRoute(path))
  return { html, meta }
}
