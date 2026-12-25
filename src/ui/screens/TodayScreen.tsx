import { useEffect, useRef, useState } from "preact/hooks";
import {
  dbErrorSignal,
  entriesMapSignal,
  evaluationSignal,
  getLocalTodayISO,
  persistDayEntry,
  removeDayEntry,
  selectedDateSignal,
  settingsSignal,
} from "../../app/state";
import { addDays, daysBetween } from "../../core/date";
import {
  BleedingIntensity,
  CentiCelsius,
  CervixRecord,
  DayEntry,
  DisturbanceType,
  MucusAppearance,
  MucusSensation,
} from "../../core/types";
import { CycleRing } from "../components/CycleRing";
import {
  IconActivity,
  IconAlert,
  IconBell,
  IconBloom,
  IconCalendar,
  IconCervix,
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconDroplet,
  IconHeart,
  IconInfo,
  IconLeaf,
  IconMood,
  IconMucus,
  IconNote,
  IconShield,
  IconThermometer,
  IconTrash,
  IconX,
  PhaseIcon,
} from "../components/Icons";
import { ActiveSheetType, TodaySheets } from "../components/TodaySheets";
import {
  CyclePhaseKey,
  PHASE_GUIDE_DATA,
  determineCyclePhase,
  formatFullDateTR,
} from "../phaseSchedule";
import { STRINGS } from "../strings.tr";
import {
  evaluateInAppNotices,
  exportCalendarEventToDevice,
} from "../../app/reminders";

export {
  PHASE_GUIDE_DATA,
  determineCyclePhase,
  formatDateRangeTR,
  formatISODateTR,
} from "../phaseSchedule";
export type {
  CyclePhaseDetails,
  CyclePhaseKey,
  CyclePhaseSchedule,
  PhaseCalendarDates,
} from "../phaseSchedule";

function isDayEntryEmpty(entry: DayEntry): boolean {
  const hasBleeding = Boolean(entry.bleeding);
  const hasBbt = Boolean(entry.bbt);
  const hasMucus = Boolean(entry.mucus);
  const hasSymptoms = Boolean(entry.symptoms && entry.symptoms.length > 0);
  const hasMood = Boolean(entry.mood && entry.mood.length > 0);
  const hasSex = Boolean(entry.sex && entry.sex !== "none");
  const hasNote = Boolean(entry.note && entry.note.trim().length > 0);
  const hasCervix = Boolean(entry.cervix);
  const hasOverride = Boolean(entry.cycleStartOverride);

  return (
    !hasBleeding &&
    !hasBbt &&
    !hasMucus &&
    !hasSymptoms &&
    !hasMood &&
    !hasSex &&
    !hasNote &&
    !hasCervix &&
    !hasOverride
  );
}

