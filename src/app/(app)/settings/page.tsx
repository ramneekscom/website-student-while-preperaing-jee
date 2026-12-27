"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  CalendarClock,
  CheckCircle2,
  Database,
  Download,
  RotateCcw,
  ShieldCheck,
  TriangleAlert,
  Upload,
} from "lucide-react";
import { useApp, todayKey } from "@/components/AppProvider";
import { EXAM_SESSIONS } from "@/data/subjects";
import { formatLongDate } from "@/lib/dates";

const SESSION_IDS: (1 | 2)[] = [1, 2];

export default function SettingsPage() {
  const { data, hydrated, updateSettings, exportData, importData, resetData, storageError } = useApp();
  const [session, setSession] = useState<1 | 2>(data.settings.session);
  const [dailyMinutes, setDailyMinutes] = useState(String(data.settings.dailyMinutes));
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [settingsSaved, setSettingsSaved] = useState<string | null>(null);
  const [importMessage, setImportMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  function submitSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const minutes = Number(dailyMinutes);
    if (!dailyMinutes.trim() || !Number.isInteger(minutes) || minutes < 15 || minutes > 720) {
      setSettingsError("Enter a whole number of minutes between 15 and 720.");
      setSettingsSaved(null);
      return;
    }
    updateSettings({ session, dailyMinutes: minutes });
    setSettingsError(null);
    setSettingsSaved(`Saved. Your daily target is ${minutes} minutes and your countdown now follows Session ${session}.`);
  }

  function downloadBackup() {
    try {
      const payload = exportData();
      const blob = new Blob([payload], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `next-hour-backup-${todayKey()}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      setImportMessage({ tone: "error", text: "The backup could not be created in this browser. Try again." });
    }
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 2_000_000) {
      setImportMessage({ tone: "error", text: "That file is larger than 2 MB and does not look like a Next Hour backup. Your current data is unchanged." });
      return;
    }
    let text: string;
    try {
      text = await file.text();
    } catch {
      setImportMessage({ tone: "error", text: "The file could not be read. Your current data is unchanged." });
      return;
    }
    try {
      importData(text);
      setImportMessage({ tone: "ok", text: "Backup restored. Lessons, sessions, practice sets and mocks now match the file." });
      setSession(data.settings.session);
      setDailyMinutes(String(data.settings.dailyMinutes));
      setResetMessage(null);
      setConfirmReset(false);
    } catch (error) {
      setImportMessage({
        tone: "error",
        text: `${error instanceof Error ? error.message : "That backup could not be imported."} Your current data is unchanged.`,
      });
    }
  }

  function doReset() {
    resetData();
    setSession(1);
    setDailyMinutes("90");
    setConfirmReset(false);
    setSettingsError(null);
    setSettingsSaved(null);
    setImportMessage(null);
    setResetMessage("Everything on this device was erased. You are starting from a clean desk.");
  }

  const counts = [
    { label: "Lessons read", value: data.readChapters.length },
    { label: "Focus sittings", value: data.sessions.length },
    { label: "Practice sets", value: data.practiceAttempts.length },
    { label: "Mocks written", value: data.mockAttempts.length },
  ];

  return (
    <div className="page-stack">
      <header className="page-heading">
        <div>
          <p className="eyebrow eyebrow-accent">Settings · Stored on this device</p>
          <h1 className="display display-xl">Your desk, your rules.</h1>
          <p className="lede">
            Next Hour has no account and no server copy. Progress lives in this browser only, so export a backup before you clear
            site data or switch phones.
          </p>
        </div>
        <div className="local-badge">
          <ShieldCheck size={20} aria-hidden="true" />
          <span>
            Private by design
            <strong>No sign-in · No tracking</strong>
          </span>
        </div>
      </header>

      {storageError && (
        <p className="notice notice-warn" role="alert">
          <TriangleAlert size={18} aria-hidden="true" />
          <span>{storageError}</span>
        </p>
      )}

      <div className="desk-grid desk-grid-even">
        <section className="card card-pad" aria-labelledby="study-settings-title">
          <div className="section-head">
            <div>
              <p className="eyebrow">Study plan</p>
              <h2 className="section-title" id="study-settings-title">
                Exam session and daily target
              </h2>
            </div>
            <CalendarClock size={22} className="section-icon" aria-hidden="true" />
          </div>
          <form className="form-stack" onSubmit={submitSettings} noValidate>
            <fieldset className="fieldset">
              <legend className="label">Which JEE Main 2027 session are you targeting first?</legend>
              <div className="radio-cards">
                {SESSION_IDS.map((id) => {
                  const meta = EXAM_SESSIONS[id];
                  return (
                    <label key={id} className={`radio-card${session === id ? " is-selected" : ""}`}>
                      <input
                        type="radio"
                        name="session"
                        value={id}
                        checked={session === id}
                        onChange={() => {
                          setSession(id);
                          setSettingsSaved(null);
                        }}
                      />
                      <span className="radio-card-title">{meta.label}</span>
                      <span className="radio-card-date">{formatLongDate(meta.date)} · 9:00 am IST</span>
                      <span className="radio-card-note">{meta.short}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="field">
              <label className="label" htmlFor="daily-minutes">
                Daily focus target (minutes)
              </label>
              <input
                id="daily-minutes"
                className="input num"
                type="number"
                inputMode="numeric"
                min={15}
                max={720}
                step={5}
                value={dailyMinutes}
                onChange={(event) => {
                  setDailyMinutes(event.target.value);
                  if (settingsError) setSettingsError(null);
                  setSettingsSaved(null);
                }}
                aria-invalid={settingsError ? true : undefined}
                aria-describedby={settingsError ? "settings-error" : "daily-minutes-hint"}
              />
              <p className="form-hint" id="daily-minutes-hint">
                Choose something you can repeat on a college day, not only on a free Sunday. Between 15 and 720 minutes.
              </p>
            </div>

            {settingsError && (
              <p className="field-error" id="settings-error" role="alert">
                {settingsError}
              </p>
            )}
            <div className="button-row">
              <button type="submit" className="btn btn-primary" disabled={!hydrated}>
                Save study settings
              </button>
            </div>
            <p className="form-status" role="status">
              {settingsSaved ?? ""}
            </p>
          </form>
        </section>

        <section className="card card-pad" aria-labelledby="data-title">
          <div className="section-head">
            <div>
              <p className="eyebrow">Backup</p>
              <h2 className="section-title" id="data-title">
                Export or restore your progress
              </h2>
            </div>
            <Database size={22} className="section-icon" aria-hidden="true" />
          </div>
          <p className="body-soft">
            The backup is a small JSON file with your settings, read chapters, focus log, practice attempts, mock results and
            today&apos;s plan. Keep it in Drive or email it to yourself.
          </p>

          <div className="settings-counts" aria-label="Saved on this device">
            {counts.map((item) => (
              <div key={item.label}>
                <strong className="num">{hydrated ? item.value : "–"}</strong>
                <span>{item.label}</span>
              </div>
            ))}
          </div>

          <div className="button-row">
            <button type="button" className="btn btn-primary" onClick={downloadBackup} disabled={!hydrated}>
              <Download size={17} aria-hidden="true" />
              Export backup (.json)
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => fileInput.current?.click()} disabled={!hydrated}>
              <Upload size={17} aria-hidden="true" />
              Import backup
            </button>
            <input
              ref={fileInput}
              id="import-file"
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={handleImport}
              aria-label="Choose a Next Hour backup file to import"
            />
          </div>
          <p className="form-hint">
            Importing replaces everything currently saved on this device. If the file is invalid, nothing is changed.
          </p>
          {importMessage && (
            <p className={`notice ${importMessage.tone === "ok" ? "notice-ok" : "notice-danger"}`} role={importMessage.tone === "error" ? "alert" : "status"}>
              {importMessage.tone === "ok" ? <CheckCircle2 size={18} aria-hidden="true" /> : <TriangleAlert size={18} aria-hidden="true" />}
              <span>{importMessage.text}</span>
            </p>
          )}
        </section>
      </div>

      <section className="card card-pad danger-zone" aria-labelledby="reset-title">
        <div className="danger-copy">
          <p className="eyebrow eyebrow-danger">Danger zone</p>
          <h2 className="section-title" id="reset-title">
            Erase everything on this device
          </h2>
          <p className="body-soft">
            This removes your read chapters, focus log, plans, practice sets, mock attempts and settings. Export a backup first if
            you might want them back. It cannot be undone.
          </p>
        </div>
        <div className="danger-actions">
          {!confirmReset ? (
            <button type="button" className="btn btn-danger" onClick={() => setConfirmReset(true)} disabled={!hydrated}>
              <RotateCcw size={17} aria-hidden="true" />
              Reset all progress
            </button>
          ) : (
            <div className="confirm-inline" role="alertdialog" aria-labelledby="reset-confirm-title">
              <strong id="reset-confirm-title">Erase all progress permanently?</strong>
              <div className="button-row">
                <button type="button" className="btn btn-secondary" onClick={() => setConfirmReset(false)}>
                  Cancel
                </button>
                <button type="button" className="btn btn-danger" onClick={doReset}>
                  Yes, erase everything
                </button>
              </div>
            </div>
          )}
          <p className="form-status" role="status">
            {resetMessage ?? ""}
          </p>
        </div>
      </section>
    </div>
  );
}
