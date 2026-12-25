import { useEffect, useState } from "preact/hooks";
import { exportCalendarEventToDevice } from "../../app/reminders";
import {
  changeVaultPassphrase,
  disableVaultLock,
  enableVaultLock,
  entriesSignal,
  getLocalTodayISO,
  lockApp,
  persistSettings,
  reloadAppState,
  resumeAutoLockAfterExternalPicker,
  settingsSignal,
  suspendAutoLockForExternalPicker,
  wipeAllAppData,
} from "../../app/state";
import {
  decryptVaultBackup,
  exportToCsv,
  exportToEncryptedVault,
  exportToJson,
  importBackup,
  isEncryptedVaultString,
  validateBackupString,
} from "../../data/backup";
import type { ValidatedBackupPayload } from "../../data/schemas";
import {
  createSnapshotNow,
  deleteSnapshot,
  loadSnapshots,
  LocalSnapshot,
  restoreSnapshot,
} from "../../data/snapshots";
import {
  checkAndRequestStoragePersistence,
  StorageStatus,
} from "../../data/persist";
import {
  IconAlert,
  IconArchive,
  IconBell,
  IconBook,
  IconCalendar,
  IconCheck,
  IconCheckCircle,
  IconChevronDown,
  IconDatabase,
  IconDownload,
  IconDroplet,
  IconExternalLink,
  IconFileTable,
  IconKey,
  IconLock,
  IconMinus,
  IconMonitor,
  IconMoon,
  IconPlus,
  IconRotateCcw,
  IconSettings,
  IconSun,
  IconThermometer,
  IconTrash,
  IconUnlock,
  IconUpload,
} from "../components/Icons";
import { STRINGS } from "../strings.tr";

