import { addDays, compareISODate, daysBetween, isoToDayIndex } from "../core/date";
import { SensiplanFullEvaluation } from "../core/evaluate";
import { KnausOginoResult } from "../core/predict/knaus";
import { BleedingIntensity, ISODate } from "../core/types";

export type CyclePhaseKey = "menstrual" | "follicular" | "ovulation" | "luteal";

export interface PhaseCalendarDates {
  readonly startDate: ISODate;
  readonly endDate: ISODate;
  readonly dateRangeText: string;
}

export interface CyclePhaseSchedule {
  readonly menstrual: PhaseCalendarDates;
  readonly follicular: PhaseCalendarDates;
  readonly ovulationWindow: PhaseCalendarDates;
  readonly ovulationPeakDate: ISODate;
  readonly ovulationPeakText: string;
  readonly luteal: PhaseCalendarDates;
  readonly nextPeriodDate: ISODate;
  readonly nextPeriodText: string;
  readonly daysUntilOvulation: number;
}

export interface CyclePhaseDetails {
  readonly key: CyclePhaseKey;
  readonly name: string;
  readonly shortName: string;
  readonly color: string;
  readonly bg: string;
  readonly border: string;
  readonly phaseDayText: string;
  readonly dateRangeText: string;
  readonly timingSummary: string;
  readonly hormoneInfo: string;
  readonly fertilityInfo: string;
  readonly schedule: CyclePhaseSchedule;
}

export const PHASE_GUIDE_DATA: Record<
  CyclePhaseKey,
  {
    title: string;
    shortLabel: string;
    subtitle: string;
    color: string;
    timing: string;
    hormones: string;
    body: string;
    nutrition: string;
    exercise: string;
    fertility: string;
  }
> = {
  menstrual: {
    title: "Menstrüasyon (Adet)",
    shortLabel: "Menstrüasyon",
    subtitle: "Döngünün 1–5. günleri",
    color: "#e06d7a",
    timing: "Döngünün ilk 1–5 günü",
    hormones:
      "Östrojen ve progesteron en düşük düzeydedir; rahim iç tabakası dökülür.",
    body: "Kasık ve bel ağrısı, halsizlik veya hassasiyet görülebilir.",
    nutrition: "Demir açısından zengin besinler, yeterli sıvı ve ılık içecekler.",
    exercise: "Hafif yürüyüş ve esneme hareketleri rahatlatıcı olabilir.",
    fertility:
      "Gebelik olasılığı düşüktür; ancak kısa döngülerde erken ovülasyon ihtimali dikkate alınmalıdır.",
  },
  follicular: {
    title: "Foliküler Faz",
    shortLabel: "Foliküler",
    subtitle: "Kanama bitiminden ovülasyona kadar",
    color: "#4eb889",
    timing: "Kanama bitiminden doğurgan pencereye kadar",
    hormones:
      "FSH yeni folikülleri geliştirirken östrojen kademeli olarak yükselir.",
    body: "Enerji genellikle artar; ovülasyona yaklaştıkça servikal mukus nemlenmeye başlar.",
    nutrition: "Dengeli protein, taze sebzeler ve lifli gıdalar.",
    exercise: "Kuvvet ve kardiyo antrenmanları için elverişli dönemdir.",
    fertility:
      "İlk günlerde olasılık düşük olabilir; mukus gözlemlendiğinde doğurgan pencere açılır.",
  },
  ovulation: {
    title: "Ovülasyon (Yumurtlama)",
    shortLabel: "Ovülasyon",
    subtitle: "Döngünün ortası",
    color: "#e478a4",
    timing: "Yumurtlama penceresi (yaklaşık 5–6 gün)",
    hormones:
      "Östrojen tepe yapar ve LH artışı ile yumurtalıktan olgun yumurta salınır.",
    body: "Şeffaf, kaygan ve uzayan (yumurta akı kıvamında) servikal mukus görülebilir.",
    nutrition: "Bol su, sebze ve dengeli öğünler.",
    exercise: "Tempolu ve yüksek eforlu aktiviteler genellikle rahat tolere edilir.",
    fertility:
      "Gebelik olasılığının en yüksek olduğu dönemdir. Sperm rahim içinde 5 güne kadar canlı kalabilir.",
  },
  luteal: {
    title: "Luteal Faz",
    shortLabel: "Luteal",
    subtitle: "Ovülasyondan sonraki adete kadar",
    color: "#8f84d8",
    timing: "Ovülasyondan sonraki 10–16 gün",
    hormones:
      "Korpus luteum progesteron üretir; bazal vücut ısısı yaklaşık 0.2–0.5 °C yükselir.",
    body: "Adete yaklaştıkça şişkinlik, göğüs hassasiyeti veya duygudurum değişiklikleri (PMS) görülebilir.",
    nutrition: "Düzenli öğünler, bol su, magnezyum ve B6 içeren gıdalar; kafeini azaltmak faydalı olabilir.",
    exercise: "Orta tempolu yürüyüş, pilates veya hafif esneme.",
    fertility:
      "Sensiplan kuralına göre 3 yüksek ısı ölçümü ve mukus kuruma doğrulandığında adete kadar gebelik olasılığı en düşük düzeydedir.",
  },
};

