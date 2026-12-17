import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  clampWidgetScale,
  scaledWidgetDimensions,
  WIDGET_CATALOG,
  WIDGET_MAX_SCALE,
  WIDGET_MIN_SCALE,
} from '../app/src/shared/widgetCatalog.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test('All 31 DalCalendar widgets are registered across Small (16), Medium (8), Large (5), ExtraLarge (2)', () => {
  assert.equal(WIDGET_CATALOG.length, 31);
  assert.equal(new Set(WIDGET_CATALOG.map((w) => w.kind)).size, 31);
  assert.equal(new Set(WIDGET_CATALOG.map((w) => w.number)).size, 31);

  const counts = WIDGET_CATALOG.reduce<Record<string, number>>((acc, w) => {
    acc[w.family] = (acc[w.family] ?? 0) + 1;
    return acc;
  }, {});
  assert.deepEqual(counts, {
    small: 16,
    medium: 8,
    large: 5,
    extraLarge: 2,
  });

  const rendererSrc = fs.readFileSync(
    path.resolve(__dirname, '..', 'app', 'src', 'widgets', 'WidgetRenderer.tsx'),
    'utf8',
  );
  for (const w of WIDGET_CATALOG) {
    assert.ok(rendererSrc.includes(`case '${w.kind}':`), `WidgetRenderer missing case for ${w.kind}`);
  }
});

test('Proportional widget resize scale clamping and family dimensions preserve aspect ratio', () => {
  assert.equal(clampWidgetScale(undefined), 1);
  assert.equal(clampWidgetScale(0), 1);
  assert.equal(clampWidgetScale(-2), 1);
  assert.equal(clampWidgetScale(0.2), WIDGET_MIN_SCALE);
  assert.equal(clampWidgetScale(5), WIDGET_MAX_SCALE);
  assert.equal(clampWidgetScale(1.5), 1.5);

  const medScaled = scaledWidgetDimensions('medium', 1.5);
  assert.deepEqual(medScaled, { width: 573, height: 276, scale: 1.5 });
  const smallMin = scaledWidgetDimensions('small', 0.1);
  assert.equal(smallMin.scale, WIDGET_MIN_SCALE);
  assert.equal(smallMin.width, smallMin.height);
});
