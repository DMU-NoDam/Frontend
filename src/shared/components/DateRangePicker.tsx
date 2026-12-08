import { useState } from 'react'
import {
  toDateStr, getDaysInMonth, getFirstDayOfWeek, formatDateDisplay, resolveDateRange,
} from '@/shared/lib/date-range'
import './DateRangePicker.css'

type Props = {
  startDate: string
  endDate: string
  onChange: (startDate: string, endDate: string) => void
}

const WEEK_DAYS = ['월', '화', '수', '목', '금', '토', '일']
const MONTH_NAMES = [
  '1월', '2월', '3월', '4월', '5월', '6월',
  '7월', '8월', '9월', '10월', '11월', '12월',
]
type SelectionState = 'idle' | 'start-picked'

export function DateRangePicker({ startDate, endDate, onChange }: Props) {
  const today = new Date()
  const [viewYear, setViewYear] = useState(today.getFullYear())
  const [viewMonth, setViewMonth] = useState(today.getMonth())
  const [selection, setSelection] = useState<SelectionState>('idle')
  const [pendingStart, setPendingStart] = useState<string>('')

  const daysInMonth = getDaysInMonth(viewYear, viewMonth)
  const firstDayOfWeek = getFirstDayOfWeek(viewYear, viewMonth)

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear((y) => y - 1) }
    else { setViewMonth((m) => m - 1) }
  }

  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear((y) => y + 1) }
    else { setViewMonth((m) => m + 1) }
  }

  const todayStr = toDateStr(today.getFullYear(), today.getMonth(), today.getDate())

  const isPast = (day: number) => toDateStr(viewYear, viewMonth, day) < todayStr

  const handleDayClick = (day: number) => {
    if (isPast(day)) return
    const dateStr = toDateStr(viewYear, viewMonth, day)

    if (selection === 'idle') {
      setPendingStart(dateStr)
      setSelection('start-picked')
      onChange(dateStr, '')
    } else {
      const [start, end] = resolveDateRange(pendingStart, dateStr)
      onChange(start, end)
      setSelection('idle')
      setPendingStart('')
    }
  }

  const getDateClass = (day: number): string => {
    const dateStr = toDateStr(viewYear, viewMonth, day)
    const effectiveStart = selection === 'start-picked' ? pendingStart : startDate
    const effectiveEnd = selection === 'start-picked' ? '' : endDate

    const classes: string[] = ['drp-day']

    if (dateStr < todayStr) {
      classes.push('drp-day--disabled')
      return classes.join(' ')
    }

    if (effectiveStart && !effectiveEnd && dateStr === effectiveStart) {
      classes.push('drp-day--start-only')
    } else {
      if (dateStr === effectiveStart) classes.push('drp-day--start')
      if (dateStr === effectiveEnd) classes.push('drp-day--end')
      if (effectiveStart && effectiveEnd && dateStr > effectiveStart && dateStr < effectiveEnd)
        classes.push('drp-day--range')
    }

    if (dateStr === todayStr && dateStr !== effectiveStart && dateStr !== effectiveEnd)
      classes.push('drp-day--today')

    return classes.join(' ')
  }

  const cells: (number | null)[] = [
    ...Array<null>(firstDayOfWeek).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]

  return (
    <div className="drp">
      <div className="drp-header">
        <div className="drp-nav-group">
          <button type="button" className="drp-nav" onClick={prevMonth} aria-label="이전 달">‹</button>
          <span className="drp-title">{viewYear}년 {MONTH_NAMES[viewMonth]}</span>
          <button type="button" className="drp-nav" onClick={nextMonth} aria-label="다음 달">›</button>
        </div>
        <span className="drp-hint">최대 7일 선택</span>
      </div>

      <div className="drp-weekdays" aria-hidden="true">
        {WEEK_DAYS.map((d) => (
          <span key={d} className="drp-weekday">{d}</span>
        ))}
      </div>

      <div className="drp-grid" role="grid" aria-label="날짜 선택">
        {cells.map((day, i) =>
          day === null ? (
            <span key={`empty-${i}`} className="drp-empty" aria-hidden="true" />
          ) : (
            <button
              key={day}
              type="button"
              role="gridcell"
              className={getDateClass(day)}
              onClick={() => handleDayClick(day)}
              aria-label={toDateStr(viewYear, viewMonth, day)}
              aria-pressed={
                toDateStr(viewYear, viewMonth, day) === startDate ||
                toDateStr(viewYear, viewMonth, day) === endDate
              }
            >
              {day}
            </button>
          ),
        )}
      </div>

      <div className="drp-dates">
        <div className={`drp-date-box${startDate ? ' drp-date-box--filled' : ''}`}>
          <span>{startDate ? formatDateDisplay(startDate) : '출발일'}</span>
        </div>
        <div className={`drp-date-box${endDate ? ' drp-date-box--filled' : ''}`}>
          <span>{endDate ? formatDateDisplay(endDate) : '도착일'}</span>
        </div>
      </div>
    </div>
  )
}