const TR_MONTHS_SHORT = [
  "Oca", "Şub", "Mar", "Nis", "May", "Haz",
  "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara",
] as const;

const TR_MONTHS_FULL = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
] as const;

const TR_WEEKDAYS_FULL = [
  "Pazartesi",
  "Salı",
  "Çarşamba",
  "Perşembe",
  "Cuma",
  "Cumartesi",
  "Pazar",
] as const;

export function formatISODateTR(iso: ISODate, fullMonth = false): string {
  const d = parseInt(iso.slice(8, 10), 10);
  const m = parseInt(iso.slice(5, 7), 10) - 1;
  const monthName = fullMonth
    ? (TR_MONTHS_FULL[m] ?? "")
    : (TR_MONTHS_SHORT[m] ?? "");
  return `${d} ${monthName}`;
}

export function formatFullDateTR(iso: ISODate): string {
  const d = parseInt(iso.slice(8, 10), 10);
  const m = parseInt(iso.slice(5, 7), 10) - 1;
  const dayIdx = isoToDayIndex(iso);
  const dow = (((dayIdx + 3) % 7) + 7) % 7;
  const monthName = TR_MONTHS_FULL[m] ?? "";
  const weekday = TR_WEEKDAYS_FULL[dow] ?? "";
  return `${d} ${monthName}, ${weekday}`;
}

export function formatMonthYearTR(year: number, month: number): string {
  const monthName = TR_MONTHS_FULL[month - 1] ?? String(month).padStart(2, "0");
  return `${monthName} ${year}`;
}

export function formatDateRangeTR(startIso: ISODate, endIso: ISODate): string {
  const d1 = parseInt(startIso.slice(8, 10), 10);
  const m1 = parseInt(startIso.slice(5, 7), 10) - 1;
  const d2 = parseInt(endIso.slice(8, 10), 10);
  const m2 = parseInt(endIso.slice(5, 7), 10) - 1;

  if (m1 === m2) {
    if (d1 === d2) {
      return `${d1} ${TR_MONTHS_SHORT[m1] ?? ""}`;
    }
    return `${d1}–${d2} ${TR_MONTHS_SHORT[m2] ?? ""}`;
  }
  return `${d1} ${TR_MONTHS_SHORT[m1] ?? ""}–${d2} ${TR_MONTHS_SHORT[m2] ?? ""}`;
}

