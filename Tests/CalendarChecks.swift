import Foundation

@main struct CalendarChecks {
    static func main() {
        // Borkowski (1996), Section 1. This cycle is valid across the test window.
        let leaps: Set<Int> = [1,5,9,13,17,22,26,30]
        let first = CivilDay(1976,11,30), last = CivilDay(2076,11,30)
        var date = CivilDay(1996,3,20)
        for y in 1355..<1375 { date = date.adding(leaps.contains(y % 33) ? -366 : -365) }
        var checked = 0
        for y in 1355...1455 {
            for m in 1...12 {
                let length = m <= 6 ? 31 : (m == 12 && !leaps.contains(y % 33) ? 29 : 30)
                for d in 1...length {
                    if date >= first && date <= last {
                        let p = date.parts(.persian)
                        precondition(p.year == y && p.month == m && p.day == d,date.iso)
                        checked += 1
                    }
                    date = date.adding(1)
                }
            }
        }
        precondition(checked == 36526)
        let checkpoint = CivilDay(2026,11,30)
        let grid = checkpoint.grid(.persian)
        precondition(grid.count == 35 && grid[9] == checkpoint)
        precondition(grid[0].parts(.gregorian).weekday == 7)
        precondition(heading(checkpoint,.persian) == "آذر ۱۴۰۵")
        precondition(subtitle(checkpoint,primary:.persian) == "Nov - Dec 2026")
        precondition(!occasions(checkpoint).contains { $0.holiday })
        precondition(occasions(CivilDay(2026,12,23)).contains { $0.holiday && $0.religious })
        precondition(CivilDay(2027,3,21).yearProgress(.persian).fraction == 0)
        let decFirst = CivilDay(2026,12,1)
        let gregorian = decFirst.yearProgress(.gregorian)
        precondition(gregorian.remaining == 31 && (gregorian.fraction * 100).rounded() == 92)
        precondition(decFirst.yearProgress(.persian).remaining == 110)
        let english = Locale(identifier:"en_US")
        precondition(decFirst.todayLabel(.gregorian,locale:english) == "Tue, Dec 1, 2026")
        precondition(decFirst.todayLabel(.persian,locale:english) == "سه‌شنبه ۱۰ آذر ۱۴۰۵")
        precondition(CivilDay(2028,1,1).yearProgress(.gregorian).remaining == 366)
        precondition(CivilDay(2028,2,29).yearProgress(.gregorian).remaining == 307)
        precondition(CivilDay(2028,12,31).yearProgress(.gregorian).remaining == 1)
        let formats = MenuBarDateFormat.allCases
        precondition(MenuBarDateFormat.available(for:.gregorian) == formats)
        precondition(MenuBarDateFormat.available(for:.persian) == [
            .day, .monthDay, .usMonthDay, .yearMonthDay, .isoYearMonthDay,
            .weekdayDay, .weekdayMonthDay, .fullDate, .bothCalendars
        ])
        precondition(formats.map { $0.display(decFirst,primary:.gregorian) } ==
            ["1","Dec 1","2026/12/01","Tue 1","Tue Dec 1","Tue, Dec 1, 2026","Dec 1 · Azar 10",
             "12/01/2026","12/01","Tue, Dec 1","01/12/2026","2026-12-01","Dec 1, 2026"])
        precondition(formats.map { $0.display(decFirst,primary:.persian) } ==
            ["۱۰","۱۰ آذر","۱۴۰۵/۰۹/۱۰","سه‌شنبه ۱۰","سه‌شنبه ۱۰ آذر","سه‌شنبه ۱۰ آذر ۱۴۰۵","۱۰ آذر · ۱ Dec",
             "۰۹/۱۰/۱۴۰۵","۰۹/۱۰","سه‌شنبه, آذر ۱۰","۱۰/۰۹/۱۴۰۵","۱۴۰۵-۰۹-۱۰","آذر ۱۰, ۱۴۰۵"])

        func persianDay(_ y: Int, _ m: Int, _ d: Int) -> CivilDay {
            CivilDay(CivilDay.calendar(.persian).date(from: DateComponents(year: y, month: m, day: d, hour: 12))!)
        }

        // 1404 official UT checks (including 30-day Safar Imam Reza and overlapping solar+lunar holidays).
        let n1404_2 = occasions(persianDay(1404, 1, 2)).filter(\.holiday)
        precondition(n1404_2.contains { $0.en.hasPrefix("Nowruz") && !$0.estimated } &&
                     n1404_2.contains { $0.en == "Martyrdom of Imam Ali" && !$0.estimated })
        let d1404_12 = occasions(persianDay(1404, 1, 12)).filter(\.holiday)
        precondition(d1404_12.contains { $0.en == "Islamic Republic Day" } &&
                     d1404_12.contains { $0.en.caseInsensitiveCompare("Eid al-Fitr Holiday") == .orderedSame })
        precondition(occasions(persianDay(1404, 6, 2)).contains { $0.en == "Martyrdom of Imam Reza" && $0.holiday && !$0.estimated })
        precondition(occasions(persianDay(1404, 12, 20)).contains { $0.en == "Martyrdom of Imam Ali" && $0.holiday && !$0.estimated })
        let d1404_29 = occasions(persianDay(1404, 12, 29)).filter(\.holiday)
        precondition(d1404_29.contains { $0.en == "Oil Nationalization Day" } && d1404_29.contains { $0.en == "Quds Day" })

        // 1405 official UT checks: fixed 01/02 label, added Quds Day 12/14, exact 29-day Safar Imam Reza, non-holiday observances.
        let d1405_1 = occasions(persianDay(1405, 1, 1)).filter(\.holiday)
        precondition(d1405_1.contains { $0.en.hasPrefix("Nowruz") } && d1405_1.contains { $0.en == "Eid al-Fitr" })
        let fitr2_1405 = occasions(persianDay(1405, 1, 2)).filter(\.holiday)
        precondition(fitr2_1405.contains { $0.en.hasPrefix("Nowruz") } &&
                     fitr2_1405.contains { $0.en.caseInsensitiveCompare("Eid al-Fitr Holiday") == .orderedSame } &&
                     fitr2_1405.allSatisfy { !$0.estimated })
        let d1405_3_14 = occasions(persianDay(1405, 3, 14)).filter(\.holiday)
        precondition(d1405_3_14.contains { $0.en == "Death of Ayatollah Khomeini" } && d1405_3_14.contains { $0.en == "Eid al-Ghadir" })
        precondition(occasions(persianDay(1405, 5, 22)).contains { $0.en == "Martyrdom of Imam Reza" && $0.holiday && !$0.estimated })
        let d1405_9_9 = occasions(persianDay(1405, 9, 9))
        precondition(d1405_9_9.contains { $0.category == .religious && !$0.holiday } &&
                     d1405_9_9.contains { $0.en == "Persian Gulf Islands Day" && !$0.holiday })
        precondition(!occasions(persianDay(1405, 9, 30)).contains { $0.holiday })
        precondition(occasions(persianDay(1405, 12, 14)).contains { $0.en == "Quds Day" && $0.holiday && !$0.estimated })
        precondition(occasions(persianDay(1405, 12, 19)).contains { $0.en == "Eid al-Fitr" && $0.holiday && !$0.estimated })
        precondition(occasions(persianDay(1405, 12, 20)).contains { $0.en.caseInsensitiveCompare("Eid al-Fitr Holiday") == .orderedSame && $0.holiday && !$0.estimated })

        // 1406 official UT checks (verified against Calendar-1406-Edited.pdf).
        let expected1406: [(Int, Int, String)] = [
            (1, 1, "Nowruz"), (1, 4, "Nowruz"), (1, 12, "Islamic Republic Day"), (1, 13, "Nature Day"),
            (1, 14, "Martyrdom of Imam Jafar al-Sadiq"), (2, 27, "Eid al-Adha"), (3, 4, "Eid al-Ghadir"),
            (3, 14, "Death of Ayatollah Khomeini"), (3, 15, "15 Khordad"),
            (3, 24, "Tasua"), (3, 25, "Ashura"), (5, 3, "Arbaeen"),
            (5, 11, "Death of the Prophet"), (5, 12, "Martyrdom of Imam Reza"),
            (5, 20, "Martyrdom of Imam Hasan al-Askari"), (5, 29, "Birth of the Prophet"),
            (8, 11, "Martyrdom of Fatima"), (9, 21, "Birth of Imam Ali"),
            (10, 5, "Mab"), (10, 23, "Birth of Imam Mahdi"), (11, 22, "Revolution Day"),
            (11, 28, "Martyrdom of Imam Ali"), (12, 6, "Quds Day"),
            (12, 8, "Eid al-Fitr"), (12, 9, "Eid al-Fitr"), (12, 29, "Oil Nationalization Day")
        ]
        for (m, d, prefix) in expected1406 {
            let list = occasions(persianDay(1406, m, d))
            precondition(list.contains { $0.en.hasPrefix(prefix) && $0.holiday && !$0.estimated },
                         "Missing official 1406 holiday \(prefix) on 1406/\(m)/\(d)")
        }

        // Imported non-holiday observances across all 4 categories + dynamic Chaharshanbe Suri.
        precondition(occasions(persianDay(1405, 9, 16)).contains { $0.category == .cultural && !$0.holiday && $0.fa.contains("دانشجو") })
        precondition(occasions(persianDay(1405, 7, 16)).contains { $0.category == .cultural && $0.fa.contains("مهرگان") })
        precondition(occasions(persianDay(1405, 11, 10)).contains { $0.category == .cultural && $0.fa.contains("سَدَه") })
        precondition(occasions(persianDay(1405, 12, 25)).contains { $0.category == .cultural && $0.fa.contains("چهارشنبه") })
        precondition(!occasions(persianDay(1405, 12, 26)).contains { $0.fa.contains("چهارشنبه") })
        precondition(occasions(CivilDay(2026, 5, 1)).contains { $0.category == .international && !$0.holiday })
        precondition(occasions(persianDay(1405, 6, 4)).contains { $0.category == .professions && !$0.holiday })

        // Future and historical fallback years: fixed solar confirmed, lunar estimated via .islamicCivil, merged on overlap.
        for py in [1403, 1407, 1408, 1430, 1460] {
            precondition(occasions(persianDay(py, 1, 1)).contains { $0.en.hasPrefix("Nowruz") && $0.holiday && !$0.estimated }, "\(py) Nowruz")
            precondition(occasions(persianDay(py, 9, 30)).contains { $0.en == "Yalda Night" && !$0.holiday && !$0.estimated }, "\(py) Yalda")
            precondition(occasions(persianDay(py, 12, 29)).contains { $0.en == "Oil Nationalization Day" && $0.holiday && !$0.estimated }, "\(py) Oil Day")
        }
        let overlap1407 = occasions(persianDay(1407, 3, 14))
        precondition(overlap1407.contains { $0.en == "Death of Ayatollah Khomeini" && $0.holiday && !$0.estimated })
        precondition(overlap1407.contains { $0.en == "Ashura" && $0.holiday && $0.estimated })
        precondition(occasions(persianDay(1430, 3, 19)).contains { $0.en == "Quds Day" && $0.holiday && $0.estimated })
        precondition(occasions(persianDay(1430, 6, 4)).contains { $0.en == "Eid al-Ghadir" && $0.holiday && $0.estimated })
        precondition(occasions(persianDay(1430, 8, 13)).contains { $0.en == "Martyrdom of Imam Reza" && $0.holiday && $0.estimated })
        precondition(occasions(persianDay(1403, 1, 22)).contains { $0.en == "Eid al-Fitr" && $0.holiday && $0.estimated })
        print("36,526 civil dates matched; reference grid, official 1404–1406 & all-year holiday checks passed.")
    }
}
