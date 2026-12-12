import assert from 'node:assert/strict';
import test from 'node:test';
import { checkWindowsUpdates } from '../app/src/shared/windowsUpdates.ts';

function release(tag_name: string, names: string[], flags = {}) {
  return { tag_name, assets: names.map(name => ({ name })), ...flags };
}

test('Windows updates use stable EXE versions from both release channels and all pages', async () => {
  const request: typeof fetch = async input => {
    const page = new URL(String(input)).searchParams.get('page');
    if (page === '1') {
      return Response.json([
        release('v2.0.0', ['DalCalendar-2.0.0-arm64.zip']),
        release('windows-v1.14.99', ['DalCalendar-1.14.99-windows-x64.exe'], { prerelease: true }),
        release('windows-v9.0.0', ['DalCalendar-9.0.0-windows-x64.exe'], { draft: true }),
        release('windows-v1.14.9', ['DalCalendar-1.14.9-windows-x64.exe']),
      ], { headers: { Link: '<https://api.github.com/example?page=2>; rel="next"' } });
    }
    assert.equal(page, '2');
    return Response.json([release('v1.14.10', ['DalCalendar-1.14.10-windows-x64.exe'])]);
  };

  assert.deepEqual(await checkWindowsUpdates('1.14.9', request), {
    status: 'available', latestVersion: '1.14.10',
    url: 'https://github.com/mrkheradmand/DalCalendar/releases/tag/v1.14.10',
  });
  assert.equal((await checkWindowsUpdates('1.14.10', request)).status, 'current');
  assert.equal((await checkWindowsUpdates('1.15.0', request)).status, 'current');
});

test('macOS downloads and checksum files do not count as Windows updates', async () => {
  const request: typeof fetch = async () => Response.json([
    release('v2.0.0', ['DalCalendar-2.0.0-arm64.zip', 'DalCalendar-2.0.0-windows-x64.exe.sha256']),
  ]);
  assert.equal((await checkWindowsUpdates('1.14.1', request)).status, 'current');
  await assert.rejects(checkWindowsUpdates('1.14.1', async () => new Response(null, { status: 403 })));
});
