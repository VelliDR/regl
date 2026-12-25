import { useEffect, useState } from "preact/hooks";
import {
  entriesSignal,
  evaluationSignal,
  getLocalTodayISO,
} from "../../app/state";
import { addDays, compareISODate, daysBetween } from "../../core/date";
import { evaluateCycleState, getCycleEntries } from "../../core/evaluate";
import { deriveMucusCategory } from "../../core/sensiplan/mucus";
import { DayEntry, ISODate } from "../../core/types";
import {
  IconDroplet,
  IconLayers,
  IconLeaf,
  IconMucus,
  IconShield,
  IconThermometer,
  IconTrend,
  IconX,
} from "../components/Icons";
import { MultiCycleOverlayChart } from "../components/charts/MultiCycleOverlayChart";
import { formatISODateTR } from "../phaseSchedule";
import { STRINGS } from "../strings.tr";

export function ChartScreen() {
  const evaluation = evaluationSignal.value;
  const allEntries = entriesSignal.value;

  const cycles = evaluation.activeCycle
    ? [...evaluation.completedCycles, evaluation.activeCycle]
    : evaluation.completedCycles;

  const [selectedCycleId, setSelectedCycleId] = useState<number | undefined>(
    evaluation.activeCycle?.id ?? cycles[cycles.length - 1]?.id,
  );
  const [viewMode, setViewMode] = useState<"single" | "overlay">("single");
  const [selectedPointDate, setSelectedPointDate] = useState<ISODate | null>(
    null,
  );

  useEffect(() => {
    if (
      cycles.length > 0 &&
      (selectedCycleId === undefined ||
        !cycles.some((c) => c.id === selectedCycleId))
    ) {
      setSelectedCycleId(
        evaluation.activeCycle?.id ?? cycles[cycles.length - 1]?.id,
      );
    }
  }, [cycles, selectedCycleId, evaluation.activeCycle?.id]);

  const activeCycle =
    cycles.find((c) => c.id === selectedCycleId) ??
    evaluation.activeCycle ??
    cycles[cycles.length - 1];

  if (!activeCycle) {
    return (
      <div className="screen-wrap">
        <div
          className="surface-card"
          style={{
            padding: "36px 20px",
            textAlign: "center",
            color: "var(--text-muted)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "10px",
          }}
        >
          <IconTrend size={28} color="var(--text-muted)" />
          <p style={{ fontSize: "14px", color: "var(--text-secondary)" }}>
            Henüz grafik oluşturulacak bir döngü kaydı yok.
          </p>
        </div>
      </div>
    );
  }

  const cycleStartDate = activeCycle.startDate;
  const thisCycleEntries = getCycleEntries(allEntries, activeCycle);
  const lastCycleEntryDate =
    thisCycleEntries[thisCycleEntries.length - 1]?.date ?? cycleStartDate;

  const defaultActiveEnd = addDays(cycleStartDate, 35);
  const cycleEndDate =
    activeCycle.endDate ??
    (compareISODate(lastCycleEntryDate, defaultActiveEnd) > 0
      ? lastCycleEntryDate
      : defaultActiveEnd);
  const totalDays = Math.min(
    90,
    Math.max(15, daysBetween(cycleStartDate, cycleEndDate) + 1),
  );

  const cycleDays: {
    dayIndex: number;
    date: ISODate;
    entry?: DayEntry | undefined;
  }[] = [];
  const entriesMap = new Map<ISODate, DayEntry>();
  for (const e of allEntries) {
    entriesMap.set(e.date, e);
  }

  for (let d = 0; d < totalDays; d++) {
    const curDate = addDays(cycleStartDate, d);
    cycleDays.push({
      dayIndex: d + 1,
      date: curDate,
      entry: entriesMap.get(curDate),
    });
  }

  const realToday = getLocalTodayISO();
  const evalAnchorDate =
    activeCycle.endDate ??
    (compareISODate(realToday, lastCycleEntryDate) >= 0
      ? realToday
      : lastCycleEntryDate);
  const safeAnchor =
    compareISODate(evalAnchorDate, cycleStartDate) >= 0
      ? evalAnchorDate
      : cycleStartDate;

  const cycleEval = evaluateCycleState(allEntries, safeAnchor, {
    trackingMode: "symptothermal",
  });
  const sensi = cycleEval.sensiplan;

  const chartWidth = Math.max(500, totalDays * 28 + 70);
  const chartHeight = 260;
  const paddingLeft = 56;
  const paddingRight = 20;
  const paddingTop = 25;
  const paddingBottom = 65;

  const graphWidth = chartWidth - paddingLeft - paddingRight;
  const graphHeight = chartHeight - paddingTop - paddingBottom;

  const rawPoints: {
    temp: number;
    date: ISODate;
    excluded: boolean;
    dayIdx: number;
  }[] = [];
  for (const cd of cycleDays) {
    if (cd.entry?.bbt) {
      rawPoints.push({
        temp: cd.entry.bbt.value,
        date: cd.date,
        excluded: cd.entry.bbt.excluded ?? false,
        dayIdx: cd.dayIndex,
      });
    }
  }

  const rawTemps = rawPoints.map((p) => p.temp);
  const minTemp =
    rawTemps.length > 0
      ? Math.min(3600, Math.floor((Math.min(...rawTemps) - 10) / 20) * 20)
      : 3600;
  const maxTemp =
    rawTemps.length > 0
      ? Math.max(3740, Math.ceil((Math.max(...rawTemps) + 10) / 20) * 20)
      : 3740;

  const tempTicks: number[] = [];
  for (let t = minTemp + 20; t <= maxTemp - 20; t += 20) {
    tempTicks.push(t);
  }

  const getYForTemp = (temp: number) => {
    const clamped = Math.max(minTemp, Math.min(maxTemp, temp));
    const ratio = (clamped - minTemp) / (maxTemp - minTemp);
    return paddingTop + graphHeight - ratio * graphHeight;
  };

  const getXForDayIndex = (dayIdx: number) => {
    return paddingLeft + ((dayIdx - 1) / (totalDays - 1)) * graphWidth;
  };

  const points = rawPoints.map((p) => ({
    ...p,
    x: getXForDayIndex(p.dayIdx),
    y: getYForTemp(p.temp),
  }));

  const pathD = points
    .filter((p) => !p.excluded)
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
    .join(" ");

  const coverlineY = sensi?.temperature.coverline
    ? getYForTemp(sensi.temperature.coverline)
    : undefined;

  return (
    <div
      className="screen-wrap"
      style={{ maxWidth: "600px" }}
    >
      {/* Header & Cycle Selector */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "10px",
          marginBottom: "14px",
          flexWrap: "wrap",
        }}
      >
        <h1 className="page-title">
          <IconTrend size={21} color="var(--accent-primary)" />
          <span>Sıcaklık ve Mukus Grafiği</span>
        </h1>
        {viewMode === "single" && cycles.length > 1 && (
          <select
            aria-label="Döngü seçin"
            value={selectedCycleId}
            onChange={(e) =>
              setSelectedCycleId(Number((e.target as HTMLSelectElement).value))
            }
            className="field-select"
          >
            {cycles.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id}. Döngü ({formatISODateTR(c.startDate)})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Segmented View Mode Toggle */}
      <div className="segmented-control" style={{ marginBottom: "16px" }}>
        <button
          type="button"
          onClick={() => setViewMode("single")}
          className={`segmented-btn ${viewMode === "single" ? "active" : ""}`}
        >
          <IconTrend size={15} />
          <span>Tek Döngü</span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode("overlay")}
          className={`segmented-btn ${viewMode === "overlay" ? "active" : ""}`}
        >
          <IconLayers size={15} />
          <span>Karşılaştırma</span>
        </button>
      </div>

      {viewMode === "overlay" ? (
        <section className="surface-card">
          <h2
            style={{
              fontSize: "15px",
              fontWeight: "700",
              color: "var(--text-primary)",
              marginBottom: "4px",
            }}
          >
            Son Döngüler
          </h2>
          <p
            style={{
              fontSize: "12.5px",
              color: "var(--text-muted)",
              marginBottom: "14px",
            }}
          >
            Son 4 döngünün sıcaklık eğrilerini aynı eksende karşılaştırın.
          </p>
          <MultiCycleOverlayChart cycles={cycles} entries={allEntries} />
        </section>
      ) : (
        <>
          {/* Sensiplan Status Card */}
          {sensi && (
            <section
              className="surface-card"
              style={{
                padding: "14px 16px",
                borderColor:
                  sensi.overallFertilityState === "infertile"
                    ? "rgba(78, 184, 137, 0.45)"
                    : "rgba(224, 109, 122, 0.4)",
                marginBottom: "14px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  marginBottom: "6px",
                }}
              >
                {sensi.overallFertilityState === "infertile" ? (
                  <IconShield size={18} color="var(--fertile-color)" />
                ) : (
                  <IconLeaf size={18} color="var(--accent-primary)" />
                )}
                <strong
                  style={{ fontSize: "14px", color: "var(--text-primary)" }}
                >
                  {sensi.doubleCheck.isPostOvulatoryInfertile
                    ? "Luteal Kısır Dönem (Ovülasyon doğrulandı)"
                    : sensi.preOvulatory.isPreOvulatoryInfertile
                      ? "Ovülasyon Öncesi Kısır Dönem"
                      : "Doğurgan Dönem"}
                </strong>
              </div>
              <p
                style={{
                  fontSize: "12.5px",
                  color: "var(--text-secondary)",
                  lineHeight: "1.5",
                }}
              >
                {sensi.activeRuleExplanation}
              </p>
            </section>
          )}

          {/* Horizontal Scroll Container for BBT SVG */}
          <div
            className="surface-card"
            style={{
              padding: "12px 8px",
              overflowX: "auto",
              WebkitOverflowScrolling: "touch",
            }}
          >
            <svg
              width={chartWidth}
              height={chartHeight}
              style={{ display: "block" }}
            >
              {tempTicks.map((t) => {
                const y = getYForTemp(t);
                return (
                  <g key={t}>
                    <line
                      x1={paddingLeft}
                      y1={y}
                      x2={chartWidth - paddingRight}
                      y2={y}
                      stroke="var(--border-subtle)"
                      strokeWidth="1"
                      strokeDasharray="2 2"
                    />
                    <text
                      x={paddingLeft - 8}
                      y={y + 4}
                      fill="var(--text-muted)"
                      fontSize="10"
                      textAnchor="end"
                    >
                      {(t / 100).toFixed(1)}
                    </text>
                  </g>
                );
              })}

              {coverlineY && (
                <g>
                  <line
                    x1={paddingLeft}
                    y1={coverlineY}
                    x2={chartWidth - paddingRight}
                    y2={coverlineY}
                    stroke="var(--accent-primary)"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                  />
                  <text
                    x={chartWidth - paddingRight}
                    y={coverlineY - 6}
                    fill="var(--accent-primary)"
                    fontSize="10"
                    fontWeight="700"
                    textAnchor="end"
                  >
                    Kaplama çizgisi (
                    {((sensi?.temperature.coverline ?? 0) / 100).toFixed(2)} °C)
                  </text>
                </g>
              )}

              {pathD && (
                <path
                  d={pathD}
                  fill="none"
                  stroke="#5ea2ef"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {points.map((p) => {
                const isHigh =
                  sensi?.temperature.highDates.includes(p.date) ?? false;
                const isSixLow =
                  sensi?.temperature.sixLowDates.includes(p.date) ?? false;
                const highIndex =
                  isHigh && sensi
                    ? sensi.temperature.highDates.indexOf(p.date) + 1
                    : undefined;

                const isSelectedPoint = selectedPointDate === p.date;

                return (
                  <g key={p.date}>
                    {isSelectedPoint && (
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r="9"
                        fill="var(--fertile-surface)"
                        stroke="var(--accent-primary)"
                        strokeWidth="1.5"
                      />
                    )}
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={p.excluded ? 3.5 : isSelectedPoint ? 6.5 : 5}
                      role="button"
                      tabIndex={0}
                      aria-label={`${p.date} BBT ${(p.temp / 100).toFixed(2)} °C`}
                      onClick={() =>
                        setSelectedPointDate((prev) =>
                          prev === p.date ? null : p.date,
                        )
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedPointDate((prev) =>
                            prev === p.date ? null : p.date,
                          );
                        }
                      }}
                      style={{ cursor: "pointer" }}
                      fill={
                        p.excluded
                          ? "none"
                          : isHigh
                            ? "var(--fertile-color)"
                            : "#5ea2ef"
                      }
                      stroke={
                        p.excluded
                          ? "var(--text-muted)"
                          : isSixLow
                            ? "#f4a261"
                            : "#ffffff"
                      }
                      strokeWidth={isSixLow ? "2" : "1.5"}
                      strokeDasharray={p.excluded ? "2 2" : undefined}
                    />
                    {p.excluded && (
                      <line
                        x1={p.x - 3}
                        y1={p.y - 3}
                        x2={p.x + 3}
                        y2={p.y + 3}
                        stroke="var(--accent-primary)"
                        strokeWidth="1.5"
                      />
                    )}
                    {highIndex && (
                      <text
                        x={p.x}
                        y={p.y - 10}
                        fill="var(--fertile-color)"
                        fontSize="11"
                        fontWeight="800"
                        textAnchor="middle"
                      >
                        {highIndex}
                      </text>
                    )}
                    {p.excluded && (
                      <text
                        x={p.x}
                        y={p.y - 8}
                        fill="var(--text-muted)"
                        fontSize="10"
                        textAnchor="middle"
                      >
                        ( )
                      </text>
                    )}
                  </g>
                );
              })}

              {cycleDays.map((cd) => {
                const x = getXForDayIndex(cd.dayIndex);
                const mucusCat = cd.entry?.mucus
                  ? deriveMucusCategory(
                      cd.entry.mucus.sensation,
                      cd.entry.mucus.appearance,
                    )
                  : undefined;

                const isPeak = sensi?.mucus.peakDayDate === cd.date;
                const isBleeding = cd.entry?.bleeding;

                return (
                  <g key={cd.dayIndex}>
                    <text
                      x={x}
                      y={chartHeight - 45}
                      fill="var(--text-secondary)"
                      fontSize="10"
                      fontWeight="600"
                      textAnchor="middle"
                    >
                      {cd.dayIndex}
                    </text>

                    {isBleeding && (
                      <rect
                        x={x - 4}
                        y={chartHeight - 38}
                        width="8"
                        height="8"
                        rx="2"
                        fill="var(--accent-primary)"
                      />
                    )}

                    {mucusCat && (
                      <text
                        x={x}
                        y={chartHeight - 16}
                        fill={
                          isPeak ? "var(--fertile-color)" : "var(--text-muted)"
                        }
                        fontSize="10"
                        fontWeight={isPeak ? "800" : "500"}
                        textAnchor="middle"
                      >
                        {isPeak ? `${mucusCat}*` : mucusCat}
                      </text>
                    )}
                  </g>
                );
              })}

              <text
                x="8"
                y={chartHeight - 45}
                fill="var(--text-muted)"
                fontSize="9"
              >
                Gün
              </text>
              <text
                x="8"
                y={chartHeight - 31}
                fill="var(--accent-primary)"
                fontSize="9"
              >
                Kan
              </text>
              <text
                x="8"
                y={chartHeight - 16}
                fill="var(--text-muted)"
                fontSize="9"
              >
                Mukus
              </text>
            </svg>
          </div>

          {/* Interactive Point Inspector Card */}
          {(() => {
            if (!selectedPointDate) return null;
            const pt = points.find((item) => item.date === selectedPointDate);
            const ptEntry = entriesMap.get(selectedPointDate);
            if (!pt || !ptEntry?.bbt) return null;

            const mucusStr = ptEntry.mucus
              ? `${STRINGS.mucusSensation[ptEntry.mucus.sensation]} / ${STRINGS.mucusAppearance[ptEntry.mucus.appearance]}`
              : undefined;

            return (
              <div
                data-testid="bbt-point-inspector"
                className="surface-card"
                style={{
                  marginTop: "12px",
                  padding: "12px 14px",
                  borderColor: "var(--border-strong)",
                  fontSize: "12.5px",
                  color: "var(--text-primary)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "8px",
                  }}
                >
                  <strong>
                    {formatISODateTR(ptEntry.date, true)} · {pt.dayIdx}. Gün
                  </strong>
                  <button
                    type="button"
                    aria-label="Detayı Kapat"
                    onClick={() => setSelectedPointDate(null)}
                    className="icon-btn"
                    style={{
                      width: "28px",
                      height: "28px",
                      color: "var(--text-muted)",
                    }}
                  >
                    <IconX size={14} />
                  </button>
                </div>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "12px",
                    color: "var(--text-secondary)",
                  }}
                >
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                    }}
                  >
                    <IconThermometer size={14} color="var(--fertile-color)" />
                    <strong style={{ color: "var(--text-primary)" }}>
                      {(ptEntry.bbt.value / 100).toFixed(2)} °C
                    </strong>
                    {ptEntry.bbt.time ? ` (${ptEntry.bbt.time})` : ""}
                    {ptEntry.bbt.excluded ? " · Hariç" : ""}
                  </span>
                  {ptEntry.bleeding && (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <IconDroplet size={14} color="var(--accent-primary)" />
                      {STRINGS.bleeding[ptEntry.bleeding]}
                    </span>
                  )}
                  {mucusStr && (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <IconMucus size={14} color="var(--fertile-color)" />
                      {mucusStr}
                    </span>
                  )}
                </div>
                {ptEntry.bbt.disturbances &&
                  ptEntry.bbt.disturbances.length > 0 && (
                    <p
                      style={{
                        marginTop: "6px",
                        fontSize: "12px",
                        color: "var(--text-muted)",
                      }}
                    >
                      Etken:{" "}
                      {ptEntry.bbt.disturbances
                        .map((d) => STRINGS.disturbances[d])
                        .join(", ")}
                    </p>
                  )}
                {ptEntry.note && (
                  <p
                    style={{
                      marginTop: "6px",
                      color: "var(--text-secondary)",
                      fontStyle: "italic",
                    }}
                  >
                    “{ptEntry.note}”
                  </p>
                )}
              </div>
            );
          })()}

          {/* Chart Legend */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "12px",
              marginTop: "14px",
              fontSize: "12px",
              color: "var(--text-secondary)",
              justifyContent: "center",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
              <span
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "50%",
                  backgroundColor: "#5ea2ef",
                }}
              />
              <span>BBT ölçümü</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
              <span
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "50%",
                  backgroundColor: "var(--fertile-color)",
                }}
              />
              <span>Yüksek ölçüm (1–3)</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
              <span
                style={{
                  borderTop: "2px dashed var(--accent-primary)",
                  width: "16px",
                  display: "inline-block",
                }}
              />
              <span>Kaplama çizgisi</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
              <span
                style={{ fontWeight: "800", color: "var(--fertile-color)" }}
              >
                *
              </span>
              <span>Mukus zirvesi</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
