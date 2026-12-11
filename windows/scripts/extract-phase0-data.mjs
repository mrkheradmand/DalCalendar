import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..', '..');
const dataOutDir = path.resolve(__dirname, '..', 'core', 'data');

fs.mkdirSync(dataOutDir, { recursive: true });

function readSwift(relPath) {
  return fs.readFileSync(path.join(repoRoot, relPath), 'utf8');
}

function writeJson(filename, payload) {
  const target = path.join(dataOutDir, filename);
  fs.writeFileSync(target, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  return target;
}

// 1. Extract ObservancesData.swift -> observances.json
function parseSchedule(expr) {
  let m;
  if ((m = expr.match(/^\.solar\(month:\s*(\d+),\s*day:\s*(\d+)\)$/))) {
    return { type: 'solar', month: Number(m[1]), day: Number(m[2]) };
  }
  if ((m = expr.match(/^\.solarWeekday\(month:\s*(\d+),\s*weekday:\s*(\d+),\s*ordinal:\s*(-?\d+)\)$/))) {
    return { type: 'solarWeekday', month: Number(m[1]), weekday: Number(m[2]), ordinal: Number(m[3]) };
  }
  if (expr === '.chaharshanbeSuri') {
    return { type: 'chaharshanbeSuri' };
  }
  if ((m = expr.match(/^\.lunar\(month:\s*(\d+),\s*day:\s*(\d+)\)$/))) {
    return { type: 'lunar', month: Number(m[1]), day: Number(m[2]) };
  }
  if ((m = expr.match(/^\.lunarMonthEnd\(month:\s*(\d+)\)$/))) {
    return { type: 'lunarMonthEnd', month: Number(m[1]) };
  }
  if ((m = expr.match(/^\.lunarLastWeekday\(month:\s*(\d+),\s*weekday:\s*(\d+)\)$/))) {
    return { type: 'lunarLastWeekday', month: Number(m[1]), weekday: Number(m[2]) };
  }
  if ((m = expr.match(/^\.gregorian\(month:\s*(\d+),\s*day:\s*(\d+)\)$/))) {
    return { type: 'gregorian', month: Number(m[1]), day: Number(m[2]) };
  }
  throw new Error(`Unsupported ObservanceSchedule expression: ${expr}`);
}

function extractObservances() {
  const src = readSwift('Sources/ObservancesData.swift');
  const recordRegex = /ObservanceRecord\(schedule:\s*(.+?),\s*fa:\s*"((?:\\.|[^"])*)",\s*en:\s*"((?:\\.|[^"])*)",\s*category:\s*\.(\w+),\s*holiday:\s*(true|false)\)/g;
  const items = [];
  for (const match of src.matchAll(recordRegex)) {
    items.push({
      schedule: parseSchedule(match[1].trim()),
      fa: JSON.parse(`"${match[2]}"`),
      en: JSON.parse(`"${match[3]}"`),
      category: match[4],
      holiday: match[5] === 'true',
    });
  }
  if (items.length !== 133) {
    throw new Error(`Expected 133 observances, extracted ${items.length}`);
  }
  return writeJson('observances.json', items);
}

// 2. Extract CountdownColor.swift -> colors.json
function extractColors() {
  const src = readSwift('Sources/CountdownColor.swift');
  const colorRegex = /case\s+\.(\w+):\s*\("([^"]+)",\s*"([^"]+)",\s*0x([0-9A-Fa-f]{6})\)/g;
  const items = [];
  for (const match of src.matchAll(colorRegex)) {
    items.push({
      id: match[1],
      en: match[2],
      fa: match[3],
      hex: `#${match[4].toUpperCase()}`,
      rgb: Number.parseInt(match[4], 16),
    });
  }
  if (items.length !== 20) {
    throw new Error(`Expected 20 countdown colors, extracted ${items.length}`);
  }
  return writeJson('colors.json', items);
}

// 3. Extract StandardTimeZone.all from Agenda.swift -> timezones.json
function extractTimeZones() {
  const src = readSwift('Sources/Agenda.swift');
  const tzBlockMatch = src.match(/static let all:\s*\[StandardTimeZone\]\s*=\s*\[([\s\S]*?)\n\s*\]/);
  if (!tzBlockMatch) throw new Error('Could not locate StandardTimeZone.all in Sources/Agenda.swift');
  const tzRegex = /\.init\(id:\s*"([^"]+)",\s*fa:\s*"([^"]+)",\s*en:\s*"([^"]+)"\)/g;
  const items = [];
  for (const match of tzBlockMatch[1].matchAll(tzRegex)) {
    items.push({
      id: match[1],
      fa: match[2],
      en: match[3],
    });
  }
  if (items.length !== 27) {
    throw new Error(`Expected 27 standard time zones, extracted ${items.length}`);
  }
  return writeJson('timezones.json', items);
}

