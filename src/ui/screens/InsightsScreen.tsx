import {
  entriesSignal,
  evaluationSignal,
  getLocalTodayISO,
  settingsSignal,
} from "../../app/state";
import { calculateMedian } from "../../core/cycles";
import { evaluateTemperatureShift } from "../../core/sensiplan/temperature";
import { deriveMucusCategory } from "../../core/sensiplan/mucus";
import { getCycleEntries } from "../../core/evaluate";
import {
  IconActivity,
  IconAlert,
  IconBarChart,
  IconCheckCircle,
  IconClock,
  IconDroplet,
  IconLeaf,
  IconPrinter,
  IconThermometer,
  IconTrend,
} from "../components/Icons";
import { BleedingFlowChart } from "../components/charts/BleedingFlowChart";
import { CycleTrendChart } from "../components/charts/CycleTrendChart";
import { PhaseDurationChart } from "../components/charts/PhaseDurationChart";
import { SymptomPhaseChart } from "../components/charts/SymptomPhaseChart";
import { ThermalShiftChart } from "../components/charts/ThermalShiftChart";
import { STRINGS } from "../strings.tr";

export function InsightsScreen() {
  const evaluation = evaluationSignal.value;
  const entries = entriesSignal.value;
  const settings = settingsSignal.value;

  const completedCycles = evaluation.completedCycles;
  const allCycles = evaluation.activeCycle
    ? [...completedCycles, evaluation.activeCycle]
    : completedCycles;

  const validLengths = completedCycles
    .filter((c) => c.length !== undefined && !c.isOutlier)
    .map((c) => c.length!);

  const medianLength = calculateMedian(validLengths);
  const avgLength =
    validLengths.length > 0
      ? (validLengths.reduce((a, b) => a + b, 0) / validLengths.length).toFixed(
          1,
        )
      : "—";

  const periodLengths = completedCycles
    .filter((c) => c.periodLength !== undefined)
    .map((c) => c.periodLength!);

  const avgPeriod =
    periodLengths.length > 0
      ? (
          periodLengths.reduce((a, b) => a + b, 0) / periodLengths.length
        ).toFixed(1)
      : "—";

  const symptomCounts = new Map<string, number>();
  for (const entry of entries) {
    if (entry.symptoms) {
      for (const s of entry.symptoms) {
        symptomCounts.set(s, (symptomCounts.get(s) ?? 0) + 1);
      }
    }
  }

  const topSymptoms = [...symptomCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  const isSympto = settings.trackingMode === "symptothermal";
  const sortedEntriesDesc = [...entries].sort((a, b) =>
    b.date.localeCompare(a.date),
  );
  const recentReportEntries = sortedEntriesDesc.slice(0, 30);

  return (
    <div className="screen-wrap">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "12px",
          marginBottom: "16px",
          flexWrap: "wrap",
        }}
      >
        <h1 className="page-title">
          <IconBarChart size={21} color="var(--accent-primary)" />
          <span>İstatistikler</span>
        </h1>
        <button
          type="button"
          className="no-print"
          onClick={() => {
            if (
              typeof window !== "undefined" &&
              typeof window.print === "function"
            ) {
              window.print();
            }
          }}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            padding: "8px 12px",
            backgroundColor: "var(--bg-surface)",
            color: "var(--text-primary)",
            border: "1px solid var(--border-strong)",
            borderRadius: "var(--radius-sm)",
            fontSize: "12px",
            fontWeight: "600",
            cursor: "pointer",
          }}
        >
          <IconPrinter size={15} />
          <span>Hekim Raporu / PDF</span>
        </button>
      </div>

      {/* 1. Overview Metric Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, 1fr)",
          gap: "10px",
          marginBottom: "14px",
        }}
      >
        <div className="surface-card">
          <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
            Ortalama Döngü
          </span>
          <p
            style={{
              fontSize: "26px",
              fontWeight: "800",
              color: "var(--accent-primary)",
              marginTop: "4px",
              letterSpacing: "-0.02em",
            }}
          >
            {avgLength}{" "}
            <span style={{ fontSize: "13px", fontWeight: "500" }}>gün</span>
          </p>
          <span style={{ fontSize: "11.5px", color: "var(--text-secondary)" }}>
            Medyan: {medianLength > 0 ? `${medianLength} gün` : "—"}
          </span>
        </div>

        <div className="surface-card">
          <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
            Ortalama Kanama
          </span>
          <p
            style={{
              fontSize: "26px",
              fontWeight: "800",
              color: "var(--text-primary)",
              marginTop: "4px",
              letterSpacing: "-0.02em",
            }}
          >
            {avgPeriod}{" "}
            <span style={{ fontSize: "13px", fontWeight: "500" }}>gün</span>
          </p>
          <span style={{ fontSize: "11.5px", color: "var(--text-secondary)" }}>
            {completedCycles.length} tamamlanan döngü
          </span>
        </div>
      </div>

      {/* 2. Cycle Regularity Card */}
      <section className="surface-card" style={{ marginBottom: "14px" }}>
        <h2
          className="section-heading"
          style={{ fontSize: "14px", marginBottom: "10px" }}
        >
          Döngü Düzenliliği
        </h2>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "8px",
            marginBottom: "8px",
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "4px 10px",
              borderRadius: "var(--radius-full)",
              fontSize: "12px",
              fontWeight: "700",
              backgroundColor:
                evaluation.prediction.regularity === "regular"
                  ? "var(--fertile-surface)"
                  : "var(--accent-surface)",
              color:
                evaluation.prediction.regularity === "regular"
                  ? "var(--fertile-color)"
                  : "var(--accent-primary)",
            }}
          >
            {evaluation.prediction.regularity === "regular" ? (
              <>
                <IconCheckCircle size={14} />
                Düzenli
              </>
            ) : evaluation.prediction.regularity === "irregular" ? (
              <>
                <IconAlert size={14} />
                Değişken
              </>
            ) : (
              <>
                <IconClock size={14} />
                Veri birikiyor
              </>
            )}
          </span>
          <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
            Sapma: ±{evaluation.prediction.standardDeviation} gün
          </span>
        </div>
        <p
          style={{
            fontSize: "12.5px",
            color: "var(--text-secondary)",
            lineHeight: "1.5",
          }}
        >
          Sapma ±1.5 günden küçük olduğunda döngüler düzenli kabul edilir ve
          tahmin aralığı daralır.
        </p>
      </section>

      {/* 3. Cycle Trend Chart */}
      <section className="surface-card" style={{ marginBottom: "14px" }}>
        <h2 className="section-heading" style={{ fontSize: "14px", marginBottom: "4px" }}>
          <IconTrend size={16} color="var(--accent-primary)" />
          <span>Döngü Süreleri</span>
        </h2>
        <p
          style={{
            fontSize: "12px",
            color: "var(--text-muted)",
            marginBottom: "14px",
          }}
        >
          Tamamlanan döngü süreleri ve 24–35 günlük normal aralık.
        </p>
        <CycleTrendChart
          cycles={completedCycles}
          medianLength={medianLength > 0 ? medianLength : 28}
        />
      </section>

      {/* 4. Bleeding Flow Distribution Chart */}
      <section className="surface-card" style={{ marginBottom: "14px" }}>
        <h2 className="section-heading" style={{ fontSize: "14px", marginBottom: "4px" }}>
          <IconDroplet size={16} color="var(--accent-primary)" />
          <span>Kanama Yoğunluğu (1–7. Günler)</span>
        </h2>
        <p
          style={{
            fontSize: "12px",
            color: "var(--text-muted)",
            marginBottom: "14px",
          }}
        >
          Adet başlangıcından itibaren günlere göre yoğunluk dağılımı.
        </p>
        <BleedingFlowChart cycles={allCycles} entries={entries} />
      </section>

      {/* 5. Phase Duration Chart */}
      {isSympto && (
        <section className="surface-card" style={{ marginBottom: "14px" }}>
          <h2 className="section-heading" style={{ fontSize: "14px", marginBottom: "4px" }}>
            <IconLeaf size={16} color="var(--fertile-color)" />
            <span>Foliküler ve Luteal Faz Süreleri</span>
          </h2>
          <p
            style={{
              fontSize: "12px",
              color: "var(--text-muted)",
              marginBottom: "14px",
            }}
          >
            Ovülasyon öncesi ve sonrası gün sayıları. Normal luteal faz 10–16
            gün sürer.
          </p>
          <PhaseDurationChart cycles={completedCycles} entries={entries} />
        </section>
      )}

      {/* 6. Thermal Shift Chart */}
      {isSympto && (
        <section className="surface-card" style={{ marginBottom: "14px" }}>
          <h2 className="section-heading" style={{ fontSize: "14px", marginBottom: "4px" }}>
            <IconThermometer size={16} color="var(--fertile-color)" />
            <span>Sıcaklık Artışı (ΔT)</span>
          </h2>
          <p
            style={{
              fontSize: "12px",
              color: "var(--text-muted)",
              marginBottom: "14px",
            }}
          >
            Ovülasyon öncesi ve sonrası ortalama bazal vücut ısısı farkı.
          </p>
          <ThermalShiftChart cycles={allCycles} entries={entries} />
        </section>
      )}

      {/* 7. Symptom Phase Distribution Chart */}
      <section className="surface-card" style={{ marginBottom: "14px" }}>
        <h2 className="section-heading" style={{ fontSize: "14px", marginBottom: "4px" }}>
          <IconActivity size={16} color="var(--accent-primary)" />
          <span>Belirti Dağılımı</span>
        </h2>
        <p
          style={{
            fontSize: "12px",
            color: "var(--text-muted)",
            marginBottom: "14px",
          }}
        >
          Belirtilerin adet, foliküler ve luteal dönemlere göre dağılımı.
        </p>
        <SymptomPhaseChart cycles={allCycles} entries={entries} />
      </section>

      {/* 8. Top Symptoms Chips */}
      {topSymptoms.length > 0 && (
        <section className="surface-card" style={{ marginBottom: "14px" }}>
          <h2
            style={{
              fontSize: "14px",
              fontWeight: "700",
              color: "var(--text-primary)",
              marginBottom: "12px",
            }}
          >
            En Sık Kaydedilen Belirtiler
          </h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {topSymptoms.map(([sym, count]) => (
              <span
                key={sym}
                style={{
                  padding: "6px 12px",
                  backgroundColor: "var(--bg-elevated)",
                  border: "1px solid var(--border-subtle)",
                  borderRadius: "var(--radius-full)",
                  fontSize: "12px",
                  color: "var(--text-primary)",
                }}
              >
                {STRINGS.symptoms[sym as keyof typeof STRINGS.symptoms] ?? sym}{" "}
                ({count})
              </span>
            ))}
          </div>
        </section>
      )}

      {/* 9. Printable Clinical Summary */}
      <section
        className="print-only"
        data-testid="physician-print-report"
        style={{
          marginTop: "20px",
          padding: "16px",
          border: "1px solid #d1d5db",
          borderRadius: "8px",
          fontSize: "11px",
          color: "#111827",
        }}
      >
        <h3 style={{ fontSize: "15px", fontWeight: "700", marginBottom: "4px" }}>
          Hekim Muayene Özeti — Döngü Raporu
        </h3>
        <p style={{ marginBottom: "12px", color: "#374151" }}>
          Rapor Tarihi: {getLocalTodayISO()} · Mod:{" "}
          {isSympto ? "Semptotermal (Sensiplan)" : "Temel"} · Amaç:{" "}
          {STRINGS.goals[settings.goal ?? "track_only"]}
        </p>

        {allCycles.length > 0 && (
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              marginBottom: "14px",
              fontSize: "10px",
            }}
          >
            <thead>
              <tr
                style={{
                  borderBottom: "1px solid #9ca3af",
                  textAlign: "left",
                }}
              >
                <th style={{ padding: "4px" }}>Döngü</th>
                <th style={{ padding: "4px" }}>Başlangıç</th>
                <th style={{ padding: "4px" }}>Bitiş</th>
                <th style={{ padding: "4px" }}>Süre</th>
                <th style={{ padding: "4px" }}>Kanama</th>
                <th style={{ padding: "4px" }}>BBT Artışı / Kaplama</th>
              </tr>
            </thead>
            <tbody>
              {allCycles.slice(-12).map((c) => {
                const cEntries = getCycleEntries(entries, c);
                const tempShift = evaluateTemperatureShift(cEntries);
                return (
                  <tr
                    key={c.id}
                    style={{ borderBottom: "1px solid #e5e7eb" }}
                  >
                    <td style={{ padding: "4px" }}>#{c.id}</td>
                    <td style={{ padding: "4px" }}>{c.startDate}</td>
                    <td style={{ padding: "4px" }}>{c.endDate ?? "Devam"}</td>
                    <td style={{ padding: "4px" }}>
                      {c.length !== undefined ? `${c.length} g` : "—"}
                    </td>
                    <td style={{ padding: "4px" }}>
                      {c.periodLength !== undefined
                        ? `${c.periodLength} g`
                        : "—"}
                    </td>
                    <td style={{ padding: "4px" }}>
                      {tempShift.isConfirmed && tempShift.coverline
                        ? `${tempShift.firstHighDayDate ?? "?"} (${(tempShift.coverline / 100).toFixed(2)} °C)`
                        : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        {recentReportEntries.length > 0 && (
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "10px",
            }}
          >
            <thead>
              <tr
                style={{
                  borderBottom: "1px solid #9ca3af",
                  textAlign: "left",
                }}
              >
                <th style={{ padding: "4px" }}>Tarih</th>
                <th style={{ padding: "4px" }}>Kanama</th>
                <th style={{ padding: "4px" }}>BBT</th>
                <th style={{ padding: "4px" }}>Mukus</th>
                <th style={{ padding: "4px" }}>Serviks</th>
                <th style={{ padding: "4px" }}>Belirtiler</th>
              </tr>
            </thead>
            <tbody>
              {recentReportEntries.map((e) => {
                const mCat = e.mucus
                  ? deriveMucusCategory(e.mucus.sensation, e.mucus.appearance)
                  : "—";
                const cParts = e.cervix
                  ? [
                      e.cervix.position
                        ? STRINGS.cervixPosition[e.cervix.position]
                        : "",
                      e.cervix.firmness
                        ? STRINGS.cervixFirmness[e.cervix.firmness]
                        : "",
                      e.cervix.opening
                        ? STRINGS.cervixOpening[e.cervix.opening]
                        : "",
                    ].filter(Boolean)
                  : [];
                return (
                  <tr
                    key={e.date}
                    style={{ borderBottom: "1px solid #e5e7eb" }}
                  >
                    <td style={{ padding: "4px" }}>{e.date}</td>
                    <td style={{ padding: "4px" }}>
                      {e.bleeding ? STRINGS.bleeding[e.bleeding] : "—"}
                    </td>
                    <td style={{ padding: "4px" }}>
                      {e.bbt
                        ? `${(e.bbt.value / 100).toFixed(2)} °C${e.bbt.excluded ? " (H)" : ""}`
                        : "—"}
                    </td>
                    <td style={{ padding: "4px" }}>{mCat}</td>
                    <td style={{ padding: "4px" }}>
                      {cParts.length > 0 ? cParts.join(", ") : "—"}
                    </td>
                    <td style={{ padding: "4px" }}>
                      {e.symptoms && e.symptoms.length > 0
                        ? e.symptoms
                            .map(
                              (s) =>
                                STRINGS.symptoms[
                                  s as keyof typeof STRINGS.symptoms
                                ] ?? s,
                            )
                            .join(", ")
                        : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
