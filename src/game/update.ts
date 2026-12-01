/**
 * Browsers can keep an old copy of the folder's index.html and keep opening an
 * old release. The title screen asks the server (bypassing the cache) which
 * release is current and offers it. Saves come along: they're kept per site,
 * not per file.
 */
const RELEASE = /runewise-([0-9a-f]{12})-[0-9a-f]{8}\.html/;

/** This page's release file name, if it's a published release. */
export const releaseOf = (pathname: string): string | null => RELEASE.exec(pathname)?.[0] ?? null;
/** The short commit a release was built from, for showing the version. */
export const commitOf = (release: string | null): string => (release ? RELEASE.exec(release)![1]!.slice(0, 7) : '');

/** The release index.html points to, when it's not this one. */
export function newerIn(indexHtml: string, mine: string | null): string | null {
  const latest = RELEASE.exec(indexHtml)?.[0];
  return mine && latest && latest !== mine ? latest : null;
}

export async function newerRelease(loc: Pick<Location, 'pathname' | 'protocol'> = location, fetchImpl: typeof fetch = fetch): Promise<string | null> {
  const mine = releaseOf(loc.pathname);
  if (!mine || !/^https?:$/.test(loc.protocol)) return null;
  try {
    const res = await fetchImpl('./index.html', { cache: 'no-store' });
    return res.ok ? newerIn(await res.text(), mine) : null;
  } catch {
    return null;
  }
}
