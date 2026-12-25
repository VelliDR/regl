import {
  BleedingIntensity,
  CentiCelsius,
  CervixRecord,
  DayEntry,
  DisturbanceType,
  MucusAppearance,
  MucusSensation,
} from "../../core/types";
import {
  CyclePhaseDetails,
  CyclePhaseKey,
  PHASE_GUIDE_DATA,
} from "../phaseSchedule";
import { STRINGS } from "../strings.tr";
import { Chip } from "./Chip";
import {
  IconActivity,
  IconBook,
  IconCalendar,
  IconCervix,
  IconCheck,
  IconDroplet,
  IconHeart,
  IconMinus,
  IconMood,
  IconMucus,
  IconNote,
  IconPlus,
  IconThermometer,
  IconX,
  PhaseIcon,
} from "./Icons";

export type ActiveSheetType =
  | "bleeding"
  | "bbt"
  | "mucus"
  | "cervix"
  | "symptoms"
  | "mood"
  | "sex"
  | "note"
  | "phase_info"
  | null;

interface TodaySheetsProps {
  readonly activeSheet: ActiveSheetType;
  readonly onClose: () => void;
  readonly onSwitchSheet: (sheet: ActiveSheetType) => void;
  readonly saveCurrent: (patch: Partial<DayEntry>) => void;

  // Bleeding
  readonly bleeding: BleedingIntensity | undefined;
  readonly onBleedingToggle: (val: BleedingIntensity) => void;
  readonly cycleOverride: boolean;
  readonly setCycleOverride: (val: boolean) => void;

  // BBT
  readonly hasBbt: boolean;
  readonly setHasBbt: (val: boolean) => void;
  readonly bbtValue: number;
  readonly setBbtValue: (val: number) => void;
  readonly bbtTime: string;
  readonly setBbtTime: (val: string) => void;
  readonly bbtExcluded: boolean;
  readonly setBbtExcluded: (val: boolean) => void;
  readonly disturbances: readonly DisturbanceType[];
  readonly onDisturbanceToggle: (d: DisturbanceType) => void;
  readonly onBbtStep: (step: number) => void;
  readonly clampBbt: (val: number) => number;

  // Mucus
  readonly mucusSens: MucusSensation | undefined;
  readonly setMucusSens: (val: MucusSensation | undefined) => void;
  readonly mucusApp: MucusAppearance | undefined;
  readonly setMucusApp: (val: MucusAppearance | undefined) => void;
  readonly hasSavedMucus: boolean;

  // Cervix
  readonly cervix: CervixRecord | undefined;
  readonly onCervixUpdate: (next: CervixRecord | undefined) => void;

  // Symptoms & Mood
  readonly symptoms: readonly string[];
  readonly onSymptomToggle: (sym: string) => void;
  readonly mood: readonly string[];
  readonly onMoodToggle: (m: string) => void;

  // Sex & Note
  readonly sex: "none" | "protected" | "unprotected" | undefined;
  readonly setSex: (val: "none" | "protected" | "unprotected" | undefined) => void;
  readonly note: string;
  readonly onNoteChange: (val: string) => void;
  readonly onNoteBlur: () => void;

  // Phase Info
  readonly inspectedPhase: CyclePhaseKey;
  readonly setInspectedPhase: (key: CyclePhaseKey) => void;
  readonly phaseDetails: CyclePhaseDetails;
}

