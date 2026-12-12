const releasesUrl = 'https://github.com/mrkheradmand/DalCalendar/releases';
const releasesApi = 'https://api.github.com/repos/mrkheradmand/DalCalendar/releases';
const versionPattern = '(0|[1-9][0-9]*)[.](0|[1-9][0-9]*)[.](0|[1-9][0-9]*)';
const exePattern = new RegExp('^DalCalendar-' + versionPattern + '-windows-x64[.]exe$');

type Release = {
  tag_name: string;
  draft: boolean;
  prerelease: boolean;
  assets: { name: string }[];
};

function compareVersions(a: string, b: string): number {
  const left = a.split('.').map(BigInt);
  const right = b.split('.').map(BigInt);
  for (let i = 0; i < 3; i++) {
    if (left[i] !== right[i]) return left[i] > right[i] ? 1 : -1;
  }
  return 0;
}

export async function checkWindowsUpdates(installedVersion: string, request = fetch) {
  let latestVersion = '';
  let url = releasesUrl;
  for (let page = 1; ; page++) {
    const response = await request(releasesApi + '?per_page=100&page=' + page, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!response.ok) throw new Error('GitHub release lookup failed');
    const releases = await response.json() as Release[];
    for (const release of releases) {
      if (release.draft || release.prerelease) continue;
      for (const asset of release.assets) {
        const version = exePattern.exec(asset.name)?.slice(1).join('.');
        if (version && (!latestVersion || compareVersions(version, latestVersion) > 0)) {
          latestVersion = version;
          url = releasesUrl + '/tag/' + encodeURIComponent(release.tag_name);
        }
      }
    }
    if (!response.headers.get('Link')?.includes('rel="next"')) break;
  }
  const available = latestVersion && compareVersions(latestVersion, installedVersion) > 0;
  return { status: available ? 'available' : 'current', latestVersion: latestVersion || installedVersion, url };
}
