import React, { useMemo, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type { DalAppState } from '../shared/dalTypes';
import {
  WIDGET_CATALOG,
  WIDGET_FAMILY_DIMENSIONS,
  type WidgetFamily,
} from '../shared/widgetCatalog';
import { resolveWidgetTheme } from '../shared/widgetTheme';
import { WidgetShell } from './WidgetPrimitives';
import { WidgetFace } from '../widgets/WidgetRenderer';

export const WidgetGallery: React.FC<{ state: DalAppState }> = ({ state }) => {
  const { snapshot, options, systemDark, layout } = state;
  const fa = snapshot.fa;
  const [familyFilter, setFamilyFilter] = useState<'all' | WidgetFamily>('all');
  const [now] = useState(() => new Date());

  const appTheme = resolveWidgetTheme(
    { ...options.widgetStyle, preset: 'system' },
    systemDark,
    options.countdownColor,
  );
  const widgetTheme = resolveWidgetTheme(snapshot.style, systemDark, options.countdownColor);

  const visibleWidgets = useMemo(
    () => (familyFilter === 'all' ? WIDGET_CATALOG : WIDGET_CATALOG.filter((w) => w.family === familyFilter)),
    [familyFilter],
  );

  const familyTabs: Array<{ id: 'all' | WidgetFamily; fa: string; en: string }> = [
    { id: 'all', fa: 'همه (۳۱)', en: 'All (31)' },
    { id: 'small', fa: 'کوچک (۱۶)', en: 'Small (16)' },
    { id: 'medium', fa: 'متوسط (۸)', en: 'Medium (8)' },
    { id: 'large', fa: 'بزرگ (۵)', en: 'Large (5)' },
    { id: 'extraLarge', fa: 'خیلی بزرگ (۲)', en: 'Extra Large (2)' },
  ];

  return (
    <div
      dir={fa ? 'rtl' : 'ltr'}
      style={{
        width: '100%',
        height: '100%',
        borderRadius: 16,
        background: appTheme.background,
        border: `1px solid ${appTheme.border}`,
        color: appTheme.textPrimary,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <div
        className="drag-region"
        style={{
          padding: '10px 16px',
          borderBottom: `1px solid ${appTheme.divider}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <div style={{ fontSize: 14, fontWeight: 700 }}>
            {fa ? 'گالری ۳۱ ویجت دسکتاپ ویندوز' : 'DalCalendar Desktop Widget Gallery (31 Widgets)'}
          </div>
          <div style={{ fontSize: 11, color: appTheme.textSecondary }}>
            {fa ? `${layout.length} ویجت روی دسکتاپ فعال است` : `${layout.length} widget(s) currently pinned to desktop`}
          </div>
        </div>
        <button
          onClick={() => void window.dal.closeSelf()}
          style={{
            width: 26,
            height: 26,
            borderRadius: 8,
            border: 'none',
            background: appTheme.pillFill,
            color: appTheme.textPrimary,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <X size={14} />
        </button>
      </div>

      <div style={{ display: 'flex', gap: 6, padding: '10px 16px', borderBottom: `1px solid ${appTheme.divider}` }}>
        {familyTabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setFamilyFilter(t.id)}
            style={{
              padding: '6px 12px',
              borderRadius: 9,
              border: 'none',
              background: familyFilter === t.id ? appTheme.accentBar : appTheme.pillFill,
              color: familyFilter === t.id ? '#fff' : appTheme.textPrimary,
              fontSize: 11.5,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {fa ? t.fa : t.en}
          </button>
        ))}
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: 16,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
          gap: 14,
          alignContent: 'start',
        }}
      >
        {visibleWidgets.map((w) => {
          const dims = WIDGET_FAMILY_DIMENSIONS[w.family];
          const previewScale = Math.min(230 / dims.width, 155 / dims.height);
          const placed = layout.filter((inst) => inst.kind === w.kind);

          return (
            <div
              key={w.kind}
              style={{
                borderRadius: 14,
                padding: 12,
                background: appTheme.cardFill,
                border: `1px solid ${appTheme.cardStroke}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div
                style={{
                  height: 165,
                  borderRadius: 12,
                  background: appTheme.pillFill,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: dims.width,
                    height: dims.height,
                    transform: `scale(${previewScale})`,
                    transformOrigin: 'center center',
                    pointerEvents: 'none',
                    flexShrink: 0,
                  }}
                >
                  <WidgetShell theme={widgetTheme} fa={fa} padding={w.kind === 'DalCalendarWidget11_TearOffPoster' ? 8 : 12}>
                    <WidgetFace kind={w.kind} state={state} now={now} />
                  </WidgetShell>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700 }}>
                    #{w.number} · {fa ? w.titleFa : w.titleEn}
                  </span>
                  <span style={{ fontSize: 10, color: appTheme.textSecondary }}>
                    {w.family}
                  </span>
                </div>
                <div style={{ fontSize: 10.5, color: appTheme.textSecondary, marginTop: 2, minHeight: 28 }}>
                  {fa ? w.descriptionFa : w.descriptionEn}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <button
                  onClick={() => void window.dal.pinWidget(w.kind)}
                  style={{
                    flex: 1,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                    padding: '7px 10px',
                    borderRadius: 9,
                    border: 'none',
                    background: appTheme.accentBar,
                    color: '#fff',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Plus size={13} />
                  {fa ? 'افزودن به دسکتاپ' : 'Pin to Desktop'}
                </button>
                {placed.length > 0 && (
                  <button
                    title={fa ? 'حذف آخرین نمونه' : 'Remove one instance'}
                    onClick={() => void window.dal.removeWidget(placed[placed.length - 1]!.instanceId)}
                    style={{
                      padding: '7px 9px',
                      borderRadius: 9,
                      border: 'none',
                      background: 'rgba(220, 38, 38, 0.14)',
                      color: '#EF4444',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <Trash2 size={12} />
                    {placed.length}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