export function SettingsScreen() {
  const settings = settingsSignal.value;
  const entries = entriesSignal.value;

  const [storageStatus, setStorageStatus] = useState<StorageStatus | null>(
    null,
  );
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [showRulesGuide, setShowRulesGuide] = useState<boolean>(false);
  const [snapshots, setSnapshots] = useState<LocalSnapshot[]>([]);
  const [cycleLenInput, setCycleLenInput] = useState<string>(
    String(settings.defaultCycleLength),
  );

  // Encrypted Vault Export / Import State
  const [showVaultExportForm, setShowVaultExportForm] =
    useState<boolean>(false);
  const [vaultExportPass, setVaultExportPass] = useState<string>("");
  const [vaultExportPassConfirm, setVaultExportPassConfirm] =
    useState<string>("");
  const [isVaultExporting, setIsVaultExporting] = useState<boolean>(false);

  const [importMode, setImportMode] = useState<"merge" | "replace">("merge");
  const [pendingVaultContent, setPendingVaultContent] = useState<string | null>(
    null,
  );
  const [vaultImportPass, setVaultImportPass] = useState<string>("");
  const [isVaultImporting, setIsVaultImporting] = useState<boolean>(false);

  // App Lock State
  const [lockPassphrase, setLockPassphrase] = useState<string>("");
  const [lockConfirmPassphrase, setLockConfirmPassphrase] =
    useState<string>("");
  const [removePassphraseInput, setRemovePassphraseInput] =
    useState<string>("");
  const [showChangePassForm, setShowChangePassForm] = useState<boolean>(false);
  const [oldPassInput, setOldPassInput] = useState<string>("");
  const [newPassInput, setNewPassInput] = useState<string>("");
  const [newPassConfirmInput, setNewPassConfirmInput] = useState<string>("");
  const [lockMessage, setLockMessage] = useState<string | null>(null);
  const [isLockLoading, setIsLockLoading] = useState<boolean>(false);
  const [showRemoveForm, setShowRemoveForm] = useState<boolean>(false);

  useEffect(() => {
    setCycleLenInput(String(settings.defaultCycleLength));
  }, [settings.defaultCycleLength]);

  useEffect(() => {
    checkAndRequestStoragePersistence().then((status) => {
      setStorageStatus(status);
    });
    loadSnapshots().then(setSnapshots);
  }, []);

  const shareOrDownloadFile = async (
    content: string,
    fileName: string,
    mimeType: string,
    shareTitle: string,
    shareText: string,
  ): Promise<"shared" | "downloaded" | "cancelled"> => {
    const file = new File([content], fileName, { type: mimeType });

    if (
      typeof navigator !== "undefined" &&
      "share" in navigator &&
      navigator.canShare &&
      navigator.canShare({ files: [file] })
    ) {
      suspendAutoLockForExternalPicker();
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          files: [file],
        });
        return "shared";
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return "cancelled";
        }
        throw err;
      } finally {
        resumeAutoLockAfterExternalPicker();
      }
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return "downloaded";
  };

  const handleExportJson = async () => {
    try {
      const jsonStr = exportToJson(entries, settings);
      const fileName = `regl-yedek-${new Date().toISOString().slice(0, 10)}.json`;
      const outcome = await shareOrDownloadFile(
        jsonStr,
        fileName,
        "application/json",
        "Regl Yedek Dosyası",
        "Döngü takip yedek dosyası.",
      );

      if (outcome === "cancelled") {
        setBackupMessage("Paylaşım iptal edildi.");
        return;
      }

      await persistSettings({
        ...settings,
        lastBackupDate: new Date().toISOString(),
      });
      setBackupMessage(
        outcome === "shared" ? "Yedek paylaşıldı." : "Yedek indirildi.",
      );
    } catch (err) {
      setBackupMessage(`Dışa aktarma hatası: ${(err as Error).message}`);
    }
  };

  const handleExportEncryptedVault = async (e: Event) => {
    e.preventDefault();
    if (vaultExportPass.length < 4 || !vaultExportPass.trim()) {
      setBackupMessage("Parola en az 4 karakter olmalıdır.");
      return;
    }
    if (vaultExportPass !== vaultExportPassConfirm) {
      setBackupMessage("Parolalar eşleşmiyor.");
      return;
    }

    setIsVaultExporting(true);
    try {
      const vaultStr = await exportToEncryptedVault(
        entries,
        settings,
        vaultExportPass,
      );
      const fileName = `regl-kasa-${new Date().toISOString().slice(0, 10)}.reglvault`;
      const outcome = await shareOrDownloadFile(
        vaultStr,
        fileName,
        "application/json",
        "Regl Şifreli Yedek",
        "Parola korumalı Regl yedek dosyası.",
      );

      if (outcome === "cancelled") {
        setBackupMessage("Paylaşım iptal edildi.");
        return;
      }

      await persistSettings({
        ...settings,
        lastBackupDate: new Date().toISOString(),
      });
      setVaultExportPass("");
      setVaultExportPassConfirm("");
      setShowVaultExportForm(false);
      setBackupMessage(
        outcome === "shared"
          ? "Şifreli yedek paylaşıldı."
          : "Şifreli yedek indirildi.",
      );
    } catch (err) {
      setBackupMessage(`Şifreli yedek hatası: ${(err as Error).message}`);
    } finally {
      setIsVaultExporting(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const csvStr = exportToCsv(entries);
      const fileName = `regl-rapor-${new Date().toISOString().slice(0, 10)}.csv`;
      const outcome = await shareOrDownloadFile(
        csvStr,
        fileName,
        "text/csv;charset=utf-8",
        "Regl Tablo Raporu (CSV)",
        "Döngü takip tablo raporu.",
      );
      if (outcome === "cancelled") {
        setBackupMessage("CSV paylaşımı iptal edildi.");
        return;
      }
      setBackupMessage("CSV raporu indirildi.");
    } catch (err) {
      setBackupMessage(`CSV hatası: ${(err as Error).message}`);
    }
  };

  const handleCreateSnapshot = async () => {
    try {
      const snap = await createSnapshotNow(entries, settings);
      setSnapshots((prev) => [snap, ...prev.filter((s) => s.id !== snap.id)]);
      setBackupMessage("Yerel yedek oluşturuldu.");
    } catch (err) {
      setBackupMessage(`Yedekleme hatası: ${(err as Error).message}`);
    }
  };

  const handleRestoreSnapshot = async (id: string) => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        "Bu yerel yedeği geri yüklemek istiyor musunuz? Mevcut kayıtlar bu yedeğe göre güncellenecek.",
      )
    ) {
      return;
    }

    try {
      const summary = await restoreSnapshot(id, "replace");
      await reloadAppState();
      setBackupMessage(`Yerel yedek geri yüklendi (${summary.importedCount} gün).`);
    } catch (err) {
      setBackupMessage(`Geri yükleme hatası: ${(err as Error).message}`);
    }
  };

  const handleDeleteSnapshot = async (id: string) => {
    try {
      await deleteSnapshot(id);
      setSnapshots((prev) => prev.filter((s) => s.id !== id));
      setBackupMessage("Yerel yedek silindi.");
    } catch (err) {
      setBackupMessage(`Silme hatası: ${(err as Error).message}`);
    }
  };

  const confirmReplaceIfNeeded = (): boolean => {
    if (importMode !== "replace") return true;
    if (typeof window === "undefined") return true;
    return window.confirm(
      "Bu seçenek mevcut tüm kayıtları silip yalnızca yedekteki verileri yükler. Devam etmek istiyor musunuz?",
    );
  };

  const handleFileImport = async (e: Event) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    resumeAutoLockAfterExternalPicker();
    if (!file) return;

    try {
      const fileName = file.name.toLowerCase();
      let payload: ValidatedBackupPayload;

      if (fileName.endsWith(".pc") || fileName.endsWith(".bak")) {
        if (!confirmReplaceIfNeeded()) return;
        setBackupMessage("Period Calendar yedeği aktarılıyor...");
        const buffer = await file.arrayBuffer();
        const rawBytes = new Uint8Array(buffer);
        const { convertPeriodCalendarToRegl } = await import(
          "../../data/periodCalendarMigration"
        );
        payload = await convertPeriodCalendarToRegl(rawBytes);
        const summary = await importBackup(payload, importMode);
        setBackupMessage(
          `Period Calendar verileri aktarıldı (${summary.importedCount} gün).`,
        );
      } else {
        const text = await file.text();
        if (fileName.endsWith(".reglvault") || isEncryptedVaultString(text)) {
          setPendingVaultContent(text);
          setVaultImportPass("");
          setBackupMessage("Şifreli dosya seçildi. Açmak için parolayı girin.");
          return;
        }
        if (!confirmReplaceIfNeeded()) return;
        payload = validateBackupString(text);
        const summary = await importBackup(payload, importMode);
        setBackupMessage(`Yedek içe aktarıldı (${summary.importedCount} gün).`);
      }
      await reloadAppState();
      loadSnapshots().then(setSnapshots).catch(() => {});
    } catch (err) {
      setBackupMessage(`İçe aktarma hatası: ${(err as Error).message}`);
    } finally {
      input.value = "";
    }
  };

  const handleDecryptAndImportVault = async (e: Event) => {
    e.preventDefault();
    if (!pendingVaultContent || !vaultImportPass) return;
    if (!confirmReplaceIfNeeded()) return;

    setIsVaultImporting(true);
    try {
      const payload = await decryptVaultBackup(
        pendingVaultContent,
        vaultImportPass,
      );
      const summary = await importBackup(payload, importMode);
      await reloadAppState();
      loadSnapshots().then(setSnapshots).catch(() => {});
      setPendingVaultContent(null);
      setVaultImportPass("");
      setBackupMessage(
        `Şifreli yedek içe aktarıldı (${summary.importedCount} gün).`,
      );
    } catch (err) {
      setBackupMessage(`Şifre çözme hatası: ${(err as Error).message}`);
    } finally {
      setIsVaultImporting(false);
    }
  };

  const handleEnableLock = async (e: Event) => {
    e.preventDefault();
    if (lockPassphrase.length < 4 || !lockPassphrase.trim()) {
      setLockMessage("Parola veya PIN en az 4 karakter olmalıdır.");
      return;
    }
    if (lockPassphrase !== lockConfirmPassphrase) {
      setLockMessage("Parolalar eşleşmiyor.");
      return;
    }

    setIsLockLoading(true);
    setLockMessage(null);
    try {
      await enableVaultLock(lockPassphrase);
      setLockPassphrase("");
      setLockConfirmPassphrase("");
      setLockMessage(STRINGS.settings.lockSaved);
    } catch (err) {
      setLockMessage(`Kilit hatası: ${(err as Error).message}`);
    } finally {
      setIsLockLoading(false);
    }
  };

  const handleDisableLock = async (e: Event) => {
    e.preventDefault();
    setIsLockLoading(true);
    setLockMessage(null);
    try {
      await disableVaultLock(removePassphraseInput);
      setRemovePassphraseInput("");
      setShowRemoveForm(false);
      setLockMessage(STRINGS.settings.lockRemoved);
    } catch {
      setLockMessage("Mevcut parola veya PIN hatalı.");
    } finally {
      setIsLockLoading(false);
    }
  };

  const handleChangePassphrase = async (e: Event) => {
    e.preventDefault();
    if (newPassInput.length < 4 || !newPassInput.trim()) {
      setLockMessage("Yeni parola veya PIN en az 4 karakter olmalıdır.");
      return;
    }
    if (newPassInput !== newPassConfirmInput) {
      setLockMessage("Yeni parolalar eşleşmiyor.");
      return;
    }

    setIsLockLoading(true);
    setLockMessage(null);
    try {
      await changeVaultPassphrase(oldPassInput, newPassInput);
      setOldPassInput("");
      setNewPassInput("");
      setNewPassConfirmInput("");
      setShowChangePassForm(false);
      setLockMessage("Parola güncellendi.");
    } catch {
      setLockMessage("Mevcut parola hatalı.");
    } finally {
      setIsLockLoading(false);
    }
  };

  const handleLockNow = () => {
    lockApp();
  };

  const handleRerunWizard = async () => {
    await persistSettings({
      ...settings,
      onboardingCompleted: false,
    });
  };

  const handleWipeAllData = async () => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        "Tüm döngü kayıtları, yerel yedekler ve kilit ayarları kalıcı olarak silinecek. Devam edilsin mi?",
      )
    ) {
      return;
    }
    await wipeAllAppData();
    setSnapshots([]);
    setBackupMessage("Tüm veriler silindi.");
  };

  const stepCycleLength = (delta: number) => {
    const next = Math.min(45, Math.max(20, settings.defaultCycleLength + delta));
    setCycleLenInput(String(next));
    persistSettings({ ...settings, defaultCycleLength: next });
  };

  return (
    <div className="screen-wrap">
      <h1 className="page-title" style={{ marginBottom: "16px" }}>
        <IconSettings size={21} color="var(--accent-primary)" />
        <span>{STRINGS.settings.title}</span>
      </h1>

      {/* 1. Tracking Mode, Goal & Default Length */}
      <section className="surface-card" style={{ marginBottom: "14px" }}>
        <h2 className="section-heading" style={{ marginBottom: "12px" }}>
          {STRINGS.settings.trackingMode}
        </h2>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "8px",
            marginBottom: "16px",
          }}
        >
          <button
            type="button"
            onClick={() =>
              persistSettings({ ...settings, trackingMode: "symptothermal" })
            }
            style={{
              textAlign: "left",
              padding: "12px",
              borderRadius: "var(--radius-sm)",
              border:
                settings.trackingMode === "symptothermal"
                  ? "1.5px solid var(--accent-primary)"
                  : "1px solid var(--border-subtle)",
              backgroundColor:
                settings.trackingMode === "symptothermal"
                  ? "var(--accent-surface)"
                  : "var(--bg-elevated)",
              cursor: "pointer",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <IconThermometer size={16} color="var(--fertile-color)" />
              <strong style={{ fontSize: "13px", color: "var(--text-primary)" }}>
                {STRINGS.settings.symptothermalMode}
              </strong>
            </div>
            <p
              style={{
                fontSize: "11.5px",
                color: "var(--text-muted)",
                marginTop: "4px",
              }}
            >
              BBT, mukus ve Sensiplan
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              persistSettings({ ...settings, trackingMode: "basic" })
            }
            style={{
              textAlign: "left",
              padding: "12px",
              borderRadius: "var(--radius-sm)",
              border:
                settings.trackingMode === "basic"
                  ? "1.5px solid var(--accent-primary)"
                  : "1px solid var(--border-subtle)",
              backgroundColor:
                settings.trackingMode === "basic"
                  ? "var(--accent-surface)"
                  : "var(--bg-elevated)",
              cursor: "pointer",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <IconDroplet size={16} color="var(--accent-primary)" />
              <strong style={{ fontSize: "13px", color: "var(--text-primary)" }}>
                {STRINGS.settings.basicMode}
              </strong>
            </div>
            <p
              style={{
                fontSize: "11.5px",
                color: "var(--text-muted)",
                marginTop: "4px",
              }}
            >
              Adet ve döngü tahminleri
            </p>
          </button>
        </div>

        {/* Goal */}
        <div
          style={{
            borderTop: "1px solid var(--border-subtle)",
            paddingTop: "14px",
            marginBottom: "14px",
          }}
        >
          <p
            style={{
              fontSize: "13px",
              fontWeight: "700",
              color: "var(--text-primary)",
              marginBottom: "8px",
            }}
          >
            Takip Amacınız
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {(["track_only", "avoid_pregnancy", "conceive"] as const).map(
              (goalKey) => {
                const selected = (settings.goal ?? "track_only") === goalKey;
                return (
                  <button
                    key={goalKey}
                    type="button"
                    onClick={() => persistSettings({ ...settings, goal: goalKey })}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "9px 12px",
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
                    <span>{STRINGS.goals[goalKey]}</span>
                    {selected && (
                      <IconCheck size={15} color="var(--accent-primary)" />
                    )}
                  </button>
                );
              },
            )}
          </div>
        </div>

        {/* Default Cycle Length */}
        <div
          style={{
            borderTop: "1px solid var(--border-subtle)",
            paddingTop: "14px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
          }}
        >
          <div>
            <p
              style={{
                fontSize: "13px",
                fontWeight: "700",
                color: "var(--text-primary)",
              }}
            >
              {STRINGS.settings.defaultCycleLength}
            </p>
            <p style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>
              İlk tahminler için kullanılır
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <button
              type="button"
              aria-label="Döngü süresini azalt"
              onClick={() => stepCycleLength(-1)}
              className="icon-btn"
              style={{
                width: "34px",
                height: "34px",
                backgroundColor: "var(--bg-elevated)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <IconMinus size={15} />
            </button>
            <input
              type="number"
              aria-label="Varsayılan döngü süresi"
              min="20"
              max="45"
              value={cycleLenInput}
              onInput={(e) => {
                const raw = (e.target as HTMLInputElement).value;
                setCycleLenInput(raw);
                const val = Number(raw);
                if (Number.isInteger(val) && val >= 20 && val <= 45) {
                  persistSettings({ ...settings, defaultCycleLength: val });
                }
              }}
              onBlur={() => {
                const val = Number(cycleLenInput);
                if (!Number.isInteger(val) || val < 20 || val > 45) {
                  setCycleLenInput(String(settings.defaultCycleLength));
                }
              }}
              className="field-input"
              style={{
                width: "56px",
                padding: "6px 4px",
                fontSize: "14px",
                fontWeight: "700",
                textAlign: "center",
              }}
            />
            <button
              type="button"
              aria-label="Döngü süresini artır"
              onClick={() => stepCycleLength(1)}
              className="icon-btn"
              style={{
                width: "34px",
                height: "34px",
                backgroundColor: "var(--bg-elevated)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <IconPlus size={15} />
            </button>
          </div>
        </div>
      </section>

      {/* 2. Theme Appearance */}
      <section className="surface-card" style={{ marginBottom: "14px" }}>
        <h2 className="section-heading" style={{ marginBottom: "10px" }}>
          {STRINGS.settings.theme}
        </h2>
        <div className="segmented-control">
          {(
            [
              { id: "auto", label: "Sistem" },
              { id: "dark", label: "Koyu" },
              { id: "light", label: "Açık" },
            ] as const
          ).map((opt) => {
            const active = settings.theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => persistSettings({ ...settings, theme: opt.id })}
                className={`segmented-btn ${active ? "active" : ""}`}
              >
                {opt.id === "auto" && <IconMonitor size={15} />}
                {opt.id === "dark" && <IconMoon size={15} />}
                {opt.id === "light" && <IconSun size={15} />}
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Reminders */}
      <section className="surface-card" style={{ marginBottom: "14px" }}>
        <h2 className="section-heading" style={{ marginBottom: "12px" }}>
          <IconBell size={16} color="var(--accent-primary)" />
          <span>Hatırlatıcılar</span>
        </h2>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <label
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
              fontSize: "13px",
              color: "var(--text-primary)",
              cursor: "pointer",
            }}
          >
            <span>Günlük kayıt hatırlatıcısı</span>
            <span className="toggle-wrap">
              <input
                type="checkbox"
                checked={settings.reminderBbtEnabled}
                onChange={(e) =>
                  persistSettings({
                    ...settings,
                    reminderBbtEnabled: (e.target as HTMLInputElement).checked,
                  })
                }
              />
              <span className="toggle-track" />
            </span>
          </label>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: "13px",
              color: "var(--text-secondary)",
            }}
          >
            <label htmlFor="bbt-reminder-time">Varsayılan ölçüm saati</label>
            <input
              id="bbt-reminder-time"
              type="time"
              value={settings.reminderBbtTime}
              onChange={(e) =>
                persistSettings({
                  ...settings,
                  reminderBbtTime:
                    (e.target as HTMLInputElement).value || "07:00",
                })
              }
              className="field-select"
            />
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: "13px",
              color: "var(--text-secondary)",
            }}
          >
            <label htmlFor="period-lead-days">Yaklaşan adet uyarısı</label>
            <select
              id="period-lead-days"
              value={settings.reminderPeriodDaysBefore}
              onChange={(e) =>
                persistSettings({
                  ...settings,
                  reminderPeriodDaysBefore: Number(
                    (e.target as HTMLSelectElement).value,
                  ),
                })
              }
              className="field-select"
            >
              <option value={0}>Sadece adet günü</option>
              <option value={1}>1 gün önce</option>
              <option value={2}>2 gün önce</option>
              <option value={3}>3 gün önce</option>
              <option value={5}>5 gün önce</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              exportCalendarEventToDevice({
                startDate: getLocalTodayISO(),
                time: settings.reminderBbtTime,
                title: "BBT Ölçüm Hatırlatıcısı",
                description:
                  "Uyanır uyanmaz bazal vücut ısınızı ölçün ve kaydedin.",
                recurrenceRule: "FREQ=DAILY",
                alarmMinutesBefore: 0,
              });
            }}
            className="btn-secondary"
            style={{ justifyContent: "flex-start" }}
          >
            <IconCalendar size={16} color="var(--accent-primary)" />
            <span>Günlük BBT Ölçüm Alarmını Takvime Ekle (.ics)</span>
          </button>
        </div>
      </section>

      {/* 4. App Lock */}
      <section className="surface-card" style={{ marginBottom: "14px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "6px",
          }}
        >
          <h2 className="section-heading">
            <IconLock size={16} color="var(--accent-primary)" />
            <span>{STRINGS.settings.lockSection}</span>
          </h2>
          <span
            style={{
              fontSize: "11.5px",
              fontWeight: "700",
              padding: "3px 9px",
              borderRadius: "var(--radius-full)",
              backgroundColor:
                settings.lockEnabled && settings.lockEnvelopeJson
                  ? "var(--fertile-surface)"
                  : "var(--bg-elevated)",
              color:
                settings.lockEnabled && settings.lockEnvelopeJson
                  ? "var(--fertile-color)"
                  : "var(--text-muted)",
            }}
          >
            {settings.lockEnabled && settings.lockEnvelopeJson
              ? STRINGS.settings.lockActive
              : STRINGS.settings.lockInactive}
          </span>
        </div>
        <p
          style={{
            fontSize: "12px",
            color: "var(--text-muted)",
            marginBottom: "14px",
          }}
        >
          Kayıtlarınızı PIN veya parola ile koruyun.
        </p>

        {settings.lockEnabled && settings.lockEnvelopeJson ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "8px",
                padding: "9px 12px",
                backgroundColor: "var(--bg-elevated)",
                borderRadius: "var(--radius-sm)",
              }}
            >
              <label
                htmlFor="auto-lock-mins"
                style={{
                  fontSize: "12.5px",
                  color: "var(--text-secondary)",
                  fontWeight: "600",
                }}
              >
                Otomatik kilit
              </label>
              <select
                id="auto-lock-mins"
                value={settings.lockAutoMinutes ?? 3}
                onChange={(e) => {
                  const mins = Number((e.target as HTMLSelectElement).value);
                  persistSettings({ ...settings, lockAutoMinutes: mins });
                }}
                className="field-select"
                style={{ fontSize: "12px", backgroundColor: "var(--bg-surface)" }}
              >
                <option value={1}>1 dakika</option>
                <option value={3}>3 dakika</option>
                <option value={5}>5 dakika</option>
                <option value={10}>10 dakika</option>
                <option value={15}>15 dakika</option>
                <option value={0}>Yalnızca manuel / arka plan</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleLockNow}
              className="btn-primary"
              style={{ borderRadius: "var(--radius-sm)" }}
            >
              <IconLock size={15} />
              <span>{STRINGS.settings.lockNow}</span>
            </button>

            {!showChangePassForm ? (
              <button
                type="button"
                onClick={() => {
                  setShowChangePassForm(true);
                  setShowRemoveForm(false);
                }}
                className="btn-secondary"
              >
                <IconKey size={15} />
                <span>Parolayı / PIN&apos;i Değiştir</span>
              </button>
            ) : (
              <form
                onSubmit={handleChangePassphrase}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                  padding: "12px",
                  backgroundColor: "var(--bg-elevated)",
                  borderRadius: "var(--radius-sm)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <input
                  type="password"
                  placeholder="Mevcut parola veya PIN"
                  value={oldPassInput}
                  onInput={(e) =>
                    setOldPassInput((e.target as HTMLInputElement).value)
                  }
                  onChange={(e) =>
                    setOldPassInput((e.target as HTMLInputElement).value)
                  }
                  className="field-input"
                  style={{ backgroundColor: "var(--bg-surface)" }}
                />
                <input
                  type="password"
                  placeholder="Yeni parola veya PIN"
                  value={newPassInput}
                  onInput={(e) =>
                    setNewPassInput((e.target as HTMLInputElement).value)
                  }
                  onChange={(e) =>
                    setNewPassInput((e.target as HTMLInputElement).value)
                  }
                  className="field-input"
                  style={{ backgroundColor: "var(--bg-surface)" }}
                />
                <input
                  type="password"
                  placeholder="Yeni parolayı tekrar girin"
                  value={newPassConfirmInput}
                  onInput={(e) =>
                    setNewPassConfirmInput((e.target as HTMLInputElement).value)
                  }
                  onChange={(e) =>
                    setNewPassConfirmInput((e.target as HTMLInputElement).value)
                  }
                  className="field-input"
                  style={{ backgroundColor: "var(--bg-surface)" }}
                />
                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    type="submit"
                    disabled={isLockLoading}
                    className="btn-primary"
                    style={{ flex: 1, borderRadius: "var(--radius-sm)", minHeight: "40px" }}
                  >
                    {isLockLoading ? "Güncelleniyor..." : "Güncelle"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowChangePassForm(false);
                      setOldPassInput("");
                      setNewPassInput("");
                      setNewPassConfirmInput("");
                    }}
                    className="btn-secondary"
                    style={{ width: "auto", minHeight: "40px" }}
                  >
                    Vazgeç
                  </button>
                </div>
              </form>
            )}

            {!showRemoveForm ? (
              <button
                type="button"
                onClick={() => {
                  setShowRemoveForm(true);
                  setShowChangePassForm(false);
                }}
                className="btn-secondary"
                style={{ color: "var(--accent-primary)" }}
              >
                <IconUnlock size={15} />
                <span>{STRINGS.settings.removePassphrase}</span>
              </button>
            ) : (
              <form
                onSubmit={handleDisableLock}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                  padding: "12px",
                  backgroundColor: "var(--bg-elevated)",
                  borderRadius: "var(--radius-sm)",
                }}
              >
                <input
                  type="password"
                  placeholder="Mevcut parola veya PIN"
                  value={removePassphraseInput}
                  onInput={(e) =>
                    setRemovePassphraseInput(
                      (e.target as HTMLInputElement).value,
                    )
                  }
                  onChange={(e) =>
                    setRemovePassphraseInput(
                      (e.target as HTMLInputElement).value,
                    )
                  }
                  className="field-input"
                  style={{ backgroundColor: "var(--bg-surface)" }}
                />
                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    type="submit"
                    disabled={isLockLoading}
                    className="btn-primary"
                    style={{ flex: 1, borderRadius: "var(--radius-sm)", minHeight: "40px" }}
                  >
                    {isLockLoading ? "Kaldırılıyor..." : "Kilidi Kaldır"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowRemoveForm(false);
                      setRemovePassphraseInput("");
                    }}
                    className="btn-secondary"
                    style={{ width: "auto", minHeight: "40px" }}
                  >
                    Vazgeç
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <form
            onSubmit={handleEnableLock}
            style={{ display: "flex", flexDirection: "column", gap: "8px" }}
          >
            <input
              type="password"
              placeholder={STRINGS.settings.setPassphrase}
              value={lockPassphrase}
              onInput={(e) =>
                setLockPassphrase((e.target as HTMLInputElement).value)
              }
              onChange={(e) =>
                setLockPassphrase((e.target as HTMLInputElement).value)
              }
              className="field-input"
            />
            <input
              type="password"
              placeholder="Parolayı tekrar girin"
              value={lockConfirmPassphrase}
              onInput={(e) =>
                setLockConfirmPassphrase((e.target as HTMLInputElement).value)
              }
              onChange={(e) =>
                setLockConfirmPassphrase((e.target as HTMLInputElement).value)
              }
              className="field-input"
            />
            <button
              type="submit"
              disabled={isLockLoading || !lockPassphrase}
              className="btn-primary"
              style={{ borderRadius: "var(--radius-sm)", marginTop: "2px" }}
            >
              <IconLock size={15} />
              <span>
                {isLockLoading ? "Kilit etkinleştiriliyor..." : "Kilidi Etkinleştir"}
              </span>
            </button>
          </form>
        )}

        {lockMessage && (
          <p
            style={{
              marginTop: "10px",
              fontSize: "12.5px",
              color: "var(--accent-primary)",
              fontWeight: "600",
            }}
          >
            {lockMessage}
          </p>
        )}
      </section>

      {/* 5. Backup & Storage */}
      <section className="surface-card" style={{ marginBottom: "14px" }}>
        <h2 className="section-heading" style={{ marginBottom: "12px" }}>
          <IconDatabase size={16} color="var(--accent-primary)" />
          <span>{STRINGS.settings.backupSection}</span>
        </h2>

        {/* Storage Persistence Inline Pill */}
        {storageStatus && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "8px",
              padding: "9px 12px",
              borderRadius: "var(--radius-sm)",
              backgroundColor: storageStatus.isPersisted
                ? "var(--fertile-surface)"
                : "var(--accent-surface)",
              color: storageStatus.isPersisted
                ? "var(--fertile-color)"
                : "var(--accent-primary)",
              fontSize: "12px",
              fontWeight: "600",
              marginBottom: "12px",
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
              {storageStatus.isPersisted ? (
                <IconCheckCircle size={15} />
              ) : (
                <IconAlert size={15} />
              )}
              {storageStatus.isPersisted
                ? STRINGS.settings.storagePersisted
                : STRINGS.settings.storageNotPersisted}
            </span>
            {storageStatus.quotaBytes && (
              <span style={{ opacity: 0.85 }}>
                {(storageStatus.quotaBytes / (1024 * 1024)).toFixed(0)} MB
              </span>
            )}
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <button
            type="button"
            onClick={() => setShowVaultExportForm((v) => !v)}
            className="btn-secondary"
            style={{
              justifyContent: "flex-start",
              backgroundColor: "var(--fertile-surface)",
              borderColor: "rgba(78, 184, 137, 0.4)",
              color: "var(--fertile-color)",
            }}
          >
            <IconLock size={16} />
            <span>Şifreli yedek indir (.reglvault)</span>
          </button>

          {showVaultExportForm && (
            <form
              onSubmit={handleExportEncryptedVault}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                padding: "12px",
                backgroundColor: "var(--bg-elevated)",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                Yedek dosyası belirlediğiniz parolayla şifrelenir.
              </span>
              <input
                type="password"
                placeholder="Yedek parolası (en az 4 karakter)"
                value={vaultExportPass}
                onInput={(e) =>
                  setVaultExportPass((e.target as HTMLInputElement).value)
                }
                onChange={(e) =>
                  setVaultExportPass((e.target as HTMLInputElement).value)
                }
                className="field-input"
                style={{ backgroundColor: "var(--bg-surface)" }}
              />
              <input
                type="password"
                placeholder="Parolayı tekrar girin"
                value={vaultExportPassConfirm}
                onInput={(e) =>
                  setVaultExportPassConfirm(
                    (e.target as HTMLInputElement).value,
                  )
                }
                onChange={(e) =>
                  setVaultExportPassConfirm(
                    (e.target as HTMLInputElement).value,
                  )
                }
                className="field-input"
                style={{ backgroundColor: "var(--bg-surface)" }}
              />
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="submit"
                  disabled={isVaultExporting || !vaultExportPass}
                  className="btn-primary"
                  style={{
                    flex: 1,
                    borderRadius: "var(--radius-sm)",
                    minHeight: "40px",
                    backgroundColor: "var(--fertile-color)",
                  }}
                >
                  {isVaultExporting ? "Hazırlanıyor..." : "Oluştur ve İndir"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowVaultExportForm(false);
                    setVaultExportPass("");
                    setVaultExportPassConfirm("");
                  }}
                  className="btn-secondary"
                  style={{ width: "auto", minHeight: "40px" }}
                >
                  Vazgeç
                </button>
              </div>
            </form>
          )}

          <button
            type="button"
            onClick={handleExportJson}
            className="btn-secondary"
            style={{ justifyContent: "flex-start" }}
          >
            <IconDownload size={16} />
            <span>{STRINGS.settings.exportJson}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="btn-secondary"
            style={{ justifyContent: "flex-start" }}
          >
            <IconFileTable size={16} />
            <span>{STRINGS.settings.exportCsv}</span>
          </button>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "8px",
              padding: "8px 12px",
              backgroundColor: "var(--bg-elevated)",
              borderRadius: "var(--radius-sm)",
              marginTop: "4px",
            }}
          >
            <label
              htmlFor="import-mode-select"
              style={{
                fontSize: "12.5px",
                color: "var(--text-secondary)",
                fontWeight: "600",
              }}
            >
              İçe aktarma modu
            </label>
            <select
              id="import-mode-select"
              value={importMode}
              onChange={(e) =>
                setImportMode(
                  (e.target as HTMLSelectElement).value as "merge" | "replace",
                )
              }
              className="field-select"
              style={{ fontSize: "12px", backgroundColor: "var(--bg-surface)" }}
            >
              <option value="merge">Mevcut verilerle birleştir</option>
              <option value="replace">Üzerine yaz</option>
            </select>
          </div>

          <label
            className="btn-secondary"
            style={{ justifyContent: "flex-start", cursor: "pointer" }}
          >
            <IconUpload size={16} />
            <span>
              {STRINGS.settings.importBackup} (.json, .reglvault, .pc)
            </span>
            <input
              type="file"
              accept=".json,.reglvault,.pc,.bak"
              onClick={() => suspendAutoLockForExternalPicker()}
              onChange={handleFileImport}
              style={{ display: "none" }}
            />
          </label>

          {pendingVaultContent && (
            <form
              onSubmit={handleDecryptAndImportVault}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                padding: "12px",
                backgroundColor: "var(--bg-elevated)",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--accent-primary)",
              }}
            >
              <span style={{ fontSize: "12px", color: "var(--text-primary)" }}>
                Şifreli yedeği açmak için parolayı girin:
              </span>
              <input
                type="password"
                placeholder="Yedek parolası"
                value={vaultImportPass}
                onInput={(e) =>
                  setVaultImportPass((e.target as HTMLInputElement).value)
                }
                onChange={(e) =>
                  setVaultImportPass((e.target as HTMLInputElement).value)
                }
                className="field-input"
                style={{ backgroundColor: "var(--bg-surface)" }}
              />
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="submit"
                  disabled={isVaultImporting || !vaultImportPass}
                  className="btn-primary"
                  style={{ flex: 1, borderRadius: "var(--radius-sm)", minHeight: "40px" }}
                >
                  {isVaultImporting ? "Çözülüyor..." : "Çöz ve İçe Aktar"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPendingVaultContent(null);
                    setVaultImportPass("");
                  }}
                  className="btn-secondary"
                  style={{ width: "auto", minHeight: "40px" }}
                >
                  Vazgeç
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Local Auto-Backups */}
        <div
          style={{
            marginTop: "16px",
            paddingTop: "14px",
            borderTop: "1px solid var(--border-subtle)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "8px",
              marginBottom: "10px",
            }}
          >
            <div>
              <h3
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  fontSize: "13px",
                  fontWeight: "700",
                  color: "var(--text-primary)",
                }}
              >
                <IconArchive size={15} color="var(--text-secondary)" />
                <span>Otomatik Yerel Yedekler</span>
              </h3>
              <p style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>
                Son 4 haftalık yedek cihazda saklanır.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCreateSnapshot}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                padding: "6px 10px",
                backgroundColor: "var(--accent-surface)",
                color: "var(--accent-primary)",
                border: "1px solid rgba(224, 109, 122, 0.35)",
                borderRadius: "var(--radius-sm)",
                fontSize: "11.5px",
                fontWeight: "700",
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              <IconPlus size={13} />
              <span>Yedek Al</span>
            </button>
          </div>

          {snapshots.length === 0 ? (
            <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>
              Henüz kayıtlı yerel yedek yok.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {snapshots.map((s) => (
                <div
                  key={s.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    backgroundColor: "var(--bg-elevated)",
                    padding: "8px 10px",
                    borderRadius: "var(--radius-sm)",
                    fontSize: "12px",
                  }}
                >
                  <div>
                    <span
                      style={{
                        fontWeight: "600",
                        color: "var(--text-primary)",
                      }}
                    >
                      {s.formattedDate}
                    </span>
                    <span
                      style={{
                        marginLeft: "8px",
                        color: "var(--text-muted)",
                        fontSize: "11px",
                      }}
                    >
                      {s.entryCount} gün
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <button
                      type="button"
                      onClick={() => handleRestoreSnapshot(s.id)}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        padding: "5px 8px",
                        backgroundColor: "var(--bg-surface)",
                        border: "1px solid var(--border-subtle)",
                        borderRadius: "var(--radius-xs)",
                        color: "var(--text-primary)",
                        cursor: "pointer",
                        fontSize: "11px",
                        fontWeight: "600",
                      }}
                    >
                      <IconRotateCcw size={12} />
                      <span>Geri Yükle</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSnapshot(s.id)}
                      className="icon-btn"
                      style={{
                        width: "28px",
                        height: "28px",
                        color: "var(--accent-primary)",
                      }}
                      aria-label="Yedeği sil"
                      title="Sil"
                    >
                      <IconTrash size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {backupMessage && (
          <p
            style={{
              marginTop: "12px",
              fontSize: "12.5px",
              color: "var(--accent-primary)",
              fontWeight: "600",
            }}
          >
            {backupMessage}
          </p>
        )}
      </section>

      {/* 6. Guides & Resources */}
      <section className="surface-card" style={{ marginBottom: "14px" }}>
        <h2 className="section-heading" style={{ marginBottom: "10px" }}>
          <IconBook size={16} color="var(--accent-primary)" />
          <span>{STRINGS.settings.educationSection}</span>
        </h2>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <button
            type="button"
            onClick={() => setShowRulesGuide((v) => !v)}
            className="btn-secondary"
            style={{ justifyContent: "space-between" }}
          >
            <span>Sensiplan Kuralları Hızlı Kılavuzu</span>
            <IconChevronDown
              size={16}
              style={{
                transform: showRulesGuide ? "rotate(180deg)" : "rotate(0deg)",
                transition: "transform 0.18s ease",
              }}
            />
          </button>

          {showRulesGuide && (
            <div
              style={{
                backgroundColor: "var(--bg-elevated)",
                border: "1px solid var(--border-subtle)",
                borderRadius: "var(--radius-sm)",
                padding: "12px",
                fontSize: "12.5px",
                color: "var(--text-secondary)",
                lineHeight: "1.55",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <p>
                <strong style={{ color: "var(--text-primary)" }}>
                  Sıcaklık Yükselişi (3 Üzeri 6):
                </strong>{" "}
                Önceki 6 düşük sıcaklığın en yükseğinin üzerine çıkan ardışık 3
                yüksek gün aranır. 3. gün en az +0.20 °C yüksek olmalıdır
                (sağlanmazsa 4. yüksek gün beklenir).
              </p>
              <p>
                <strong style={{ color: "var(--text-primary)" }}>
                  Servikal Mukus (Zirve + 3):
                </strong>{" "}
                En verimli mukusun (S+ veya S) görüldüğü son gün zirve kabul
                edilir; ardından 3 ardışık daha kuru gün beklenir.
              </p>
              <p>
                <strong style={{ color: "var(--text-primary)" }}>
                  Çift-Kontrol Kuralı:
                </strong>{" "}
                Hem sıcaklık artışı hem de mukus/serviks kuralı tamamlandığında
                ovülasyon sonrası kısır dönem başlar.
              </p>
              <p>
                <strong style={{ color: "var(--text-primary)" }}>
                  Erken Dönem Kuralı:
                </strong>{" "}
                İlk 5 gün veya 12 döngü verisiyle Eksi-8 kuralı uygulanır; mukus
                görüldüğü anda doğurgan pencere açılır.
              </p>
              <p>
                <strong style={{ color: "var(--text-primary)" }}>
                  Etkileyen Durumlar:
                </strong>{" "}
                Hastalık, alkol, kötü uyku veya geç ölçüm kaynaklı yüksek
                değerler hesaplamadan hariç tutulabilir.
              </p>
            </div>
          )}

          <a
            href="https://www.sensiplan.de/en"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary"
            style={{
              justifyContent: "space-between",
              textDecoration: "none",
              color: "var(--text-primary)",
            }}
          >
            <span>Sensiplan Resmi Kaynakları</span>
            <IconExternalLink size={15} color="var(--text-muted)" />
          </a>
          <a
            href="https://rrmacademy.org/sympto-thermal-method/"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary"
            style={{
              justifyContent: "space-between",
              textDecoration: "none",
              color: "var(--text-primary)",
            }}
          >
            <span>Semptotermal Yöntem Rehberi</span>
            <IconExternalLink size={15} color="var(--text-muted)" />
          </a>
        </div>
      </section>

      {/* 7. Setup & Danger Zone */}
      <section className="surface-card" style={{ marginBottom: "14px" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <button
            type="button"
            onClick={handleRerunWizard}
            className="btn-secondary"
            style={{ justifyContent: "flex-start" }}
          >
            <IconRotateCcw size={16} />
            <span>{STRINGS.settings.wizardRerun}</span>
          </button>

          <button
            type="button"
            onClick={handleWipeAllData}
            className="btn-secondary"
            style={{
              justifyContent: "flex-start",
              backgroundColor: "var(--accent-surface)",
              borderColor: "rgba(224, 109, 122, 0.4)",
              color: "var(--accent-primary)",
            }}
          >
            <IconTrash size={16} />
            <span>Tüm Verileri Kalıcı Olarak Sil</span>
          </button>
        </div>
      </section>

      {/* Disclaimer */}
      <footer
        style={{
          marginTop: "20px",
          textAlign: "center",
          fontSize: "11.5px",
          color: "var(--text-muted)",
          lineHeight: "1.5",
        }}
      >
        <p>{STRINGS.settings.disclaimer}</p>
      </footer>
    </div>
  );
}