// 4. Extract IranianHijri and regionalHolidays from CalendarModel.swift
function extractCalendarModelData() {
  const src = readSwift('Sources/CalendarModel.swift');

  const anchorMatch = src.match(/static let anchor\s*=\s*CivilDay\((\d+),\s*(\d+),\s*(\d+)\)/);
  const anchorYearMatch = src.match(/static let anchorYear\s*=\s*(\d+)/);
  const anchorMonthMatch = src.match(/static let anchorMonth\s*=\s*(\d+)/);
  const confirmedStartMatch = src.match(/static let confirmedStart\s*=\s*CivilDay\((\d+),\s*(\d+),\s*(\d+)\)/);
  const confirmedEndMatch = src.match(/static let confirmedEnd\s*=\s*CivilDay\((\d+),\s*(\d+),\s*(\d+)\)/);
  const lengthsBlockMatch = src.match(/static let officialMonthLengths:\s*\[Int\]\s*=\s*\[([\s\S]*?)\n\s*\]/);

  if (!anchorMatch || !anchorYearMatch || !anchorMonthMatch || !confirmedStartMatch || !confirmedEndMatch || !lengthsBlockMatch) {
    throw new Error('Could not locate IranianHijri metadata in Sources/CalendarModel.swift');
  }

  const lengthsNoComments = lengthsBlockMatch[1].replace(/\/\/.*$/gm, '');
  const officialMonthLengths = lengthsNoComments
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number);

  if (officialMonthLengths.length !== 38) {
    throw new Error(`Expected 38 official Hijri month lengths, extracted ${officialMonthLengths.length}`);
  }

  const formatCivil = (m) => ({
    year: Number(m[1]),
    month: Number(m[2]),
    day: Number(m[3]),
    iso: `${m[1].padStart(4, '0')}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`,
  });

  const hijriPath = writeJson('hijri-official.json', {
    anchor: formatCivil(anchorMatch),
    anchorYear: Number(anchorYearMatch[1]),
    anchorMonth: Number(anchorMonthMatch[1]),
    confirmedStart: formatCivil(confirmedStartMatch),
    confirmedEnd: formatCivil(confirmedEndMatch),
    officialMonthLengths,
  });

  const parseRegionMap = (varName) => {
    const blockRegex = new RegExp(`let ${varName}:\\s*\\[String:\\(String,String\\)\\]\\s*=\\s*\\[([\\s\\S]*?)\\]`);
    const blockMatch = src.match(blockRegex);
    if (!blockMatch) throw new Error(`Could not locate ${varName} map in Sources/CalendarModel.swift`);
    const entryRegex = /"(\d{2}-\d{2})":\("([^"]+)","([^"]+)"\)/g;
    const entries = {};
    for (const match of blockMatch[1].matchAll(entryRegex)) {
      entries[match[1]] = { fa: match[2], en: match[3] };
    }
    return entries;
  };

  const us = parseRegionMap('us');
  const ca = parseRegionMap('ca');
  if (Object.keys(us).length !== 12 || Object.keys(ca).length !== 11) {
    throw new Error(`Unexpected regional holiday counts: US=${Object.keys(us).length}, CA=${Object.keys(ca).length}`);
  }

  const regionalPath = writeJson('regional-holidays.json', {
    years: {
      '2026': { US: us, CA: ca },
      '2027': {
        US: { '01-01': { fa: 'سال نو', en: "New Year's Day" } },
        CA: { '01-01': { fa: 'سال نو', en: "New Year's Day" } },
      },
    },
  });

  return [hijriPath, regionalPath];
}

const outputs = [
  extractObservances(),
  extractColors(),
  extractTimeZones(),
  ...extractCalendarModelData(),
];

console.log('Extracted Phase 0 data files:');
for (const file of outputs) {
  console.log(' -', path.relative(repoRoot, file));
}