export function TodaySheets(props: TodaySheetsProps) {
  const { activeSheet, onClose, saveCurrent } = props;
  if (activeSheet === null) return null;

  const updateCervixField = (patch: Partial<CervixRecord>) => {
    const merged: CervixRecord = {
      ...(props.cervix ?? {}),
      ...patch,
    };
    const cleaned: CervixRecord = {
      ...(merged.position ? { position: merged.position } : {}),
      ...(merged.firmness ? { firmness: merged.firmness } : {}),
      ...(merged.opening ? { opening: merged.opening } : {}),
    };
    if (!cleaned.position && !cleaned.firmness && !cleaned.opening) {
      props.onCervixUpdate(undefined);
    } else {
      props.onCervixUpdate(cleaned);
    }
  };

  const renderSheetHeader = () => {
    switch (activeSheet) {
      case "bleeding":
        return (
          <>
            <IconDroplet size={18} color="var(--accent-primary)" />
            <span>{STRINGS.today.bleeding}</span>
          </>
        );
      case "bbt":
        return (
          <>
            <IconThermometer size={18} color="var(--fertile-color)" />
            <span>{STRINGS.today.bbt}</span>
          </>
        );
      case "mucus":
        return (
          <>
            <IconMucus size={18} color="var(--fertile-color)" />
            <span>{STRINGS.today.mucus}</span>
          </>
        );
      case "cervix":
        return (
          <>
            <IconCervix size={18} color="var(--ovulation-color)" />
            <span>{STRINGS.today.cervix}</span>
          </>
        );
      case "symptoms":
        return (
          <>
            <IconActivity size={18} color="var(--accent-primary)" />
            <span>{STRINGS.today.symptoms}</span>
          </>
        );
      case "mood":
        return (
          <>
            <IconMood size={18} color="var(--luteal-color)" />
            <span>{STRINGS.today.mood}</span>
          </>
        );
      case "sex":
        return (
          <>
            <IconHeart size={18} color="var(--accent-primary)" />
            <span>{STRINGS.today.sex}</span>
          </>
        );
      case "note":
        return (
          <>
            <IconNote size={18} color="var(--text-secondary)" />
            <span>{STRINGS.today.notes}</span>
          </>
        );
      case "phase_info":
        return (
          <>
            <IconBook size={18} color="var(--accent-primary)" />
            <span>Döngü Fazları Rehberi</span>
          </>
        );
    }
  };

  return (
    <div
      className="sheet-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="sheet-container"
        role="dialog"
        aria-modal="true"
        aria-label="Günlük kayıt çekmecesi"
      >
        {/* Drag Handle */}
        <div
          style={{
            width: "36px",
            height: "4px",
            backgroundColor: "var(--border-strong)",
            borderRadius: "2px",
            margin: "0 auto 14px",
          }}
        />

        {/* Sheet Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "16px",
            paddingBottom: "12px",
            borderBottom: "1px solid var(--border-subtle)",
          }}
        >
          <h3
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "16px",
              fontWeight: "700",
              color: "var(--text-primary)",
            }}
          >
            {renderSheetHeader()}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="icon-btn"
            style={{
              width: "34px",
              height: "34px",
              backgroundColor: "var(--bg-elevated)",
              color: "var(--text-secondary)",
            }}
          >
            <IconX size={16} />
          </button>
        </div>

        {/* Bleeding */}
        {activeSheet === "bleeding" && (
          <div>
            <p
              style={{
                fontSize: "13px",
                color: "var(--text-secondary)",
                marginBottom: "12px",
              }}
            >
              Kanama yoğunluğunu seçin:
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {(["spotting", "light", "medium", "heavy"] as const).map(
                (level) => (
                  <Chip
                    key={level}
                    label={STRINGS.bleeding[level]}
                    selected={props.bleeding === level}
                    onToggle={() => props.onBleedingToggle(level)}
                  />
                ),
              )}
            </div>

            <div
              style={{
                marginTop: "18px",
                padding: "12px",
                backgroundColor: "var(--bg-elevated)",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <label
                style={{
                  fontSize: "13px",
                  color: "var(--text-primary)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                  cursor: "pointer",
                }}
              >
                <span>Yeni döngü başlangıcı (1. gün) olarak işaretle</span>
                <span className="toggle-wrap">
                  <input
                    type="checkbox"
                    checked={props.cycleOverride}
                    onChange={(e) => {
                      const val = (e.target as HTMLInputElement).checked;
                      props.setCycleOverride(val);
                      saveCurrent({ cycleStartOverride: val || undefined });
                    }}
                  />
                  <span className="toggle-track" />
                </span>
              </label>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="btn-primary"
              style={{ marginTop: "20px" }}
            >
              <IconCheck size={16} />
              Kaydet ve Kapat
            </button>
          </div>
        )}

        {/* BBT */}
        {activeSheet === "bbt" && (
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
                padding: "10px 12px",
                backgroundColor: "var(--bg-elevated)",
                borderRadius: "var(--radius-sm)",
                marginBottom: "14px",
              }}
            >
              <label
                style={{
                  fontSize: "13px",
                  fontWeight: "600",
                  color: "var(--text-primary)",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  cursor: "pointer",
                }}
              >
                <span className="toggle-wrap">
                  <input
                    type="checkbox"
                    checked={props.hasBbt}
                    onChange={(e) => {
                      const checked = (e.target as HTMLInputElement).checked;
                      props.setHasBbt(checked);
                      saveCurrent({
                        bbt: checked
                          ? {
                              value: Math.round(
                                props.bbtValue * 100,
                              ) as CentiCelsius,
                              time: props.bbtTime,
                              ...(props.disturbances.length > 0
                                ? { disturbances: props.disturbances }
                                : {}),
                              ...(props.bbtExcluded ? { excluded: true } : {}),
                            }
                          : undefined,
                      });
                    }}
                  />
                  <span className="toggle-track" />
                </span>
                Ölçüm kaydet
              </label>

              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <label
                  htmlFor="bbt-time-input"
                  style={{ fontSize: "12px", color: "var(--text-muted)" }}
                >
                  Saat:
                </label>
                <input
                  id="bbt-time-input"
                  type="time"
                  value={props.bbtTime}
                  onChange={(e) => {
                    const t = (e.target as HTMLInputElement).value;
                    props.setBbtTime(t);
                    if (props.hasBbt) {
                      saveCurrent({
                        bbt: {
                          value: Math.round(
                            props.bbtValue * 100,
                          ) as CentiCelsius,
                          time: t,
                          ...(props.disturbances.length > 0
                            ? { disturbances: props.disturbances }
                            : {}),
                          ...(props.bbtExcluded ? { excluded: true } : {}),
                        },
                      });
                    }
                  }}
                  className="field-select"
                  style={{ fontSize: "12px", padding: "5px 8px" }}
                />
              </div>
            </div>

            {props.hasBbt && (
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "18px",
                    margin: "16px 0 10px",
                  }}
                >
                  <button
                    type="button"
                    aria-label="Sıcaklığı 0.05 azalt"
                    onClick={() => props.onBbtStep(-0.05)}
                    style={{
                      width: "44px",
                      height: "44px",
                      borderRadius: "var(--radius-full)",
                      border: "1px solid var(--border-strong)",
                      backgroundColor: "var(--bg-elevated)",
                      color: "var(--text-primary)",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                  >
                    <IconMinus size={18} />
                  </button>
                  <span
                    style={{
                      fontSize: "32px",
                      fontWeight: "800",
                      color: "var(--fertile-color)",
                      minWidth: "126px",
                      textAlign: "center",
                      letterSpacing: "-0.02em",
                    }}
                  >
                    {props.bbtValue.toFixed(2)} °C
                  </span>
                  <button
                    type="button"
                    aria-label="Sıcaklığı 0.05 artır"
                    onClick={() => props.onBbtStep(0.05)}
                    style={{
                      width: "44px",
                      height: "44px",
                      borderRadius: "var(--radius-full)",
                      border: "1px solid var(--border-strong)",
                      backgroundColor: "var(--bg-elevated)",
                      color: "var(--text-primary)",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                  >
                    <IconPlus size={18} />
                  </button>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    gap: "8px",
                    marginBottom: "16px",
                  }}
                >
                  <label
                    htmlFor="bbt-direct-input"
                    style={{ fontSize: "12px", color: "var(--text-muted)" }}
                  >
                    Hassas değer:
                  </label>
                  <input
                    id="bbt-direct-input"
                    type="number"
                    step="0.01"
                    min="35.00"
                    max="41.00"
                    value={props.bbtValue.toFixed(2)}
                    onChange={(e) => {
                      const raw = Number(
                        (e.target as HTMLInputElement).value.replace(",", "."),
                      );
                      if (!Number.isFinite(raw)) return;
                      const clamped = props.clampBbt(raw);
                      props.setBbtValue(clamped);
                      props.setHasBbt(true);
                      saveCurrent({
                        bbt: {
                          value: Math.round(clamped * 100) as CentiCelsius,
                          time: props.bbtTime,
                          ...(props.disturbances.length > 0
                            ? { disturbances: props.disturbances }
                            : {}),
                          ...(props.bbtExcluded ? { excluded: true } : {}),
                        },
                      });
                    }}
                    className="field-input"
                    style={{
                      width: "88px",
                      padding: "6px 8px",
                      fontSize: "13px",
                      fontWeight: "700",
                      textAlign: "center",
                    }}
                  />
                </div>

                <p
                  style={{
                    fontSize: "12px",
                    fontWeight: "600",
                    color: "var(--text-secondary)",
                    marginBottom: "8px",
                  }}
                >
                  {STRINGS.today.disturbances}
                </p>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "6px",
                    marginBottom: "14px",
                  }}
                >
                  {(Object.keys(STRINGS.disturbances) as DisturbanceType[]).map(
                    (dKey) => (
                      <Chip
                        key={dKey}
                        label={STRINGS.disturbances[dKey]}
                        selected={props.disturbances.includes(dKey)}
                        onToggle={() => props.onDisturbanceToggle(dKey)}
                      />
                    ),
                  )}
                </div>

                <label
                  style={{
                    fontSize: "13px",
                    color: "var(--text-secondary)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "10px",
                    padding: "10px 12px",
                    backgroundColor: "var(--bg-elevated)",
                    borderRadius: "var(--radius-sm)",
                    cursor: "pointer",
                  }}
                >
                  <span>Bu ölçümü hesaplamadan hariç tut</span>
                  <span className="toggle-wrap">
                    <input
                      type="checkbox"
                      checked={props.bbtExcluded}
                      onChange={(e) => {
                        const val = (e.target as HTMLInputElement).checked;
                        props.setBbtExcluded(val);
                        saveCurrent({
                          bbt: {
                            value: Math.round(
                              props.bbtValue * 100,
                            ) as CentiCelsius,
                            time: props.bbtTime,
                            ...(props.disturbances.length > 0
                              ? { disturbances: props.disturbances }
                              : {}),
                            ...(val ? { excluded: true } : {}),
                          },
                        });
                      }}
                    />
                    <span className="toggle-track" />
                  </span>
                </label>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="btn-primary"
              style={{ marginTop: "20px" }}
            >
              <IconCheck size={16} />
              Kaydet ve Kapat
            </button>
          </div>
        )}

        {/* Mucus */}
        {activeSheet === "mucus" && (
          <div>
            <p
              style={{
                fontSize: "12px",
                fontWeight: "600",
                color: "var(--text-secondary)",
                marginBottom: "8px",
              }}
            >
              Hissiyat
            </p>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "8px",
                marginBottom: "14px",
              }}
            >
              {(["dry", "nothing", "moist", "wet"] as MucusSensation[]).map(
                (sens) => (
                  <Chip
                    key={sens}
                    label={STRINGS.mucusSensation[sens]}
                    selected={props.mucusSens === sens}
                    activeColor="var(--fertile-color)"
                    onToggle={() => {
                      const next = props.mucusSens === sens ? undefined : sens;
                      props.setMucusSens(next);
                      if (next && props.mucusApp) {
                        saveCurrent({
                          mucus: {
                            sensation: next,
                            appearance: props.mucusApp,
                          },
                        });
                      } else if (!next && !props.mucusApp) {
                        saveCurrent({ mucus: undefined });
                      }
                    }}
                  />
                ),
              )}
            </div>

            <p
              style={{
                fontSize: "12px",
                fontWeight: "600",
                color: "var(--text-secondary)",
                marginBottom: "8px",
              }}
            >
              Görünüm
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {(
                [
                  "none",
                  "thick",
                  "creamy",
                  "clear",
                  "stretchy",
                ] as MucusAppearance[]
              ).map((app) => (
                <Chip
                  key={app}
                  label={STRINGS.mucusAppearance[app]}
                  selected={props.mucusApp === app}
                  activeColor="var(--fertile-color)"
                  onToggle={() => {
                    const next = props.mucusApp === app ? undefined : app;
                    props.setMucusApp(next);
                    if (props.mucusSens && next) {
                      saveCurrent({
                        mucus: {
                          sensation: props.mucusSens,
                          appearance: next,
                        },
                      });
                    } else if (!props.mucusSens && !next) {
                      saveCurrent({ mucus: undefined });
                    }
                  }}
                />
              ))}
            </div>

            {Boolean(props.mucusSens) !== Boolean(props.mucusApp) && (
              <p
                style={{
                  marginTop: "12px",
                  fontSize: "12px",
                  color: "var(--accent-primary)",
                  fontWeight: "600",
                }}
              >
                Kaydedilmesi için hem hissiyat hem görünüm seçin.
              </p>
            )}

            {(props.mucusSens || props.mucusApp || props.hasSavedMucus) && (
              <button
                type="button"
                onClick={() => {
                  props.setMucusSens(undefined);
                  props.setMucusApp(undefined);
                  saveCurrent({ mucus: undefined });
                }}
                style={{
                  marginTop: "12px",
                  background: "none",
                  border: "none",
                  color: "var(--text-muted)",
                  fontSize: "12px",
                  textDecoration: "underline",
                  cursor: "pointer",
                }}
              >
                Gözlemi temizle
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="btn-primary"
              style={{ marginTop: "20px" }}
            >
              <IconCheck size={16} />
              Kaydet ve Kapat
            </button>
          </div>
        )}

        {/* Cervix */}
        {activeSheet === "cervix" && (
          <div>
            <p
              style={{
                fontSize: "12px",
                color: "var(--text-muted)",
                marginBottom: "14px",
              }}
            >
              İsteğe bağlı ek gözlem.
            </p>

            <p
              style={{
                fontSize: "12px",
                fontWeight: "600",
                color: "var(--text-secondary)",
                marginBottom: "8px",
              }}
            >
              Konum
            </p>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "8px",
                marginBottom: "14px",
              }}
            >
              {(["low", "high"] as const).map((pos) => (
                <Chip
                  key={pos}
                  label={STRINGS.cervixPosition[pos]}
                  selected={props.cervix?.position === pos}
                  onToggle={() =>
                    updateCervixField({
                      position:
                        props.cervix?.position === pos ? undefined : pos,
                    })
                  }
                />
              ))}
            </div>

            <p
              style={{
                fontSize: "12px",
                fontWeight: "600",
                color: "var(--text-secondary)",
                marginBottom: "8px",
              }}
            >
              Sertlik
            </p>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "8px",
                marginBottom: "14px",
              }}
            >
              {(["firm", "soft"] as const).map((firm) => (
                <Chip
                  key={firm}
                  label={STRINGS.cervixFirmness[firm]}
                  selected={props.cervix?.firmness === firm}
                  onToggle={() =>
                    updateCervixField({
                      firmness:
                        props.cervix?.firmness === firm ? undefined : firm,
                    })
                  }
                />
              ))}
            </div>

            <p
              style={{
                fontSize: "12px",
                fontWeight: "600",
                color: "var(--text-secondary)",
                marginBottom: "8px",
              }}
            >
              Açıklık
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {(["closed", "open"] as const).map((open) => (
                <Chip
                  key={open}
                  label={STRINGS.cervixOpening[open]}
                  selected={props.cervix?.opening === open}
                  onToggle={() =>
                    updateCervixField({
                      opening: props.cervix?.opening === open ? undefined : open,
                    })
                  }
                />
              ))}
            </div>

            {props.cervix && (
              <button
                type="button"
                onClick={() => props.onCervixUpdate(undefined)}
                style={{
                  marginTop: "12px",
                  background: "none",
                  border: "none",
                  color: "var(--text-muted)",
                  fontSize: "12px",
                  textDecoration: "underline",
                  cursor: "pointer",
                }}
              >
                Kaydı temizle
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="btn-primary"
              style={{ marginTop: "20px" }}
            >
              <IconCheck size={16} />
              Kaydet ve Kapat
            </button>
          </div>
        )}

        {/* Symptoms */}
        {activeSheet === "symptoms" && (
          <div>
            <p
              style={{
                fontSize: "13px",
                color: "var(--text-secondary)",
                marginBottom: "12px",
              }}
            >
              Bugünkü belirtileri seçin:
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {(
                Object.keys(
                  STRINGS.symptoms,
                ) as (keyof typeof STRINGS.symptoms)[]
              ).map((symKey) => (
                <Chip
                  key={symKey}
                  label={STRINGS.symptoms[symKey]}
                  selected={props.symptoms.includes(symKey)}
                  onToggle={() => props.onSymptomToggle(symKey)}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="btn-primary"
              style={{ marginTop: "20px" }}
            >
              <IconCheck size={16} />
              Kaydet ve Kapat
            </button>
          </div>
        )}

        {/* Mood */}
        {activeSheet === "mood" && (
          <div>
            <p
              style={{
                fontSize: "13px",
                color: "var(--text-secondary)",
                marginBottom: "12px",
              }}
            >
              Bugün nasıl hissediyorsunuz?
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {(Object.keys(STRINGS.mood) as (keyof typeof STRINGS.mood)[]).map(
                (mKey) => (
                  <Chip
                    key={mKey}
                    label={STRINGS.mood[mKey]}
                    selected={props.mood.includes(mKey)}
                    activeColor="var(--luteal-color)"
                    onToggle={() => props.onMoodToggle(mKey)}
                  />
                ),
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="btn-primary"
              style={{ marginTop: "20px" }}
            >
              <IconCheck size={16} />
              Kaydet ve Kapat
            </button>
          </div>
        )}

        {/* Sex */}
        {activeSheet === "sex" && (
          <div>
            <p
              style={{
                fontSize: "13px",
                color: "var(--text-secondary)",
                marginBottom: "12px",
              }}
            >
              Cinsel aktivite durumu:
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {(["none", "protected", "unprotected"] as const).map((sVal) => (
                <Chip
                  key={sVal}
                  label={STRINGS.sex[sVal]}
                  selected={props.sex === sVal}
                  onToggle={() => {
                    const next = props.sex === sVal ? undefined : sVal;
                    props.setSex(next);
                    saveCurrent({ sex: next });
                  }}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="btn-primary"
              style={{ marginTop: "20px" }}
            >
              <IconCheck size={16} />
              Kaydet ve Kapat
            </button>
          </div>
        )}

        {/* Note */}
        {activeSheet === "note" && (
          <div>
            <p
              style={{
                fontSize: "13px",
                color: "var(--text-secondary)",
                marginBottom: "10px",
              }}
            >
              Bugüne dair notunuz:
            </p>
            <textarea
              value={props.note}
              placeholder="Not ekleyin..."
              onInput={(e) => {
                props.onNoteChange((e.target as HTMLTextAreaElement).value);
              }}
              onBlur={props.onNoteBlur}
              className="field-input"
              style={{
                minHeight: "110px",
                resize: "vertical",
                lineHeight: "1.5",
              }}
            />

            <button
              type="button"
              onClick={onClose}
              className="btn-primary"
              style={{ marginTop: "20px" }}
            >
              <IconCheck size={16} />
              Kaydet ve Kapat
            </button>
          </div>
        )}

        {/* Phase Info Guide */}
        {activeSheet === "phase_info" && (
          <div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, 1fr)",
                gap: "6px",
                marginBottom: "16px",
              }}
            >
              {(
                ["menstrual", "follicular", "ovulation", "luteal"] as const
              ).map((pKey) => {
                const item = PHASE_GUIDE_DATA[pKey];
                const isSelected = props.inspectedPhase === pKey;
                return (
                  <button
                    key={pKey}
                    type="button"
                    onClick={() => props.setInspectedPhase(pKey)}
                    style={{
                      padding: "9px 4px",
                      border: isSelected
                        ? `1.5px solid ${item.color}`
                        : "1px solid var(--border-subtle)",
                      borderRadius: "var(--radius-sm)",
                      backgroundColor: isSelected
                        ? `${item.color}1e`
                        : "var(--bg-elevated)",
                      color: isSelected ? item.color : "var(--text-muted)",
                      fontSize: "11px",
                      fontWeight: isSelected ? "700" : "600",
                      cursor: "pointer",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <PhaseIcon
                      phase={pKey}
                      size={17}
                      color={isSelected ? item.color : "var(--text-muted)"}
                    />
                    <span>{item.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            {(() => {
              const g = PHASE_GUIDE_DATA[props.inspectedPhase];
              const s = props.phaseDetails.schedule;
              const phaseDateRange =
                props.inspectedPhase === "menstrual"
                  ? s.menstrual.dateRangeText
                  : props.inspectedPhase === "follicular"
                    ? s.follicular.dateRangeText
                    : props.inspectedPhase === "ovulation"
                      ? `${s.ovulationWindow.dateRangeText} (Tahmini: ${s.ovulationPeakText})`
                      : s.luteal.dateRangeText;

              return (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                  }}
                >
                  <div
                    style={{
                      padding: "13px",
                      borderRadius: "var(--radius-md)",
                      backgroundColor: `${g.color}14`,
                      border: `1px solid ${g.color}38`,
                    }}
                  >
                    <h4
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        fontSize: "15px",
                        fontWeight: "700",
                        color: g.color,
                        margin: "0 0 4px",
                      }}
                    >
                      <PhaseIcon phase={props.inspectedPhase} size={17} color={g.color} />
                      <span>{g.title}</span>
                    </h4>
                    <p
                      style={{
                        fontSize: "12px",
                        color: "var(--text-secondary)",
                        margin: "0 0 10px",
                      }}
                    >
                      {g.subtitle}
                    </p>
                    <div
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        backgroundColor: "var(--bg-surface)",
                        padding: "5px 10px",
                        borderRadius: "var(--radius-sm)",
                        fontSize: "11.5px",
                        fontWeight: "600",
                        color: "var(--text-primary)",
                        border: "1px solid var(--border-subtle)",
                      }}
                    >
                      <IconCalendar size={13} color={g.color} />
                      <span>Bu döngüde: {phaseDateRange}</span>
                    </div>
                  </div>

                  <div
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      padding: "12px",
                      borderRadius: "var(--radius-sm)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <strong
                      style={{
                        fontSize: "12px",
                        color: "var(--text-primary)",
                        display: "block",
                        marginBottom: "4px",
                      }}
                    >
                      Hormonal Durum
                    </strong>
                    <p
                      style={{
                        fontSize: "12.5px",
                        color: "var(--text-secondary)",
                        lineHeight: "1.45",
                        margin: 0,
                      }}
                    >
                      {g.hormones}
                    </p>
                  </div>

                  <div
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      padding: "12px",
                      borderRadius: "var(--radius-sm)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <strong
                      style={{
                        fontSize: "12px",
                        color: "var(--text-primary)",
                        display: "block",
                        marginBottom: "4px",
                      }}
                    >
                      Belirtiler ve Vücut
                    </strong>
                    <p
                      style={{
                        fontSize: "12.5px",
                        color: "var(--text-secondary)",
                        lineHeight: "1.45",
                        margin: 0,
                      }}
                    >
                      {g.body}
                    </p>
                  </div>

                  <div
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      padding: "12px",
                      borderRadius: "var(--radius-sm)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <strong
                      style={{
                        fontSize: "12px",
                        color: "var(--text-primary)",
                        display: "block",
                        marginBottom: "4px",
                      }}
                    >
                      Hareket ve Beslenme
                    </strong>
                    <p
                      style={{
                        fontSize: "12.5px",
                        color: "var(--text-secondary)",
                        lineHeight: "1.45",
                        margin: "0 0 6px",
                      }}
                    >
                      {g.exercise}
                    </p>
                    <p
                      style={{
                        fontSize: "12.5px",
                        color: "var(--text-secondary)",
                        lineHeight: "1.45",
                        margin: 0,
                      }}
                    >
                      {g.nutrition}
                    </p>
                  </div>

                  <div
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      padding: "12px",
                      borderRadius: "var(--radius-sm)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <strong
                      style={{
                        fontSize: "12px",
                        color: "var(--text-primary)",
                        display: "block",
                        marginBottom: "4px",
                      }}
                    >
                      Doğurganlık
                    </strong>
                    <p
                      style={{
                        fontSize: "12.5px",
                        color: "var(--text-secondary)",
                        lineHeight: "1.45",
                        margin: 0,
                      }}
                    >
                      {g.fertility}
                    </p>
                  </div>
                </div>
              );
            })()}

            <button
              type="button"
              onClick={onClose}
              className="btn-primary"
              style={{ marginTop: "18px" }}
            >
              Anladım
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
