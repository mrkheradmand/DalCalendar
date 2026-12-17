import {
  displayedDay,
  itemOccurrenceDisplayedOn,
  type AgendaItem,
} from './agenda.ts';
import {
  CivilDay,
  occasions,
  regionalHolidays,
  type OccasionCategory,
} from './calendar.ts';
import { normalizeSearchText } from './weather.ts';

export type AgendaSearchCategory = 'event' | 'task' | 'observance';

export interface AgendaSearchResult {
  readonly id: string;
  readonly category: AgendaSearchCategory;
  readonly day: CivilDay;
  readonly title: string;
  readonly alternateTitle?: string;
  readonly completed: boolean;
}

export const AgendaSearch = {
  dateRange(today: CivilDay): { start: CivilDay; end: CivilDay } {
    return {
      start: today.adding(-365),
      end: today.adding(365),
    };
  },

  observances(
    range: { start: CivilDay; end: CivilDay },
    categories: ReadonlySet<OccasionCategory>,
    regions: ReadonlySet<string>,
  ): AgendaSearchResult[] {
    if (categories.size === 0 && regions.size === 0) return [];
    const found: AgendaSearchResult[] = [];
    let day = range.start;
    while (day.compareTo(range.end) <= 0) {
      if (categories.size > 0) {
        for (const occ of occasions(day)) {
          if (!categories.has(occ.category)) continue;
          found.push({
            id: `obs:${occ.fa}:${occ.en}`,
            category: 'observance',
            day,
            title: occ.en,
            alternateTitle: occ.fa,
            completed: false,
          });
        }
      }
      if (regions.size > 0) {
        for (const reg of regionalHolidays(day, regions)) {
          found.push({
            id: `obs:${reg.fa}:${reg.en}:${reg.region}`,
            category: 'observance',
            day,
            title: `${reg.en} (${reg.region})`,
            alternateTitle: `${reg.fa} (${reg.region})`,
            completed: false,
          });
        }
      }
      day = day.adding(1);
    }
    return found;
  },

  results(params: {
    query: string;
    categories: ReadonlySet<AgendaSearchCategory>;
    today: CivilDay;
    timeZone: string;
    local: readonly AgendaItem[];
    observances: readonly AgendaSearchResult[];
    defaultSkip?: boolean;
  }): AgendaSearchResult[] {
    const needle = normalizeSearchText(params.query);
    if (!needle || params.categories.size === 0) return [];

    const range = this.dateRange(params.today);
    const matches: AgendaSearchResult[] = [];

    for (const obs of params.observances) {
      if (!params.categories.has(obs.category)) continue;
      const hit =
        normalizeSearchText(obs.title).includes(needle) ||
        (obs.alternateTitle ? normalizeSearchText(obs.alternateTitle).includes(needle) : false);
      if (hit) matches.push(obs);
    }

    for (const item of params.local) {
      const cat: AgendaSearchCategory = item.kind === 'event' ? 'event' : 'task';
      if (!params.categories.has(cat)) continue;
      if (!normalizeSearchText(item.title).includes(needle)) continue;

      if (item.rule) {
        const padding = item.startMs === undefined ? 0 : 2;
        const origin = CivilDay.fromJSON(item.date);
        const startCandidate = origin.adding(-padding);
        const first = startCandidate.compareTo(range.start) > 0 ? startCandidate : range.start;
        const throughCandidate = item.rule.through
          ? CivilDay.fromJSON(item.rule.through).adding(padding)
          : range.end;
        const last = throughCandidate.compareTo(range.end) < 0 ? throughCandidate : range.end;

        const match = findPreferredDay(params.today, first, last, (d) =>
          itemOccurrenceDisplayedOn(item, d, params.timeZone, params.defaultSkip ?? false),
        );
        if (match) {
          matches.push({
            id: `item:${match.value.id}`,
            category: cat,
            day: match.day,
            title: match.value.title,
            completed: match.value.done,
          });
        }
      } else {
        matches.push({
          id: `item:${item.id}`,
          category: cat,
          day: displayedDay(item, params.timeZone),
          title: item.title,
          completed: item.done,
        });
      }
    }

    matches.sort((a, b) => {
      if (!a.day.equals(b.day)) {
        const aUp = a.day.compareTo(params.today) >= 0;
        const bUp = b.day.compareTo(params.today) >= 0;
        if (aUp !== bUp) return aUp ? -1 : 1;
        return aUp ? a.day.compareTo(b.day) : b.day.compareTo(a.day);
      }
      return a.title.localeCompare(b.title);
    });

    const seen = new Set<string>();
    return matches.filter((r) => {
      if (seen.has(r.id)) return false;
      seen.add(r.id);
      return true;
    });
  },
};

function findPreferredDay<T>(
  today: CivilDay,
  first: CivilDay,
  last: CivilDay,
  find: (day: CivilDay) => T | null,
): { day: CivilDay; value: T } | null {
  let day = today.compareTo(first) > 0 ? today : first;
  while (day.compareTo(last) <= 0) {
    const val = find(day);
    if (val) return { day, value: val };
    day = day.adding(1);
  }
  const yesterday = today.adding(-1);
  day = yesterday.compareTo(last) < 0 ? yesterday : last;
  while (day.compareTo(first) >= 0) {
    const val = find(day);
    if (val) return { day, value: val };
    day = day.adding(-1);
  }
  return null;
}
