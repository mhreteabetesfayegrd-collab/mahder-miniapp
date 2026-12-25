import { useState } from 'react';
import { Calendar } from 'lucide-react';
import type { CalendarPreference, Language } from '../types/document';
import type { Translations } from '../lib/i18n';
import {
  ETH_MONTHS_AM,
  ETH_MONTHS_EN,
  daysInEthiopianMonth,
  ethiopianToIso,
  formatDualDate,
  getTodayIso,
  isoToEthiopian,
} from '../lib/ethiopianCalendar';

interface DualDateInputProps {
  idPrefix: string;
  label: string;
  valueIso?: string;
  language: Language;
  defaultCalendar: CalendarPreference;
  t: Translations;
  onChange: (iso?: string) => void;
}

export function DualDateInput({
  idPrefix,
  label,
  valueIso,
  language,
  defaultCalendar,
  t,
  onChange,
}: DualDateInputProps) {
  const [mode, setMode] = useState<CalendarPreference>(defaultCalendar);

  const ethMonths = language === 'am' ? ETH_MONTHS_AM : ETH_MONTHS_EN;
  const currentEth = valueIso ? isoToEthiopian(valueIso) : null;
  const todayEth = isoToEthiopian(getTodayIso()) ?? { year: 2019, month: 1, day: 1 };

  const yearStart = todayEth.year - 80;
  const yearEnd = todayEth.year + 25;
  const years: number[] = [];
  for (let y = yearEnd; y >= yearStart; y--) {
    years.push(y);
  }

  const maxDay = currentEth ? daysInEthiopianMonth(currentEth.year, currentEth.month) : 30;
  const days = Array.from({ length: maxDay }, (_, i) => i + 1);

  const dual = formatDualDate(valueIso, language, mode);

  const handleEthChange = (nextYear: number, nextMonth: number, nextDay: number) => {
    const safeDay = Math.min(nextDay, daysInEthiopianMonth(nextYear, nextMonth));
    onChange(ethiopianToIso(nextYear, nextMonth, safeDay));
  };

  return (
    <div className="field-group">
      <div className="dual-date-header">
        <span className="field-label">{label}</span>
        {valueIso ? (
          <button
            id={`${idPrefix}-clear`}
            type="button"
            className="text-btn"
            onClick={() => onChange(undefined)}
          >
            {t.clearDate}
          </button>
        ) : null}
      </div>

      {!valueIso ? (
        <button
          id={`${idPrefix}-add`}
          type="button"
          className="btn btn-secondary"
          style={{ justifyContent: 'flex-start', fontWeight: 500, color: 'var(--ink-secondary)' }}
          onClick={() => onChange(getTodayIso())}
        >
          <Calendar size={17} />
          <span>{t.addDate}</span>
        </button>
      ) : (
        <div className="dual-date-box">
          <div className="dual-date-header">
            <div className="segmented-control" role="tablist" aria-label={label}>
              <button
                id={`${idPrefix}-mode-eth`}
                type="button"
                role="tab"
                aria-selected={mode === 'ethiopian'}
                className={`segmented-btn ${mode === 'ethiopian' ? 'active' : ''}`}
                onClick={() => setMode('ethiopian')}
              >
                {t.ethiopianCal}
              </button>
              <button
                id={`${idPrefix}-mode-greg`}
                type="button"
                role="tab"
                aria-selected={mode === 'gregorian'}
                className={`segmented-btn ${mode === 'gregorian' ? 'active' : ''}`}
                onClick={() => setMode('gregorian')}
              >
                {t.gregorianCal}
              </button>
            </div>
          </div>

          {mode === 'ethiopian' && currentEth ? (
            <div className="eth-select-grid">
              <select
                id={`${idPrefix}-eth-day`}
                className="select-input"
                aria-label={`${label} ${t.day}`}
                value={currentEth.day}
                onChange={(e) =>
                  handleEthChange(currentEth.year, currentEth.month, Number(e.target.value))
                }
              >
                {days.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              <select
                id={`${idPrefix}-eth-month`}
                className="select-input"
                aria-label={`${label} ${t.month}`}
                value={currentEth.month}
                onChange={(e) =>
                  handleEthChange(currentEth.year, Number(e.target.value), currentEth.day)
                }
              >
                {ethMonths.map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>

              <select
                id={`${idPrefix}-eth-year`}
                className="select-input"
                aria-label={`${label} ${t.year}`}
                value={currentEth.year}
                onChange={(e) =>
                  handleEthChange(Number(e.target.value), currentEth.month, currentEth.day)
                }
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <input
              id={`${idPrefix}-greg`}
              type="date"
              className="text-input"
              aria-label={label}
              value={valueIso}
              onChange={(e) => {
                const next = e.target.value;
                onChange(next || undefined);
              }}
            />
          )}

          {dual && (
            <div className="dual-date-preview" id={`${idPrefix}-preview`}>
              {dual.primary} · {dual.secondary}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
