import SwiftUI

struct PassedDayStrikeShape: Shape {
    func path(in rect: CGRect) -> Path {
        var path = Path()
        let start = CGPoint(x: rect.minX + rect.width * 0.05, y: rect.maxY - rect.height * 0.14)
        let end = CGPoint(x: rect.maxX - rect.width * 0.05, y: rect.minY + rect.height * 0.16)
        let control = CGPoint(x: rect.midX - rect.width * 0.08, y: rect.midY - rect.height * 0.12)
        path.move(to: start)
        path.addQuadCurve(to: end, control: control)
        return path
    }
}
