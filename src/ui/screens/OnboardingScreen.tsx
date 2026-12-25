import { useState } from "preact/hooks";
import {
  getLocalTodayISO,
  persistDayEntry,
  persistSettings,
  reloadAppState,
  resumeAutoLockAfterExternalPicker,
  settingsSignal,
  suspendAutoLockForExternalPicker,
} from "../../app/state";
import { addDays, compareISODate, parseISODate } from "../../core/date";
import { BleedingIntensity, DayEntry, ISODate } from "../../core/types";
import {
  decryptVaultBackup,
  importBackup,
  isEncryptedVaultString,
  validateBackupString,
} from "../../data/backup";
import type { ValidatedBackupPayload } from "../../data/schemas";
import {
  BrandMark,
  IconAlert,
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconDroplet,
  IconEyeOff,
  IconLock,
  IconSmartphone,
  IconThermometer,
  IconUpload,
  IconWifiOff,
} from "../components/Icons";
import { STRINGS } from "../strings.tr";

interface OnboardingScreenProps {
  readonly onFinish: () => void;
}

const INITIAL_PERIOD_FLOW: readonly BleedingIntensity[] = [
  "heavy",
  "heavy",
  "medium",
  "light",
];

export function OnboardingScreen({ onFinish }: OnboardingScreenProps) {
  const currentSettings = settingsSignal.value;

  const [step, setStep] = useState<number>(0);
  const [trackingMode, setTrackingMode] = useState<"basic" | "symptothermal">(
    currentSettings.trackingMode,
  );
  const [goal, setGoal] = useState<
    "avoid_pregnancy" | "conceive" | "track_only"
  >(currentSettings.goal ?? "track_only");
  const [defaultCycleLength, setDefaultCycleLength] = useState<number>(
    currentSettings.defaultCycleLength,
  );
  const [cycleLenInput, setCycleLenInput] = useState<string>(
    String(currentSettings.defaultCycleLength),
  );

  const [lastPeriodDate, setLastPeriodDate] = useState<string>("");
  const [prevPeriodDate, setPrevPeriodDate] = useState<string>("");
  const [formError, setFormError] = useState<string | null>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [pendingVault, setPendingVault] = useState<string | null>(null);
  const [vaultPass, setVaultPass] = useState<string>("");

  const seedInitialPeriod = async (
    startDate: ISODate,
    maxEndExclusive: ISODate | undefined,
    today: ISODate,
    baseTs: number,
  ) => {
    for (let offset = 0; offset < INITIAL_PERIOD_FLOW.length; offset++) {
      const targetDate = addDays(startDate, offset);
      if (compareISODate(targetDate, today) > 0) break;
      if (maxEndExclusive && compareISODate(targetDate, maxEndExclusive) >= 0) {
        break;
      }
      const entry: DayEntry = {
        date: targetDate,
        bleeding: INITIAL_PERIOD_FLOW[offset]!,
        updatedAt: baseTs + offset,
      };
      await persistDayEntry(entry);
    }
  };

  const handleComplete = async (includeHistory: boolean) => {
    setFormError(null);
    const today = getLocalTodayISO();
    const safeCycleLen =
      Number.isInteger(defaultCycleLength) &&
      defaultCycleLength >= 20 &&
      defaultCycleLength <= 45
        ? defaultCycleLength
        : 28;

    let parsedLast: ISODate | undefined;
    let parsedPrev: ISODate | undefined;

    if (includeHistory) {
      if (lastPeriodDate) {
        try {
          parsedLast = parseISODate(lastPeriodDate);
        } catch {
          setFormError("Geçersiz son adet tarihi.");
          return;
        }
        if (compareISODate(parsedLast, today) > 0) {
          setFormError("Son adet tarihi gelecekte olamaz.");
          return;
        }
      }

      if (prevPeriodDate) {
        try {
          parsedPrev = parseISODate(prevPeriodDate);
        } catch {
          setFormError("Geçersiz önceki adet tarihi.");
          return;
        }
        if (compareISODate(parsedPrev, today) > 0) {
          setFormError("Önceki adet tarihi gelecekte olamaz.");
          return;
        }
        if (parsedLast && compareISODate(parsedPrev, parsedLast) >= 0) {
          setFormError(
            "Önceki adet başlangıcı, son adet tarihinden daha eski olmalıdır.",
          );
          return;
        }
      }
    }

    await persistSettings({
      ...currentSettings,
      trackingMode,
      goal,
      defaultCycleLength: safeCycleLen,
      onboardingCompleted: true,
    });

    if (includeHistory) {
      const now = Date.now();
      if (parsedLast) {
        await seedInitialPeriod(parsedLast, undefined, today, now);
      }
      if (parsedPrev) {
        await seedInitialPeriod(parsedPrev, parsedLast, today, now - 10_000);
      }
    }

    onFinish();
  };

  const finishImport = async (payload: ValidatedBackupPayload) => {
    const summary = await importBackup(payload, "merge");
    await reloadAppState();
    await persistSettings({
      ...settingsSignal.value,
      onboardingCompleted: true,
    });
    setImportStatus(`Yedek yüklendi (${summary.importedCount} gün).`);
    onFinish();
  };

  const handleOnboardingImport = async (e: Event) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    resumeAutoLockAfterExternalPicker();
    if (!file) return;

    try {
      const fileName = file.name.toLowerCase();
      if (fileName.endsWith(".pc") || fileName.endsWith(".bak")) {
        setImportStatus("Period Calendar yedeği dönüştürülüyor...");
        const bytes = new Uint8Array(await file.arrayBuffer());
        const { convertPeriodCalendarToRegl } = await import(
          "../../data/periodCalendarMigration"
        );
        const payload = await convertPeriodCalendarToRegl(bytes);
        await finishImport(payload);
      } else {
        const text = await file.text();
        if (fileName.endsWith(".reglvault") || isEncryptedVaultString(text)) {
          setPendingVault(text);
          setVaultPass("");
          setImportStatus("Şifreli yedek seçildi. Parolayı girin.");
          return;
        }
        const payload = validateBackupString(text);
        await finishImport(payload);
      }
    } catch (err) {
      setImportStatus(`İçe aktarma hatası: ${(err as Error).message}`);
    } finally {
      input.value = "";
    }
  };

  const handleDecryptOnboardingVault = async (e: Event) => {
    e.preventDefault();
    if (!pendingVault || !vaultPass) return;
    try {
      const payload = await decryptVaultBackup(pendingVault, vaultPass);
      setPendingVault(null);
      setVaultPass("");
      await finishImport(payload);
    } catch (err) {
      setImportStatus(`Şifre çözme hatası: ${(err as Error).message}`);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "28px 20px",
        maxWidth: "460px",
        margin: "0 auto",
      }}
    >
      {/* Step Progress Indicator */}
      <div
        aria-label={`Adım ${step + 1} / 3`}
        style={{
          display: "flex",
          justifyContent: "center",
          gap: "8px",
          marginBottom: "28px",
        }}
      >
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            style={{
              width: step === i ? "28px" : "8px",
              height: "6px",
              borderRadius: "var(--radius-full)",
              backgroundColor:
                step >= i ? "var(--accent-primary)" : "var(--border-strong)",
              transition: "width 0.2s ease, background-color 0.2s ease",
            }}
          />
        ))}
      </div>

      {/* Step 0: Welcome & Privacy */}
      {step === 0 && (
        <div style={{ textAlign: "center" }}>
          <div style={{ marginBottom: "18px" }}>
            <BrandMark size={64} />
          </div>
          <h1
            style={{
              fontSize: "24px",
              fontWeight: "800",
              color: "var(--text-primary)",
              letterSpacing: "-0.02em",
              marginBottom: "8px",
            }}
          >
            Hoş Geldiniz
          </h1>
          <p
            style={{
              fontSize: "14.5px",
              color: "var(--text-secondary)",
              lineHeight: "1.55",
              marginBottom: "24px",
            }}
          >
            Döngünüzü ve belirtilerinizi sade, çevrimdışı bir arayüzde takip
            edin.
          </p>

          <div
            className="surface-card"
            style={{
              textAlign: "left",
              marginBottom: "28px",
              display: "flex",
              flexDirection: "column",
              gap: "14px",
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", gap: "12px" }}>
              <span
                className="glance-icon-badge"
                style={{
                  backgroundColor: "var(--fertile-surface)",
                  color: "var(--fertile-color)",
                  width: "32px",
                  height: "32px",
                }}
              >
                <IconSmartphone size={16} />
              </span>
              <div>
                <strong style={{ fontSize: "13.5px", color: "var(--text-primary)" }}>
                  Yalnızca cihazınızda
                </strong>
                <p style={{ fontSize: "12.5px", color: "var(--text-secondary)", marginTop: "2px" }}>
                  Kayıtlarınız sunucuya gönderilmez, sadece bu cihazda saklanır.
                </p>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "flex-start", gap: "12px" }}>
              <span
                className="glance-icon-badge"
                style={{
                  backgroundColor: "var(--accent-surface)",
                  color: "var(--accent-primary)",
                  width: "32px",
                  height: "32px",
                }}
              >
                <IconEyeOff size={16} />
              </span>
              <div>
                <strong style={{ fontSize: "13.5px", color: "var(--text-primary)" }}>
                  Hesap ve reklam yok
                </strong>
                <p style={{ fontSize: "12.5px", color: "var(--text-secondary)", marginTop: "2px" }}>
                  Üyelik gerektirmez, üçüncü taraf izleyici barındırmaz.
                </p>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "flex-start", gap: "12px" }}>
              <span
                className="glance-icon-badge"
                style={{
                  backgroundColor: "var(--luteal-surface)",
                  color: "var(--luteal-color)",
                  width: "32px",
                  height: "32px",
                }}
              >
                <IconWifiOff size={16} />
              </span>
              <div>
                <strong style={{ fontSize: "13.5px", color: "var(--text-primary)" }}>
                  Çevrimdışı çalışır
                </strong>
                <p style={{ fontSize: "12.5px", color: "var(--text-secondary)", marginTop: "2px" }}>
                  İnternet bağlantısı olmadan tüm özellikleriyle kullanılabilir.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setStep(1)}
            className="btn-primary"
          >
            <span>Başlayalım</span>
            <IconArrowRight size={17} />
          </button>

          <label
            className="btn-secondary"
            style={{
              marginTop: "10px",
              borderRadius: "var(--radius-full)",
              cursor: "pointer",
            }}
          >
            <IconUpload size={16} />
            <span>Mevcut yedekten geri yükle</span>
            <input
              type="file"
              accept=".json,.reglvault,.pc,.bak"
              onClick={() => suspendAutoLockForExternalPicker()}
              onChange={handleOnboardingImport}
              style={{ display: "none" }}
            />
          </label>

          {pendingVault && (
            <form
              onSubmit={handleDecryptOnboardingVault}
              className="surface-card"
              style={{
                marginTop: "12px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                borderColor: "var(--accent-primary)",
              }}
            >
              <input
                type="password"
                placeholder="Yedek parolası"
                value={vaultPass}
                onInput={(e) =>
                  setVaultPass((e.target as HTMLInputElement).value)
                }
                className="field-input"
              />
              <button type="submit" className="btn-primary">
                <IconLock size={15} />
                <span>Çöz ve İçe Aktar</span>
              </button>
            </form>
          )}

          {importStatus && (
            <p
              style={{
                marginTop: "10px",
                fontSize: "12.5px",
                color: "var(--accent-primary)",
                fontWeight: "600",
              }}
            >
              {importStatus}
            </p>
          )}
        </div>
      )}

      {/* Step 1: Mode & Goal */}
      {step === 1 && (
        <div>
          <button
            type="button"
            onClick={() => setStep(0)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              background: "none",
              border: "none",
              color: "var(--text-muted)",
              fontSize: "13px",
              fontWeight: "600",
              cursor: "pointer",
              marginBottom: "14px",
            }}
          >
            <IconArrowLeft size={15} />
            <span>Geri</span>
          </button>

          <h2
            style={{
              fontSize: "20px",
              fontWeight: "800",
              color: "var(--text-primary)",
              marginBottom: "6px",
            }}
          >
            Takip Modu
          </h2>
          <p
            style={{
              fontSize: "13.5px",
              color: "var(--text-muted)",
              marginBottom: "20px",
            }}
          >
            Dilediğiniz zaman Ayarlar&apos;dan değiştirebilirsiniz.
          </p>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "10px",
              marginBottom: "20px",
            }}
          >
            <button
              type="button"
              onClick={() => setTrackingMode("symptothermal")}
              className="surface-card"
              style={{
                textAlign: "left",
                borderColor:
                  trackingMode === "symptothermal"
                    ? "var(--accent-primary)"
                    : "var(--border-subtle)",
                borderWidth: trackingMode === "symptothermal" ? "1.5px" : "1px",
                backgroundColor:
                  trackingMode === "symptothermal"
                    ? "var(--accent-surface)"
                    : "var(--bg-surface)",
                cursor: "pointer",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  marginBottom: "6px",
                }}
              >
                <IconThermometer size={19} color="var(--fertile-color)" />
                <strong
                  style={{ fontSize: "14.5px", color: "var(--text-primary)" }}
                >
                  Semptotermal
                </strong>
              </div>
              <p
                style={{
                  fontSize: "12.5px",
                  color: "var(--text-secondary)",
                  lineHeight: "1.45",
                }}
              >
                Vücut ısısı (BBT) ve servikal mukus gözlemleriyle Sensiplan
                takibi.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setTrackingMode("basic")}
              className="surface-card"
              style={{
                textAlign: "left",
                borderColor:
                  trackingMode === "basic"
                    ? "var(--accent-primary)"
                    : "var(--border-subtle)",
                borderWidth: trackingMode === "basic" ? "1.5px" : "1px",
                backgroundColor:
                  trackingMode === "basic"
                    ? "var(--accent-surface)"
                    : "var(--bg-surface)",
                cursor: "pointer",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  marginBottom: "6px",
                }}
              >
                <IconDroplet size={19} color="var(--accent-primary)" />
                <strong
                  style={{ fontSize: "14.5px", color: "var(--text-primary)" }}
                >
                  Temel Takip
                </strong>
              </div>
              <p
                style={{
                  fontSize: "12.5px",
                  color: "var(--text-secondary)",
                  lineHeight: "1.45",
                }}
              >
                Sadece adet günleri, belirtiler ve tahmini tarihler.
              </p>
            </button>
          </div>

          <div className="surface-card" style={{ marginBottom: "24px" }}>
            <p
              style={{
                fontSize: "13px",
                fontWeight: "700",
                color: "var(--text-primary)",
                marginBottom: "10px",
              }}
            >
              Takip Amacınız
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {(["track_only", "avoid_pregnancy", "conceive"] as const).map(
                (goalId) => {
                  const selected = goal === goalId;
                  return (
                    <button
                      key={goalId}
                      type="button"
                      onClick={() => setGoal(goalId)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "10px 12px",
                        borderRadius: "var(--radius-sm)",
                        border: selected
                          ? "1px solid var(--accent-primary)"
                          : "1px solid var(--border-subtle)",
                        backgroundColor: selected
                          ? "var(--accent-surface)"
                          : "var(--bg-elevated)",
                        color: selected
                          ? "var(--text-primary)"
                          : "var(--text-secondary)",
                        fontSize: "13px",
                        fontWeight: selected ? "700" : "500",
                        cursor: "pointer",
                        textAlign: "left",
                      }}
                    >
                      <span>{STRINGS.goals[goalId]}</span>
                      {selected && (
                        <IconCheck size={15} color="var(--accent-primary)" />
                      )}
                    </button>
                  );
                },
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setStep(2)}
            className="btn-primary"
          >
            <span>Devam Et</span>
            <IconArrowRight size={17} />
          </button>
        </div>
      )}

      {/* Step 2: Past Period History */}
      {step === 2 && (
        <div>
          <button
            type="button"
            onClick={() => setStep(1)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              background: "none",
              border: "none",
              color: "var(--text-muted)",
              fontSize: "13px",
              fontWeight: "600",
              cursor: "pointer",
              marginBottom: "14px",
            }}
          >
            <IconArrowLeft size={15} />
            <span>Geri</span>
          </button>

          <h2
            style={{
              fontSize: "20px",
              fontWeight: "800",
              color: "var(--text-primary)",
              marginBottom: "6px",
            }}
          >
            Son Adet Tarihleri
          </h2>
          <p
            style={{
              fontSize: "13.5px",
              color: "var(--text-muted)",
              marginBottom: "20px",
            }}
          >
            İsteğe bağlı. Tahminlerin ilk günden çalışması için son adet
            başlangıçlarınızı girebilirsiniz.
          </p>

          <div
            className="surface-card"
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "14px",
              marginBottom: "20px",
            }}
          >
            <div>
              <label
                htmlFor="onb-last-period"
                style={{
                  fontSize: "12.5px",
                  fontWeight: "600",
                  color: "var(--text-secondary)",
                  display: "block",
                  marginBottom: "6px",
                }}
              >
                Son adet başlangıç tarihi
              </label>
              <input
                id="onb-last-period"
                type="date"
                value={lastPeriodDate}
                onChange={(e) => {
                  setFormError(null);
                  setLastPeriodDate((e.target as HTMLInputElement).value);
                }}
                className="field-input"
              />
            </div>

            <div>
              <label
                htmlFor="onb-prev-period"
                style={{
                  fontSize: "12.5px",
                  fontWeight: "600",
                  color: "var(--text-secondary)",
                  display: "block",
                  marginBottom: "6px",
                }}
              >
                Bir önceki adet başlangıcı (isteğe bağlı)
              </label>
              <input
                id="onb-prev-period"
                type="date"
                value={prevPeriodDate}
                onChange={(e) => {
                  setFormError(null);
                  setPrevPeriodDate((e.target as HTMLInputElement).value);
                }}
                className="field-input"
              />
            </div>

            <div>
              <label
                htmlFor="onb-cycle-len"
                style={{
                  fontSize: "12.5px",
                  fontWeight: "600",
                  color: "var(--text-secondary)",
                  display: "block",
                  marginBottom: "6px",
                }}
              >
                Ortalama döngü süresi (gün)
              </label>
              <input
                id="onb-cycle-len"
                type="number"
                min="20"
                max="45"
                value={cycleLenInput}
                onInput={(e) => {
                  const raw = (e.target as HTMLInputElement).value;
                  setCycleLenInput(raw);
                  const val = Number(raw);
                  if (Number.isInteger(val) && val >= 20 && val <= 45) {
                    setDefaultCycleLength(val);
                  }
                }}
                onBlur={() => {
                  const val = Number(cycleLenInput);
                  if (!Number.isInteger(val) || val < 20 || val > 45) {
                    setCycleLenInput(String(defaultCycleLength));
                  }
                }}
                className="field-input"
                style={{
                  width: "96px",
                  fontSize: "16px",
                  fontWeight: "700",
                  textAlign: "center",
                }}
              />
            </div>
          </div>

          {formError && (
            <p
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "12.5px",
                color: "var(--accent-primary)",
                fontWeight: "600",
                marginBottom: "14px",
              }}
            >
              <IconAlert size={15} />
              <span>{formError}</span>
            </p>
          )}

          <button
            type="button"
            onClick={() => handleComplete(true)}
            className="btn-primary"
          >
            <IconCheck size={17} />
            <span>Kurulumu Tamamla</span>
          </button>

          <button
            type="button"
            onClick={() => handleComplete(false)}
            style={{
              width: "100%",
              marginTop: "10px",
              minHeight: "44px",
              background: "none",
              color: "var(--text-muted)",
              border: "none",
              fontSize: "13.5px",
              fontWeight: "600",
              cursor: "pointer",
            }}
          >
            Şimdi değil, boş başla
          </button>
        </div>
      )}
    </div>
  );
}
