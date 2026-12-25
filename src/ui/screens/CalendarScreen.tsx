import { useState } from "preact/hooks";
import {
  entriesMapSignal,
  evaluationSignal,
  getLocalTodayISO,
  selectedDateSignal,
} from "../../app/state";
import {
  addDays,
  compareISODate,
  getDaysInMonth,
  isoToDayIndex,
  parseISODate,
} from "../../core/date";
import { deriveMucusCategory } from "../../core/sensiplan/mucus";
import { BleedingIntensity, ISODate } from "../../core/types";
import { IconChevronLeft, IconChevronRight } from "../components/Icons";
import { formatMonthYearTR } from "../phaseSchedule";

const WEEKDAYS = ["Pt", "Sa", "Ça", "Pe", "Cu", "Ct", "Pz"];

interface CalendarScreenProps {
  readonly onOpenDayEditor: (date: ISODate) => void;
}

export function CalendarScreen({ onOpenDayEditor }: CalendarScreenProps) {
  const selectedDate = selectedDateSignal.value;
  const entriesMap = entriesMapSignal.value;
  const evaluation = evaluationSignal.value;
  const realToday = getLocalTodayISO();
  const todayYear = Number(realToday.slice(0, 4));
  const todayMonth = Number(realToday.slice(5, 7));

  const currentYear = Number(selectedDate.slice(0, 4));
  const currentMonth = Number(selectedDate.slice(5, 7));

  const [viewYear, setViewYear] = useState<number>(currentYear);
  const [viewMonth, setViewMonth] = useState<number>(currentMonth);

  const isViewingTodayMonth = viewYear === todayYear && viewMonth === todayMonth;

  const handleJumpToday = () => {
    setViewYear(todayYear);
    setViewMonth(todayMonth);
    selectedDateSignal.value = realToday;
  };

  const handlePrevMonth = () => {
    if (viewMonth === 1) {
      setViewYear(viewYear - 1);
      setViewMonth(12);
    } else {
      setViewMonth(viewMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear(viewYear + 1);
      setViewMonth(1);
    } else {
      setViewMonth(viewMonth + 1);
    }
  };

  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const monthStartISO = parseISODate(
    `${viewYear}-${String(viewMonth).padStart(2, "0")}-01`,
  );
  const firstDayIdx = isoToDayIndex(monthStartISO);
  const startDayOfWeek = (((firstDayIdx + 3) % 7) + 7) % 7;

  const calendarCells: {
    date: ISODate;
    dayNumber: number;
    isCurrentMonth: boolean;
  }[] = [];

  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    const trailingDate = addDays(monthStartISO, -i - 1);
    const dayNumber = Number(trailingDate.slice(8, 10));
    calendarCells.push({
      date: trailingDate,
      dayNumber,
      isCurrentMonth: false,
    });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dStr = String(d).padStart(2, "0");
    const mStr = String(viewMonth).padStart(2, "0");
    const date = parseISODate(`${viewYear}-${mStr}-${dStr}`);
    calendarCells.push({ date, dayNumber: d, isCurrentMonth: true });
  }

  const remaining = (7 - (calendarCells.length % 7)) % 7;
  const lastCurrentDate = calendarCells[calendarCells.length - 1]!.date;
  for (let i = 1; i <= remaining; i++) {
    const leadingDate = addDays(lastCurrentDate, i);
    const dayNumber = Number(leadingDate.slice(8, 10));
    calendarCells.push({ date: leadingDate, dayNumber, isCurrentMonth: false });
  }

  const pred = evaluation.prediction;
  const infertileStartDate =
    evaluation.sensiplan?.doubleCheck.infertilePhaseStartDate;
  const infertileEndDate = pred
    ? addDays(pred.nextPeriodStartDate, -1)
    : undefined;

  return (
    <div className="screen-wrap">
      {/* Month Navigation */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "16px",
        }}
      >
        <button
          type="button"
          onClick={handlePrevMonth}
          aria-label="Önceki Ay"
          className="icon-btn"
        >
          <IconChevronLeft size={20} />
        </button>

        <div style={{ textAlign: "center" }}>
          <h1
            style={{
              fontSize: "18px",
              fontWeight: "800",
              color: "var(--text-primary)",
              letterSpacing: "-0.01em",
            }}
          >
            {formatMonthYearTR(viewYear, viewMonth)}
          </h1>
          {!isViewingTodayMonth && (
            <button
              type="button"
              onClick={handleJumpToday}
              style={{
                background: "none",
                border: "none",
                color: "var(--accent-primary)",
                fontSize: "11.5px",
                fontWeight: "700",
                cursor: "pointer",
                marginTop: "2px",
              }}
            >
              Bugüne dön
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleNextMonth}
          aria-label="Sonraki Ay"
          className="icon-btn"
        >
          <IconChevronRight size={20} />
        </button>
      </div>

      {/* Calendar Card */}
      <div className="surface-card" style={{ padding: "12px" }}>
        {/* Weekday Headers */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(7, 1fr)",
            textAlign: "center",
            marginBottom: "6px",
            fontSize: "11.5px",
            fontWeight: "600",
            color: "var(--text-muted)",
          }}
        >
          {WEEKDAYS.map((w) => (
            <div key={w} style={{ padding: "4px 0" }}>
              {w}
            </div>
          ))}
        </div>

        {/* Days Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(7, 1fr)",
            gap: "5px",
          }}
        >
          {calendarCells.map((cell) => {
            const entry = entriesMap.get(cell.date);
            const isSelected = cell.date === selectedDate;
            const isToday = cell.date === realToday;

            const isBleeding =
              entry?.bleeding &&
              entry.bleeding !== ("none" as BleedingIntensity);

            const isPredictedPeriod =
              pred &&
              compareISODate(cell.date, pred.windowStartDate) >= 0 &&
              compareISODate(cell.date, pred.windowEndDate) <= 0;

            const isConfirmedInfertile = Boolean(
              infertileStartDate &&
                infertileEndDate &&
                compareISODate(cell.date, infertileStartDate) >= 0 &&
                compareISODate(cell.date, infertileEndDate) <= 0,
            );

            const isOvulationDay = pred?.estimatedOvulationDate === cell.date;
            const mucusCat = entry?.mucus
              ? deriveMucusCategory(
                  entry.mucus.sensation,
                  entry.mucus.appearance,
                )
              : undefined;
            const hasFertileMucus = mucusCat === "S" || mucusCat === "S_plus";
            const hasSymptomOrNote = Boolean(
              (entry?.symptoms && entry.symptoms.length > 0) ||
                (entry?.note && entry.note.trim().length > 0),
            );

            let cellBg = "transparent";
            let cellBorder = "1px solid transparent";
            let textColor = cell.isCurrentMonth
              ? "var(--text-primary)"
              : "var(--text-muted)";

            if (isBleeding) {
              cellBg = "var(--accent-surface)";
              cellBorder = "1px solid rgba(224, 109, 122, 0.5)";
              textColor = "var(--accent-primary)";
            } else if (isPredictedPeriod) {
              cellBg = "rgba(224, 109, 122, 0.08)";
              cellBorder = "1px dashed var(--accent-primary)";
            } else if (isConfirmedInfertile) {
              cellBg = "var(--fertile-surface)";
              cellBorder = "1px solid rgba(78, 184, 137, 0.4)";
            } else if (cell.isCurrentMonth) {
              cellBg = "var(--bg-elevated)";
            }

            if (isToday && !isSelected) {
              cellBorder = "1.5px solid var(--accent-primary)";
            }

            if (isSelected) {
              cellBorder = "2px solid var(--text-primary)";
            }

            return (
              <button
                key={cell.date}
                type="button"
                aria-label={`${cell.date}${isToday ? " (Bugün)" : ""}`}
                onClick={() => {
                  selectedDateSignal.value = cell.date;
                  onOpenDayEditor(cell.date);
                }}
                style={{
                  aspectRatio: "1",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: cellBg,
                  border: cellBorder,
                  borderRadius: "var(--radius-sm)",
                  color: textColor,
                  opacity: cell.isCurrentMonth ? 1 : 0.45,
                  cursor: "pointer",
                  position: "relative",
                  padding: "2px",
                  transition: "transform 0.1s ease, border-color 0.15s ease",
                }}
              >
                <span
                  style={{
                    fontSize: "13px",
                    fontWeight: isToday || isBleeding ? "700" : "500",
                  }}
                >
                  {cell.dayNumber}
                </span>

                {/* Indicator dots */}
                <div
                  style={{
                    display: "flex",
                    gap: "2.5px",
                    marginTop: "3px",
                    height: "4px",
                  }}
                >
                  {entry?.bbt && (
                    <span
                      style={{
                        width: "4px",
                        height: "4px",
                        borderRadius: "50%",
                        backgroundColor: "var(--fertile-color)",
                      }}
                    />
                  )}
                  {hasFertileMucus && (
                    <span
                      style={{
                        width: "4px",
                        height: "4px",
                        borderRadius: "50%",
                        backgroundColor: "var(--ovulation-color)",
                      }}
                    />
                  )}
                  {isOvulationDay && (
                    <span
                      style={{
                        width: "4px",
                        height: "4px",
                        borderRadius: "50%",
                        backgroundColor: "#5ea2ef",
                      }}
                    />
                  )}
                  {hasSymptomOrNote && (
                    <span
                      style={{
                        width: "4px",
                        height: "4px",
                        borderRadius: "50%",
                        backgroundColor: "var(--text-secondary)",
                      }}
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div
        className="surface-card"
        style={{
          marginTop: "14px",
          padding: "12px 14px",
          display: "grid",
          gridTemplateColumns: "repeat(2, 1fr)",
          gap: "10px 12px",
          fontSize: "12px",
          color: "var(--text-secondary)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span
            style={{
              width: "12px",
              height: "12px",
              backgroundColor: "var(--accent-surface)",
              border: "1px solid var(--accent-primary)",
              borderRadius: "3px",
              flexShrink: 0,
            }}
          />
          <span>Adet günü</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span
            style={{
              width: "12px",
              height: "12px",
              backgroundColor: "rgba(224, 109, 122, 0.08)",
              border: "1px dashed var(--accent-primary)",
              borderRadius: "3px",
              flexShrink: 0,
            }}
          />
          <span>Tahmini adet</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span
            style={{
              width: "12px",
              height: "12px",
              backgroundColor: "var(--fertile-surface)",
              border: "1px solid rgba(78, 184, 137, 0.45)",
              borderRadius: "3px",
              flexShrink: 0,
            }}
          />
          <span>Sensiplan Kısır Dönem</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span
            style={{
              width: "7px",
              height: "7px",
              backgroundColor: "var(--fertile-color)",
              borderRadius: "50%",
              flexShrink: 0,
              margin: "0 2.5px",
            }}
          />
          <span>BBT ölçümü</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span
            style={{
              width: "7px",
              height: "7px",
              backgroundColor: "var(--ovulation-color)",
              borderRadius: "50%",
              flexShrink: 0,
              margin: "0 2.5px",
            }}
          />
          <span>Doğurgan mukus</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span
            style={{
              width: "7px",
              height: "7px",
              backgroundColor: "#5ea2ef",
              borderRadius: "50%",
              flexShrink: 0,
              margin: "0 2.5px",
            }}
          />
          <span>Tahmini ovülasyon</span>
        </div>
      </div>

      <p
        style={{
          marginTop: "12px",
          textAlign: "center",
          fontSize: "12px",
          color: "var(--text-muted)",
        }}
      >
        Kayıt eklemek veya düzenlemek için bir güne dokunun.
      </p>
    </div>
  );
}
