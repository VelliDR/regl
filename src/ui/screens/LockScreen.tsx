import { useEffect, useState } from "preact/hooks";
import {
  loadLockThrottleState,
  saveLockThrottleState,
  settingsSignal,
  unlockVaultWithPassphrase,
} from "../../app/state";
import {
  IconEye,
  IconEyeOff,
  IconLock,
  IconUnlock,
} from "../components/Icons";

interface LockScreenProps {
  readonly onUnlock: () => void;
}

export function LockScreen({ onUnlock }: LockScreenProps) {
  const settings = settingsSignal.value;
  const [passphrase, setPassphrase] = useState<string>("");
  const [showPassphrase, setShowPassphrase] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [failedAttempts, setFailedAttempts] = useState<number>(0);
  const [cooldownRemaining, setCooldownRemaining] = useState<number>(0);

  useEffect(() => {
    let active = true;
    loadLockThrottleState().then((throttle) => {
      if (!active) return;
      setFailedAttempts(throttle.failedAttempts);
      if (throttle.lockUntil > Date.now()) {
        const remaining = Math.ceil((throttle.lockUntil - Date.now()) / 1000);
        setCooldownRemaining(remaining);
        setErrorMsg(`Lütfen ${remaining} saniye bekleyin.`);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (cooldownRemaining <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownRemaining((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownRemaining]);

  const handleUnlock = async (e: Event) => {
    e.preventDefault();
    if (!passphrase || cooldownRemaining > 0) return;

    setIsVerifying(true);
    setErrorMsg(null);

    try {
      if (!settings.lockEnvelopeJson) {
        setErrorMsg("Kilit verisi eksik veya bozuk. Kilit açılamıyor.");
        return;
      }

      await unlockVaultWithPassphrase(passphrase);
      setPassphrase("");
      setFailedAttempts(0);
      onUnlock();
    } catch {
      const nextFailed = failedAttempts + 1;
      setFailedAttempts(nextFailed);

      let cooldownSec = 0;
      if (nextFailed >= 7) {
        cooldownSec = 60;
        setErrorMsg("Çok fazla hatalı deneme. 60 saniye bekleyin.");
      } else if (nextFailed >= 5) {
        cooldownSec = 30;
        setErrorMsg("Çok sayıda hatalı deneme. 30 saniye bekleyin.");
      } else if (nextFailed >= 3) {
        cooldownSec = 5;
        setErrorMsg("Hatalı deneme. 5 saniye bekleyin.");
      } else {
        setErrorMsg("Parola veya PIN hatalı.");
      }

      setCooldownRemaining(cooldownSec);
      await saveLockThrottleState({
        failedAttempts: nextFailed,
        lockUntil: cooldownSec > 0 ? Date.now() + cooldownSec * 1000 : 0,
      });
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px 16px",
        backgroundColor: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      <div style={{ maxWidth: "350px", width: "100%", textAlign: "center" }}>
        <div
          style={{
            width: "64px",
            height: "64px",
            borderRadius: "20px",
            backgroundColor: "var(--accent-surface)",
            color: "var(--accent-primary)",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: "18px",
          }}
        >
          <IconLock size={28} />
        </div>
        <h1
          style={{
            fontSize: "20px",
            fontWeight: "800",
            marginBottom: "6px",
            letterSpacing: "-0.01em",
          }}
        >
          Uygulama Kilitli
        </h1>
        <p
          style={{
            fontSize: "13px",
            color: "var(--text-secondary)",
            marginBottom: "24px",
          }}
        >
          Devam etmek için parolanızı veya PIN kodunuzu girin.
        </p>

        <form
          onSubmit={handleUnlock}
          style={{ display: "flex", flexDirection: "column", gap: "12px" }}
        >
          <div style={{ position: "relative" }}>
            <input
              type={showPassphrase ? "text" : "password"}
              placeholder="Parola veya PIN"
              value={passphrase}
              autoFocus
              disabled={cooldownRemaining > 0}
              onInput={(e) =>
                setPassphrase((e.target as HTMLInputElement).value)
              }
              onChange={(e) =>
                setPassphrase((e.target as HTMLInputElement).value)
              }
              className="field-input"
              style={{
                paddingRight: "44px",
                fontSize: "16px",
                textAlign: "center",
                opacity: cooldownRemaining > 0 ? 0.5 : 1,
              }}
            />
            <button
              type="button"
              aria-label={showPassphrase ? "Parolayı gizle" : "Parolayı göster"}
              onClick={() => setShowPassphrase((v) => !v)}
              className="icon-btn"
              style={{
                position: "absolute",
                right: "4px",
                top: "50%",
                transform: "translateY(-50%)",
                width: "34px",
                height: "34px",
                color: "var(--text-muted)",
              }}
            >
              {showPassphrase ? <IconEyeOff size={17} /> : <IconEye size={17} />}
            </button>
          </div>

          {errorMsg && (
            <p
              style={{
                fontSize: "12.5px",
                color: "var(--accent-primary)",
                fontWeight: "600",
              }}
            >
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={isVerifying || cooldownRemaining > 0}
            className="btn-primary"
          >
            {cooldownRemaining > 0 ? (
              <span>Bekleyin ({cooldownRemaining}s)</span>
            ) : isVerifying ? (
              <span>Doğrulanıyor...</span>
            ) : (
              <>
                <IconUnlock size={16} />
                <span>Kilidi Aç</span>
              </>
            )}
          </button>
        </form>

        <p
          style={{
            marginTop: "22px",
            fontSize: "11.5px",
            color: "var(--text-muted)",
          }}
        >
          Parolanız yalnızca bu cihazda doğrulanır.
        </p>
      </div>
    </div>
  );
}
