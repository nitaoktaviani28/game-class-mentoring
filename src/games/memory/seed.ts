import type { MemoryPair } from '../../lib/types'

/** Same content as the SQL seed. Used only by the unauthenticated, non-persisted preview route. */
export const DOCKER_PAIRS: MemoryPair[] = [
  { id: 'p1', term: 'Bridge', match: 'Network' },
  { id: 'p2', term: 'Volume', match: 'Persistent Storage' },
  { id: 'p3', term: 'Image', match: 'Application Template' },
  { id: 'p4', term: 'Container', match: 'Running Instance' },
  { id: 'p5', term: 'Dockerfile', match: 'Build Instructions' },
  { id: 'p6', term: 'Registry', match: 'Image Repository' },
  { id: 'p7', term: 'Port Mapping', match: 'External Access' },
  { id: 'p8', term: 'Docker Compose', match: 'Multi-container Application' },
]