export function TodayScreen() {
  const selectedDate = selectedDateSignal.value;
  const evaluation = evaluationSignal.value;
  const settings = settingsSignal.value;
  const entriesMap = entriesMapSignal.value;
  const dbError = dbErrorSignal.value;

  const currentEntry = entriesMap.get(selectedDate);
  const realToday = getLocalTodayISO();
  const isViewingRealToday = selectedDate === realToday;

  const [activeSheet, setActiveSheet] = useState<ActiveSheetType>(null);
  const [inspectedPhase, setInspectedPhase] = useState<CyclePhaseKey>("luteal");
  const [dismissedNotices, setDismissedNotices] = useState<readonly string[]>(
    [],
  );

  // Local form state
  const [bleeding, setBleeding] = useState<BleedingIntensity | undefined>(
    currentEntry?.bleeding,
  );
  const [bbtValue, setBbtValue] = useState<number>(
    currentEntry?.bbt ? currentEntry.bbt.value / 100 : 36.65,
  );
  const [hasBbt, setHasBbt] = useState<boolean>(
    currentEntry?.bbt !== undefined,
  );
  const [bbtTime, setBbtTime] = useState<string>(
    currentEntry?.bbt?.time ?? settings.reminderBbtTime,
  );
  const [bbtExcluded, setBbtExcluded] = useState<boolean>(
    currentEntry?.bbt?.excluded ?? false,
  );
  const [disturbances, setDisturbances] = useState<readonly DisturbanceType[]>(
    currentEntry?.bbt?.disturbances ?? [],
  );

  const [mucusSens, setMucusSens] = useState<MucusSensation | undefined>(
    currentEntry?.mucus?.sensation,
  );
  const [mucusApp, setMucusApp] = useState<MucusAppearance | undefined>(
    currentEntry?.mucus?.appearance,
  );
  const [cervix, setCervix] = useState<CervixRecord | undefined>(
    currentEntry?.cervix,
  );

  const [symptoms, setSymptoms] = useState<readonly string[]>(
    currentEntry?.symptoms ?? [],
  );
  const [mood, setMood] = useState<readonly string[]>(currentEntry?.mood ?? []);
  const [sex, setSex] = useState<
    "none" | "protected" | "unprotected" | undefined
  >(currentEntry?.sex);
  const [note, setNote] = useState<string>(currentEntry?.note ?? "");
  const [cycleOverride, setCycleOverride] = useState<boolean>(
    currentEntry?.cycleStartOverride ?? false,
  );

  const noteTimerRef = useRef<number | null>(null);
  const pendingNoteFlushRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      if (noteTimerRef.current) {
        window.clearTimeout(noteTimerRef.current);
        noteTimerRef.current = null;
      }
      if (pendingNoteFlushRef.current) {
        const flush = pendingNoteFlushRef.current;
        pendingNoteFlushRef.current = null;
        flush();
      }
    };
  }, [selectedDate]);

  useEffect(() => {
    const entry = entriesMap.get(selectedDate);
    setBleeding(entry?.bleeding);
    setHasBbt(entry?.bbt !== undefined);
    setBbtValue(entry?.bbt ? entry.bbt.value / 100 : 36.65);
    setBbtTime(entry?.bbt?.time ?? settings.reminderBbtTime);
    setBbtExcluded(entry?.bbt?.excluded ?? false);
    setDisturbances(entry?.bbt?.disturbances ?? []);
    setMucusSens(entry?.mucus?.sensation);
    setMucusApp(entry?.mucus?.appearance);
    setCervix(entry?.cervix);
    setSymptoms(entry?.symptoms ?? []);
    setMood(entry?.mood ?? []);
    setSex(entry?.sex);
    setNote(entry?.note ?? "");
    setCycleOverride(entry?.cycleStartOverride ?? false);
  }, [selectedDate, entriesMap, settings.reminderBbtTime]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && activeSheet !== null) {
        setActiveSheet(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeSheet]);

  const saveCurrent = (patch: Partial<DayEntry>) => {
    const updated: DayEntry = {
      date: selectedDate,
      bleeding,
      ...(hasBbt
        ? {
            bbt: {
              value: Math.round(bbtValue * 100) as CentiCelsius,
              time: bbtTime,
              ...(disturbances.length > 0 ? { disturbances } : {}),
              ...(bbtExcluded ? { excluded: true } : {}),
            },
          }
        : {}),
      ...(mucusSens && mucusApp
        ? {
            mucus: {
              sensation: mucusSens,
              appearance: mucusApp,
            },
          }
        : {}),
      ...(cervix ? { cervix } : {}),
      ...(symptoms.length > 0 ? { symptoms } : {}),
      ...(mood.length > 0 ? { mood } : {}),
      ...(sex ? { sex } : {}),
      ...(note.trim().length > 0 ? { note: note.trim() } : {}),
      ...(cycleOverride ? { cycleStartOverride: true } : {}),
      updatedAt: Date.now(),
      ...patch,
    };

    if (isDayEntryEmpty(updated)) {
      removeDayEntry(selectedDate);
    } else {
      persistDayEntry(updated);
    }
  };

  const handleNoteChange = (val: string) => {
    setNote(val);
    if (noteTimerRef.current) {
      window.clearTimeout(noteTimerRef.current);
    }
    const flushFn = () => {
      saveCurrent({ note: val.trim().length > 0 ? val.trim() : undefined });
    };
    pendingNoteFlushRef.current = flushFn;
    noteTimerRef.current = window.setTimeout(() => {
      noteTimerRef.current = null;
      pendingNoteFlushRef.current = null;
      flushFn();
    }, 350);
  };

  const handleNoteBlur = () => {
    if (noteTimerRef.current) {
      window.clearTimeout(noteTimerRef.current);
      noteTimerRef.current = null;
    }
    pendingNoteFlushRef.current = null;
    saveCurrent({ note: note.trim().length > 0 ? note.trim() : undefined });
  };

  const handleClearDay = () => {
    if (
      typeof window !== "undefined" &&
      window.confirm("Bu güne ait tüm kayıtları silmek istediğinizden emin misiniz?")
    ) {
      if (noteTimerRef.current) {
        window.clearTimeout(noteTimerRef.current);
        noteTimerRef.current = null;
      }
      pendingNoteFlushRef.current = null;
      setBleeding(undefined);
      setHasBbt(false);
      setMucusSens(undefined);
      setMucusApp(undefined);
      setCervix(undefined);
      setSymptoms([]);
      setMood([]);
      setSex(undefined);
      setNote("");
      setCycleOverride(false);
      removeDayEntry(selectedDate);
    }
  };

  const handlePrevDay = () => {
    selectedDateSignal.value = addDays(selectedDate, -1);
  };

  const handleNextDay = () => {
    selectedDateSignal.value = addDays(selectedDate, 1);
  };

  const handleTodayJump = () => {
    selectedDateSignal.value = getLocalTodayISO();
  };

  const handleBleedingToggle = (val: BleedingIntensity) => {
    const nextVal = bleeding === val ? undefined : val;
    setBleeding(nextVal);
    saveCurrent({ bleeding: nextVal });
  };

  const clampBbt = (val: number) =>
    Math.min(41.0, Math.max(35.0, Math.round(val * 100) / 100));

  const handleBbtStep = (step: number) => {
    const nextVal = clampBbt(bbtValue + step);
    setBbtValue(nextVal);
    setHasBbt(true);
    saveCurrent({
      bbt: {
        value: Math.round(nextVal * 100) as CentiCelsius,
        time: bbtTime,
        ...(disturbances.length > 0 ? { disturbances } : {}),
        ...(bbtExcluded ? { excluded: true } : {}),
      },
    });
  };

  const handleDisturbanceToggle = (d: DisturbanceType) => {
    const next = disturbances.includes(d)
      ? disturbances.filter((item) => item !== d)
      : [...disturbances, d];
    setDisturbances(next);
    saveCurrent({
      bbt: hasBbt
        ? {
            value: Math.round(bbtValue * 100) as CentiCelsius,
            time: bbtTime,
            ...(next.length > 0 ? { disturbances: next } : {}),
            ...(bbtExcluded ? { excluded: true } : {}),
          }
        : undefined,
    });
  };

  const handleSymptomToggle = (sym: string) => {
    const next = symptoms.includes(sym)
      ? symptoms.filter((s) => s !== sym)
      : [...symptoms, sym];
    setSymptoms(next);
    saveCurrent({ symptoms: next });
  };

  const handleMoodToggle = (m: string) => {
    const next = mood.includes(m)
      ? mood.filter((item) => item !== m)
      : [...mood, m];
    setMood(next);
    saveCurrent({ mood: next });
  };

  const handleCervixUpdate = (next: CervixRecord | undefined) => {
    setCervix(next);
    saveCurrent({ cervix: next });
  };

  const viewedCycle = evaluation.targetCycle ?? evaluation.activeCycle;
  const isViewingCompletedPastCycle = Boolean(viewedCycle?.endDate);

  const cycleNextPeriodDate =
    isViewingCompletedPastCycle && viewedCycle?.endDate
      ? addDays(viewedCycle.endDate, 1)
      : evaluation.prediction?.nextPeriodStartDate;

  const viewedCycleLength =
    isViewingCompletedPastCycle && viewedCycle?.length
      ? viewedCycle.length
      : evaluation.prediction.estimatedCycleLength || settings.defaultCycleLength;

  const daysUntilNextPeriod = cycleNextPeriodDate
    ? daysBetween(selectedDate, cycleNextPeriodDate)
    : undefined;

  const isPeriodDueToday = daysUntilNextPeriod === 0;

  const derivedLutealDays =
    !isViewingCompletedPastCycle && evaluation.prediction.estimatedOvulationDate
      ? daysBetween(
          evaluation.prediction.estimatedOvulationDate,
          evaluation.prediction.nextPeriodStartDate,
        )
      : undefined;

  const phaseDetails = determineCyclePhase({
    selectedDate,
    activeCycleStartDate: viewedCycle?.startDate,
    currentCycleDay: evaluation.currentCycleDay,
    estimatedCycleLength: viewedCycleLength,
    nextPeriodStartDate: cycleNextPeriodDate,
    estimatedOvulationDate: isViewingCompletedPastCycle
      ? undefined
      : evaluation.prediction.estimatedOvulationDate,
    daysUntilPeriod: daysUntilNextPeriod,
    bleeding,
    sensiplan: evaluation.sensiplan,
    knausOgino: evaluation.knausOgino,
    lutealPhaseDays: derivedLutealDays,
  });

  // Status badge adapted to user goal (with SVG icon)
  const isBleedingActive = Boolean(bleeding && bleeding !== "spotting");
  const isFertile =
    evaluation.sensiplan?.overallFertilityState === "fertile";
  const userGoal = settings.goal ?? "track_only";

  let statusBadgeText = "Düşük gebelik olasılığı";
  let statusBadgeColor = "var(--text-secondary)";
  let statusBadgeBg = "var(--bg-elevated)";
  let statusBadgeKind: "shield" | "droplet" | "alert" | "bloom" | "leaf" | "clock" =
    "shield";

  if (isBleedingActive) {
    statusBadgeText = "Adet dönemi";
    statusBadgeColor = "var(--accent-primary)";
    statusBadgeBg = "var(--accent-surface)";
    statusBadgeKind = "droplet";
  } else if (isFertile) {
    if (userGoal === "avoid_pregnancy") {
      statusBadgeText = "Korunma Gerekli · Doğurgan pencere";
      statusBadgeColor = "var(--accent-primary)";
      statusBadgeBg = "var(--accent-surface)";
      statusBadgeKind = "alert";
    } else if (userGoal === "conceive") {
      statusBadgeText = "Gebelik İçin En Verimli Pencere";
      statusBadgeColor = "var(--fertile-color)";
      statusBadgeBg = "var(--fertile-surface)";
      statusBadgeKind = "bloom";
    } else {
      statusBadgeText = "Doğurgan pencere";
      statusBadgeColor = "var(--fertile-color)";
      statusBadgeBg = "var(--fertile-surface)";
      statusBadgeKind = "leaf";
    }
  } else if (phaseDetails.key === "luteal") {
    if (evaluation.sensiplan?.doubleCheck.isPostOvulatoryInfertile) {
      statusBadgeText =
        userGoal === "avoid_pregnancy"
          ? "Onaylı kısır dönem"
          : userGoal === "conceive"
            ? "Luteal dönem"
            : "Luteal faz (ovülasyon doğrulandı)";
      statusBadgeKind = userGoal === "conceive" ? "clock" : "shield";
    } else {
      statusBadgeText =
        userGoal === "conceive"
          ? "Luteal faz"
          : "Düşük olasılık · Luteal faz";
      statusBadgeKind = userGoal === "conceive" ? "clock" : "shield";
    }
    statusBadgeColor = "var(--luteal-color)";
    statusBadgeBg = "var(--luteal-surface)";
  }

  const renderStatusIcon = () => {
    switch (statusBadgeKind) {
      case "droplet":
        return <IconDroplet size={14} color={statusBadgeColor} />;
      case "alert":
        return <IconAlert size={14} color={statusBadgeColor} />;
      case "bloom":
        return <IconBloom size={14} color={statusBadgeColor} />;
      case "leaf":
        return <IconLeaf size={14} color={statusBadgeColor} />;
      case "clock":
        return <IconClock size={14} color={statusBadgeColor} />;
      default:
        return <IconShield size={14} color={statusBadgeColor} />;
    }
  };

  // Card summary values
  const bleedingLabel = bleeding ? STRINGS.bleeding[bleeding] : "Ekle";
  const bbtLabel = hasBbt ? `${bbtValue.toFixed(2)} °C` : "Ekle";
  const mucusLabel =
    mucusSens || mucusApp
      ? `${mucusSens ? STRINGS.mucusSensation[mucusSens] : ""}${
          mucusSens && mucusApp ? " · " : ""
        }${mucusApp ? STRINGS.mucusAppearance[mucusApp] : ""}`
      : "Ekle";

  const cervixLabel = (() => {
    if (!cervix) return "Ekle";
    const parts: string[] = [];
    if (cervix.position) {
      parts.push(
        STRINGS.cervixPosition[cervix.position].split(" ")[0] ?? cervix.position,
      );
    }
    if (cervix.firmness) {
      parts.push(
        STRINGS.cervixFirmness[cervix.firmness].split(" ")[0] ?? cervix.firmness,
      );
    }
    if (cervix.opening) {
      parts.push(STRINGS.cervixOpening[cervix.opening]);
    }
    return parts.length > 0 ? parts.join(" · ") : "Ekle";
  })();

  const symptomsLabel =
    symptoms.length > 0
      ? symptoms
          .slice(0, 2)
          .map((s) => STRINGS.symptoms[s as keyof typeof STRINGS.symptoms] || s)
          .join(", ") + (symptoms.length > 2 ? ` +${symptoms.length - 2}` : "")
      : "Ekle";

  const moodLabel =
    mood.length > 0
      ? mood
          .slice(0, 2)
          .map((m) => STRINGS.mood[m as keyof typeof STRINGS.mood] || m)
          .join(", ") + (mood.length > 2 ? ` +${mood.length - 2}` : "")
      : "Ekle";

  const sexLabel = sex && sex !== "none" ? STRINGS.sex[sex] : "Ekle";
  const noteLabel =
    note.trim().length > 0 ? note.trim() : "Ekle";

  const isSymptothermal = settings.trackingMode === "symptothermal";

  const activeNotices = (() => {
    const realTodayEntry = entriesMap.get(realToday);
    const hasRealTodayLog = Boolean(
      realTodayEntry && !isDayEntryEmpty(realTodayEntry),
    );
    const realDaysUntilPeriod = evaluation.prediction
      ? daysBetween(realToday, evaluation.prediction.nextPeriodStartDate)
      : undefined;
    return evaluateInAppNotices(
      hasRealTodayLog,
      realDaysUntilPeriod,
      settings.lastBackupDate,
      entriesMap.size,
      {
        reminderBbtEnabled: settings.reminderBbtEnabled,
        reminderPeriodDaysBefore: settings.reminderPeriodDaysBefore,
      },
    ).filter((n) => !dismissedNotices.includes(n.id));
  })();

  return (
    <div style={{ paddingBottom: "86px", maxWidth: "520px", margin: "0 auto" }}>
      {/* 1. Sticky Date Navigation Bar */}
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px 12px",
          backgroundColor: "var(--bg-overlay)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          borderBottom: "1px solid var(--border-subtle)",
          position: "sticky",
          top: 0,
          zIndex: 40,
        }}
      >
        <button
          type="button"
          onClick={handlePrevDay}
          className="icon-btn"
          aria-label="Önceki Gün"
        >
          <IconChevronLeft size={20} />
        </button>

        <div style={{ textAlign: "center" }}>
          <h1
            style={{
              fontSize: "15px",
              fontWeight: "700",
              color: "var(--text-primary)",
              letterSpacing: "-0.01em",
            }}
          >
            {formatFullDateTR(selectedDate)}
          </h1>
          {isViewingRealToday ? (
            <span
              style={{
                fontSize: "11px",
                color: "var(--text-muted)",
                fontWeight: "600",
              }}
            >
              Bugün
            </span>
          ) : (
            <button
              type="button"
              onClick={handleTodayJump}
              style={{
                background: "none",
                border: "none",
                color: "var(--accent-primary)",
                fontSize: "11.5px",
                fontWeight: "700",
                cursor: "pointer",
                padding: "1px 6px",
              }}
            >
              Bugüne dön
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleNextDay}
          className="icon-btn"
          aria-label="Sonraki Gün"
        >
          <IconChevronRight size={20} />
        </button>
      </header>

      <div style={{ padding: "14px 16px" }}>
        {/* Database Error Banner */}
        {dbError && (
          <div
            role="alert"
            style={{
              backgroundColor: "var(--accent-surface)",
              color: "var(--accent-primary)",
              padding: "10px 12px",
              borderRadius: "var(--radius-sm)",
              fontSize: "12.5px",
              marginBottom: "12px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontWeight: "600",
              border: "1px solid rgba(224, 109, 122, 0.35)",
            }}
          >
            <IconAlert size={16} color="var(--accent-primary)" />
            <span>{dbError}</span>
          </div>
        )}

        {/* Calm In-App Notices */}
        {activeNotices.slice(0, 1).map((notice) => (
          <div
            key={notice.id}
            style={{
              backgroundColor: "var(--bg-surface)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "var(--radius-md)",
              padding: "11px 12px",
              marginBottom: "12px",
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: "10px",
              boxShadow: "var(--shadow-card)",
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
              <span
                className="glance-icon-badge"
                style={{
                  backgroundColor: "var(--accent-surface)",
                  color: "var(--accent-primary)",
                  marginTop: "1px",
                }}
              >
                <IconBell size={15} />
              </span>
              <div>
                <strong
                  style={{
                    fontSize: "12.5px",
                    color: "var(--text-primary)",
                    display: "block",
                  }}
                >
                  {notice.title}
                </strong>
                <p
                  style={{
                    fontSize: "12px",
                    color: "var(--text-secondary)",
                    lineHeight: "1.4",
                    marginTop: "2px",
                  }}
                >
                  {notice.message}
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Bildirimi kapat"
              onClick={() =>
                setDismissedNotices((prev) => [...prev, notice.id])
              }
              className="icon-btn"
              style={{ width: "28px", height: "28px", color: "var(--text-muted)" }}
            >
              <IconX size={14} />
            </button>
          </div>
        ))}

        {/* 2. Cycle Hero Card */}
        <section
          className="surface-card"
          style={{
            borderRadius: "var(--radius-lg)",
            padding: "18px 14px 14px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            marginBottom: "12px",
          }}
        >
          <CycleRing
            size={142}
            cycleDay={evaluation.currentCycleDay}
            estimatedCycleLength={evaluation.prediction.estimatedCycleLength}
            daysUntilPeriod={daysUntilNextPeriod}
            isPeriodDueToday={isPeriodDueToday}
            accentColor={phaseDetails.color}
          />

          {/* Status badge */}
          <div
            style={{
              marginTop: "6px",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              backgroundColor: statusBadgeBg,
              color: statusBadgeColor,
              padding: "5px 12px",
              borderRadius: "var(--radius-full)",
              fontSize: "12px",
              fontWeight: "700",
            }}
          >
            {renderStatusIcon()}
            <span>{statusBadgeText}</span>
          </div>

          {/* Key Dates Strip */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "8px",
              width: "100%",
              marginTop: "14px",
              textAlign: "left",
            }}
          >
            <div
              style={{
                backgroundColor: "var(--bg-elevated)",
                padding: "9px 11px",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <span
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  fontSize: "11px",
                  color: "var(--text-muted)",
                  fontWeight: "600",
                }}
              >
                <IconBloom size={13} color="var(--ovulation-color)" />
                Tahmini ovülasyon
              </span>
              <strong
                style={{
                  display: "block",
                  fontSize: "13px",
                  color: "var(--text-primary)",
                  marginTop: "3px",
                }}
              >
                {phaseDetails.schedule.ovulationPeakText}
              </strong>
            </div>

            <div
              style={{
                backgroundColor: "var(--bg-elevated)",
                padding: "9px 11px",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <span
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  fontSize: "11px",
                  color: "var(--text-muted)",
                  fontWeight: "600",
                }}
              >
                <IconDroplet size={13} color="var(--accent-primary)" />
                Sonraki adet
              </span>
              <strong
                style={{
                  display: "block",
                  fontSize: "13px",
                  color: "var(--text-primary)",
                  marginTop: "3px",
                }}
              >
                {phaseDetails.schedule.nextPeriodText}
              </strong>
            </div>
          </div>

          {/* 4-Phase Stepper */}
          <div className="phase-stepper">
            {(["menstrual", "follicular", "ovulation", "luteal"] as const).map(
              (pKey) => {
                const item = PHASE_GUIDE_DATA[pKey];
                const isActive = phaseDetails.key === pKey;
                const phaseDates =
                  pKey === "menstrual"
                    ? phaseDetails.schedule.menstrual
                    : pKey === "follicular"
                      ? phaseDetails.schedule.follicular
                      : pKey === "ovulation"
                        ? phaseDetails.schedule.ovulationWindow
                        : phaseDetails.schedule.luteal;

                return (
                  <button
                    key={pKey}
                    type="button"
                    className={`phase-pill ${isActive ? "active" : ""}`}
                    onClick={() => {
                      setInspectedPhase(pKey);
                      setActiveSheet("phase_info");
                    }}
                    style={{
                      borderColor: isActive
                        ? item.color
                        : "var(--border-subtle)",
                      backgroundColor: isActive
                        ? `${item.color}1c`
                        : "var(--bg-elevated)",
                      padding: "8px 2px",
                      minWidth: 0,
                    }}
                  >
                    <PhaseIcon
                      phase={pKey}
                      size={16}
                      color={isActive ? item.color : "var(--text-muted)"}
                    />
                    <span
                      style={{
                        color: isActive ? item.color : "var(--text-primary)",
                        fontWeight: isActive ? "700" : "600",
                        fontSize: "10px",
                        letterSpacing: "-0.02em",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {item.shortLabel}
                    </span>
                    <span
                      style={{
                        fontSize: "9px",
                        color: "var(--text-muted)",
                        fontWeight: "500",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {phaseDates.dateRangeText}
                    </span>
                  </button>
                );
              },
            )}
          </div>

          {evaluation.prediction && (
            <button
              type="button"
              onClick={() => {
                exportCalendarEventToDevice({
                  startDate: evaluation.prediction.nextPeriodStartDate,
                  title: "Adet Hatırlatıcısı",
                  description: "Tahmini adet başlangıç günü.",
                  alarmMinutesBefore: 0,
                });
              }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                background: "none",
                border: "none",
                color: "var(--text-muted)",
                fontSize: "11.5px",
                fontWeight: "600",
                marginTop: "12px",
                cursor: "pointer",
              }}
            >
              <IconCalendar size={13} />
              <span>Takvime hatırlatıcı ekle</span>
            </button>
          )}
        </section>

        {/* Compact Phase Summary Strip */}
        <div
          className="phase-spotlight-card"
          style={{
            backgroundColor: phaseDetails.bg,
            borderColor: phaseDetails.border,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <span
                className="glance-icon-badge"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  color: phaseDetails.color,
                  width: "34px",
                  height: "34px",
                }}
              >
                <PhaseIcon
                  phase={phaseDetails.key}
                  size={18}
                  color={phaseDetails.color}
                />
              </span>
              <div style={{ textAlign: "left" }}>
                <h2
                  style={{
                    fontSize: "14px",
                    fontWeight: "700",
                    color: "var(--text-primary)",
                    margin: 0,
                  }}
                >
                  {phaseDetails.name}
                </h2>
                <p
                  style={{
                    fontSize: "12px",
                    color: "var(--text-secondary)",
                    margin: "2px 0 0",
                  }}
                >
                  {phaseDetails.phaseDayText} · {phaseDetails.fertilityInfo}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setInspectedPhase(phaseDetails.key);
                setActiveSheet("phase_info");
              }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                backgroundColor: "var(--bg-surface)",
                border: `1px solid ${phaseDetails.border}`,
                color: phaseDetails.color,
                borderRadius: "var(--radius-full)",
                padding: "5px 10px",
                fontSize: "11.5px",
                fontWeight: "700",
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              <IconInfo size={13} />
              <span>Rehber</span>
            </button>
          </div>
        </div>

        {/* 3. Daily Log Grid */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "10px",
            padding: "0 2px",
          }}
        >
          <h2
            style={{
              fontSize: "14px",
              fontWeight: "700",
              color: "var(--text-secondary)",
            }}
          >
            Günlük Kayıt
          </h2>
          {currentEntry && (
            <button
              type="button"
              onClick={handleClearDay}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                background: "none",
                border: "none",
                color: "var(--text-muted)",
                fontSize: "12px",
                fontWeight: "600",
                cursor: "pointer",
                padding: "4px 6px",
              }}
            >
              <IconTrash size={13} />
              <span>Günü temizle</span>
            </button>
          )}
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "10px",
            marginBottom: "16px",
          }}
        >
          {/* Bleeding */}
          <button
            type="button"
            className={`glance-card ${bleeding ? "has-value" : ""}`}
            onClick={() => setActiveSheet("bleeding")}
            style={{
              borderColor: bleeding ? "var(--accent-primary)" : undefined,
              backgroundColor: bleeding ? "var(--accent-surface)" : undefined,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span
                className="glance-icon-badge"
                style={{
                  backgroundColor: "var(--accent-surface)",
                  color: "var(--accent-primary)",
                }}
              >
                <IconDroplet size={15} />
              </span>
              <span
                style={{
                  fontSize: "12px",
                  color: "var(--text-secondary)",
                  fontWeight: "600",
                }}
              >
                {STRINGS.today.bleeding}
              </span>
            </div>
            <span
              style={{
                fontSize: "13.5px",
                fontWeight: bleeding ? "700" : "500",
                color: bleeding
                  ? "var(--accent-primary)"
                  : "var(--text-muted)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {bleedingLabel}
            </span>
          </button>

          {/* BBT (Symptothermal) */}
          {isSymptothermal && (
            <button
              type="button"
              className={`glance-card ${hasBbt ? "has-value" : ""}`}
              onClick={() => setActiveSheet("bbt")}
              style={{
                borderColor: hasBbt ? "var(--fertile-color)" : undefined,
                backgroundColor: hasBbt ? "var(--fertile-surface)" : undefined,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span
                  className="glance-icon-badge"
                  style={{
                    backgroundColor: "var(--fertile-surface)",
                    color: "var(--fertile-color)",
                  }}
                >
                  <IconThermometer size={15} />
                </span>
                <span
                  style={{
                    fontSize: "12px",
                    color: "var(--text-secondary)",
                    fontWeight: "600",
                  }}
                >
                  {STRINGS.today.bbt}
                </span>
              </div>
              <span
                style={{
                  fontSize: "13.5px",
                  fontWeight: hasBbt ? "700" : "500",
                  color: hasBbt ? "var(--fertile-color)" : "var(--text-muted)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {bbtLabel}
              </span>
            </button>
          )}

          {/* Mucus (Symptothermal) */}
          {isSymptothermal && (
            <button
              type="button"
              className={`glance-card ${
                mucusSens || mucusApp ? "has-value" : ""
              }`}
              onClick={() => setActiveSheet("mucus")}
              style={{
                borderColor:
                  mucusSens || mucusApp ? "var(--fertile-color)" : undefined,
                backgroundColor:
                  mucusSens || mucusApp ? "var(--fertile-surface)" : undefined,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span
                  className="glance-icon-badge"
                  style={{
                    backgroundColor: "var(--fertile-surface)",
                    color: "var(--fertile-color)",
                  }}
                >
                  <IconMucus size={15} />
                </span>
                <span
                  style={{
                    fontSize: "12px",
                    color: "var(--text-secondary)",
                    fontWeight: "600",
                  }}
                >
                  {STRINGS.today.mucus}
                </span>
              </div>
              <span
                style={{
                  fontSize: "13px",
                  fontWeight: mucusSens || mucusApp ? "700" : "500",
                  color:
                    mucusSens || mucusApp
                      ? "var(--fertile-color)"
                      : "var(--text-muted)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {mucusLabel}
              </span>
            </button>
          )}

          {/* Cervix (Symptothermal) */}
          {isSymptothermal && (
            <button
              type="button"
              className={`glance-card ${cervix ? "has-value" : ""}`}
              onClick={() => setActiveSheet("cervix")}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span
                  className="glance-icon-badge"
                  style={{
                    backgroundColor: "var(--ovulation-surface)",
                    color: "var(--ovulation-color)",
                  }}
                >
                  <IconCervix size={15} />
                </span>
                <span
                  style={{
                    fontSize: "12px",
                    color: "var(--text-secondary)",
                    fontWeight: "600",
                  }}
                >
                  {STRINGS.today.cervix}
                </span>
              </div>
              <span
                style={{
                  fontSize: "13px",
                  fontWeight: cervix ? "700" : "500",
                  color: cervix ? "var(--text-primary)" : "var(--text-muted)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {cervixLabel}
              </span>
            </button>
          )}

          {/* Symptoms */}
          <button
            type="button"
            className={`glance-card ${symptoms.length > 0 ? "has-value" : ""}`}
            onClick={() => setActiveSheet("symptoms")}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span
                className="glance-icon-badge"
                style={{
                  backgroundColor: "var(--accent-surface)",
                  color: "var(--accent-primary)",
                }}
              >
                <IconActivity size={15} />
              </span>
              <span
                style={{
                  fontSize: "12px",
                  color: "var(--text-secondary)",
                  fontWeight: "600",
                }}
              >
                {STRINGS.today.symptoms}
              </span>
            </div>
            <span
              style={{
                fontSize: "13px",
                fontWeight: symptoms.length > 0 ? "700" : "500",
                color:
                  symptoms.length > 0
                    ? "var(--text-primary)"
                    : "var(--text-muted)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {symptomsLabel}
            </span>
          </button>

          {/* Mood */}
          <button
            type="button"
            className={`glance-card ${mood.length > 0 ? "has-value" : ""}`}
            onClick={() => setActiveSheet("mood")}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span
                className="glance-icon-badge"
                style={{
                  backgroundColor: "var(--luteal-surface)",
                  color: "var(--luteal-color)",
                }}
              >
                <IconMood size={15} />
              </span>
              <span
                style={{
                  fontSize: "12px",
                  color: "var(--text-secondary)",
                  fontWeight: "600",
                }}
              >
                {STRINGS.today.mood}
              </span>
            </div>
            <span
              style={{
                fontSize: "13px",
                fontWeight: mood.length > 0 ? "700" : "500",
                color:
                  mood.length > 0 ? "var(--text-primary)" : "var(--text-muted)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {moodLabel}
            </span>
          </button>

          {/* Sex */}
          <button
            type="button"
            className={`glance-card ${sex && sex !== "none" ? "has-value" : ""}`}
            onClick={() => setActiveSheet("sex")}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span
                className="glance-icon-badge"
                style={{
                  backgroundColor: "var(--accent-surface)",
                  color: "var(--accent-primary)",
                }}
              >
                <IconHeart size={15} />
              </span>
              <span
                style={{
                  fontSize: "12px",
                  color: "var(--text-secondary)",
                  fontWeight: "600",
                }}
              >
                {STRINGS.today.sex}
              </span>
            </div>
            <span
              style={{
                fontSize: "13px",
                fontWeight: sex && sex !== "none" ? "700" : "500",
                color:
                  sex && sex !== "none"
                    ? "var(--text-primary)"
                    : "var(--text-muted)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {sexLabel}
            </span>
          </button>

          {/* Note */}
          <button
            type="button"
            className={`glance-card ${note.trim().length > 0 ? "has-value" : ""}`}
            onClick={() => setActiveSheet("note")}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span
                className="glance-icon-badge"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  color: "var(--text-secondary)",
                }}
              >
                <IconNote size={15} />
              </span>
              <span
                style={{
                  fontSize: "12px",
                  color: "var(--text-secondary)",
                  fontWeight: "600",
                }}
              >
                {STRINGS.today.notes}
              </span>
            </div>
            <span
              style={{
                fontSize: "13px",
                fontWeight: note.trim().length > 0 ? "600" : "500",
                color:
                  note.trim().length > 0
                    ? "var(--text-primary)"
                    : "var(--text-muted)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {noteLabel}
            </span>
          </button>
        </div>
      </div>

      {/* Bottom Sheet Quick-Log Editor */}
      <TodaySheets
        activeSheet={activeSheet}
        onClose={() => setActiveSheet(null)}
        onSwitchSheet={(sheet) => setActiveSheet(sheet)}
        saveCurrent={saveCurrent}
        bleeding={bleeding}
        onBleedingToggle={handleBleedingToggle}
        cycleOverride={cycleOverride}
        setCycleOverride={setCycleOverride}
        hasBbt={hasBbt}
        setHasBbt={setHasBbt}
        bbtValue={bbtValue}
        setBbtValue={setBbtValue}
        bbtTime={bbtTime}
        setBbtTime={setBbtTime}
        bbtExcluded={bbtExcluded}
        setBbtExcluded={setBbtExcluded}
        disturbances={disturbances}
        onDisturbanceToggle={handleDisturbanceToggle}
        onBbtStep={handleBbtStep}
        clampBbt={clampBbt}
        mucusSens={mucusSens}
        setMucusSens={setMucusSens}
        mucusApp={mucusApp}
        setMucusApp={setMucusApp}
        hasSavedMucus={Boolean(currentEntry?.mucus)}
        cervix={cervix}
        onCervixUpdate={handleCervixUpdate}
        symptoms={symptoms}
        onSymptomToggle={handleSymptomToggle}
        mood={mood}
        onMoodToggle={handleMoodToggle}
        sex={sex}
        setSex={setSex}
        note={note}
        onNoteChange={handleNoteChange}
        onNoteBlur={handleNoteBlur}
        inspectedPhase={inspectedPhase}
        setInspectedPhase={setInspectedPhase}
        phaseDetails={phaseDetails}
      />
    </div>
  );
}
