// Pure picker for which mini tour to show next. No DOM, no storage.

export interface TourCandidate<Id extends string> {
  id: Id
  /** Whether the app state makes this tour relevant right now (e.g. the view is open). */
  eligible: boolean
}

/**
 * `candidates` is ordered by priority. A just-done action id wins if it is eligible and
 * unseen; otherwise the first eligible unseen candidate. Each tour shows once. Null = none.
 */
export function nextMiniTour<Id extends string>({
  candidates,
  seen,
  justDid,
}: {
  candidates: readonly TourCandidate<Id>[]
  seen: readonly string[]
  justDid?: Id
}): Id | null {
  const ok = (c: TourCandidate<Id>) => c.eligible && !seen.includes(c.id)
  if (justDid !== undefined) {
    const hit = candidates.find((c) => c.id === justDid)
    if (hit && ok(hit)) return hit.id
  }
  return candidates.find(ok)?.id ?? null
}