export function determineCyclePhase(params: {
  readonly selectedDate: ISODate;
  readonly activeCycleStartDate?: ISODate | undefined;
  readonly currentCycleDay?: number | undefined;
  readonly estimatedCycleLength: number;
  readonly nextPeriodStartDate?: ISODate | undefined;
  readonly estimatedOvulationDate?: ISODate | undefined;
  readonly daysUntilPeriod?: number | undefined;
  readonly bleeding?: BleedingIntensity | undefined;
  readonly sensiplan?: SensiplanFullEvaluation | undefined;
  readonly knausOgino: KnausOginoResult;
  readonly lutealPhaseDays?: number | undefined;
}): CyclePhaseDetails {
  const {
    selectedDate,
    activeCycleStartDate,
    currentCycleDay,
    estimatedCycleLength,
    nextPeriodStartDate,
    estimatedOvulationDate,
    daysUntilPeriod,
    bleeding,
    sensiplan,
    knausOgino,
    lutealPhaseDays = 14,
  } = params;

  const cycleStart: ISODate =
    activeCycleStartDate ??
    (currentCycleDay !== undefined
      ? addDays(selectedDate, -(currentCycleDay - 1))
      : selectedDate);

  const cycleLen = Math.max(20, Math.round(estimatedCycleLength || 28));
  const nextPeriod: ISODate =
    nextPeriodStartDate ?? addDays(cycleStart, cycleLen);

  const estimatedOvDay = Math.max(
    10,
    Math.round(cycleLen - lutealPhaseDays),
  );
  const fertileStartDay = Math.max(
    6,
    knausOgino.fertileWindowStartDay ?? estimatedOvDay - 5,
  );
  const fertileEndDay = Math.max(
    fertileStartDay,
    knausOgino.fertileWindowEndDay ?? Math.min(cycleLen - 4, estimatedOvDay + 1),
  );

  // 1. Menstrual phase dates: Day 1 to Day 5
  const menstrualStartDate = cycleStart;
  const menstrualEndDate = addDays(cycleStart, 4);

  // 2. Follicular phase dates: Day 6 to Day before fertile window
  const follicularStartDate = addDays(cycleStart, 5);
  const follicularEndDayNum = Math.max(5, fertileStartDay - 2);
  const follicularEndDate = addDays(cycleStart, follicularEndDayNum);

  // 3. Ovulation window dates & peak date
  const ovWindowStartDate = addDays(cycleStart, fertileStartDay - 1);
  const ovWindowEndDate = addDays(cycleStart, fertileEndDay - 1);
  const ovPeakDate =
    estimatedOvulationDate ?? addDays(cycleStart, estimatedOvDay - 1);

  // 4. Luteal phase dates: Day after fertile window to day before next period
  const lutealStartDate = addDays(cycleStart, fertileEndDay);
  const lutealEndDate = addDays(nextPeriod, -1);

  const schedule: CyclePhaseSchedule = {
    menstrual: {
      startDate: menstrualStartDate,
      endDate: menstrualEndDate,
      dateRangeText: formatDateRangeTR(menstrualStartDate, menstrualEndDate),
    },
    follicular: {
      startDate: follicularStartDate,
      endDate: follicularEndDate,
      dateRangeText:
        compareISODate(follicularStartDate, follicularEndDate) <= 0
          ? formatDateRangeTR(follicularStartDate, follicularEndDate)
          : "—",
    },
    ovulationWindow: {
      startDate: ovWindowStartDate,
      endDate: ovWindowEndDate,
      dateRangeText: formatDateRangeTR(ovWindowStartDate, ovWindowEndDate),
    },
    ovulationPeakDate: ovPeakDate,
    ovulationPeakText: formatISODateTR(ovPeakDate, true),
    luteal: {
      startDate: lutealStartDate,
      endDate: lutealEndDate,
      dateRangeText: formatDateRangeTR(lutealStartDate, lutealEndDate),
    },
    nextPeriodDate: nextPeriod,
    nextPeriodText: formatISODateTR(nextPeriod, true),
    daysUntilOvulation: daysBetween(selectedDate, ovPeakDate),
  };

  const isBleedingActive = Boolean(bleeding && bleeding !== "spotting");
  const isPostOvulatory = Boolean(
    sensiplan?.doubleCheck.isPostOvulatoryInfertile,
  );

  // 1. Menstrual Phase
  if (
    isBleedingActive ||
    (currentCycleDay !== undefined &&
      currentCycleDay <= 5 &&
      !isPostOvulatory)
  ) {
    const dayStr =
      currentCycleDay !== undefined
        ? `Adetin ${currentCycleDay}. günü`
        : "Adet dönemi";
    return {
      key: "menstrual",
      name: "Menstrüasyon Fazı",
      shortName: "Menstrüasyon",
      color: "var(--accent-primary)",
      bg: "var(--accent-surface)",
      border: "rgba(224, 109, 122, 0.28)",
      phaseDayText: dayStr,
      dateRangeText: schedule.menstrual.dateRangeText,
      timingSummary: `Foliküler faz başlangıcı: ${formatISODateTR(schedule.follicular.startDate, true)}`,
      hormoneInfo:
        "Östrojen ve progesteron en düşük düzeyde.",
      fertilityInfo:
        "Düşük gebelik olasılığı (erken ovülasyon istisnaları hariç).",
      schedule,
    };
  }

  // 2. Luteal Phase (Post-ovulatory)
  const isPastFertileWindow =
    currentCycleDay !== undefined && currentCycleDay > fertileEndDay;
  const isOvulationCompleted =
    currentCycleDay !== undefined && currentCycleDay > estimatedOvDay + 1;
  const isStatisticallyLuteal =
    !sensiplan && (isPastFertileWindow || isOvulationCompleted);

  if (isPostOvulatory || isStatisticallyLuteal) {
    const firstHighDate = sensiplan?.temperature.firstHighDayDate;
    const lutealDay = firstHighDate
      ? Math.max(1, daysBetween(firstHighDate, selectedDate) + 1)
      : currentCycleDay
        ? Math.max(1, currentCycleDay - estimatedOvDay)
        : undefined;
    const dayStr = lutealDay
      ? `Luteal fazın ${lutealDay}. günü`
      : "Luteal faz";
    const untilPeriodStr =
      daysUntilPeriod !== undefined
        ? ` · Adete ${Math.max(0, daysUntilPeriod)} gün`
        : "";

    const fertilityMsg = isPostOvulatory
      ? "Sensiplan kuralına göre ovülasyon doğrulandı."
      : "Yumurtlama penceresi tamamlandı.";

    return {
      key: "luteal",
      name: "Luteal Faz",
      shortName: "Luteal",
      color: "var(--luteal-color)",
      bg: "var(--luteal-surface)",
      border: "rgba(143, 132, 216, 0.28)",
      phaseDayText: `${dayStr}${untilPeriodStr}`,
      dateRangeText: schedule.luteal.dateRangeText,
      timingSummary: `Sonraki tahmini adet: ${schedule.nextPeriodText}`,
      hormoneInfo:
        "Progesteron baskın, bazal vücut ısısı yüksek seyreder.",
      fertilityInfo: fertilityMsg,
      schedule,
    };
  }

  // 3. Ovulation Phase
  const isInFertileWindow =
    (sensiplan?.overallFertilityState === "fertile" &&
      currentCycleDay !== undefined &&
      currentCycleDay >= fertileStartDay) ||
    (currentCycleDay !== undefined &&
      currentCycleDay >= fertileStartDay &&
      currentCycleDay <= fertileEndDay);

  if (
    isInFertileWindow ||
    (currentCycleDay !== undefined &&
      Math.abs(currentCycleDay - estimatedOvDay) <= 1) ||
    (sensiplan?.overallFertilityState === "fertile" && isOvulationCompleted)
  ) {
    const isPeak = currentCycleDay === estimatedOvDay;
    const dayStr = isPeak
      ? `Tahmini yumurtlama günü (${schedule.ovulationPeakText})`
      : currentCycleDay !== undefined
        ? `Doğurgan pencere (${currentCycleDay}. gün)`
        : "Ovülasyon dönemi";

    return {
      key: "ovulation",
      name: "Ovülasyon Fazı",
      shortName: "Ovülasyon",
      color: "var(--ovulation-color)",
      bg: "var(--ovulation-surface)",
      border: "rgba(228, 120, 164, 0.28)",
      phaseDayText: dayStr,
      dateRangeText: schedule.ovulationWindow.dateRangeText,
      timingSummary: `Tahmini ovülasyon: ${schedule.ovulationPeakText}`,
      hormoneInfo: "Östrojen ve LH yükselişte.",
      fertilityInfo: "Yüksek gebelik olasılığı (doğurgan pencere açık).",
      schedule,
    };
  }

  // 4. Follicular Phase
  const dayStr =
    currentCycleDay !== undefined
      ? `Foliküler faz (${currentCycleDay}. gün)`
      : "Foliküler faz";
  return {
    key: "follicular",
    name: "Foliküler Faz",
    shortName: "Foliküler",
    color: "var(--fertile-color)",
    bg: "var(--fertile-surface)",
    border: "rgba(78, 184, 137, 0.28)",
    phaseDayText: dayStr,
    dateRangeText: schedule.follicular.dateRangeText,
    timingSummary:
      schedule.daysUntilOvulation > 0
        ? `Ovülasyona tahmini ${schedule.daysUntilOvulation} gün`
        : `Tahmini ovülasyon: ${schedule.ovulationPeakText}`,
    hormoneInfo: "FSH ve östrojen kademeli olarak yükseliyor.",
    fertilityInfo: sensiplan?.preOvulatory.isPreOvulatoryInfertile
      ? "Ovülasyon öncesi düşük olasılık."
      : "Yumurtlama penceresi yaklaşıyor.",
    schedule,
  };
}
