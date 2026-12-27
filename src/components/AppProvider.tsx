"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  ActiveMock,
  AppData,
  AppSettings,
  CustomTask,
  DayPlan,
  MockAttempt,
  PracticeAttempt,
  StudySession,
} from "@/lib/types";

const STORAGE_KEY = "next-hour:v1";

export function todayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function emptyPlan(): DayPlan {
  return { date: todayKey(), custom: [], doneBase: [] };
}

function defaultData(): AppData {
  return {
    version: 1,
    settings: { session: 1, dailyMinutes: 90 },
    readChapters: [],
    sessions: [],
    practiceAttempts: [],
    mockAttempts: [],
    activeMock: null,
    plan: emptyPlan(),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Parse and normalise stored or imported data. Throws a readable error when the shape is wrong. */
export function parseAppData(raw: unknown): AppData {
  if (!isRecord(raw)) throw new Error("That file does not contain a Next Hour backup.");
  if (raw.version !== 1) throw new Error("This backup was made by a different version of Next Hour.");

  const base = defaultData();
  const settingsRaw = isRecord(raw.settings) ? raw.settings : {};
  const session = settingsRaw.session === 2 ? 2 : 1;
  const dailyMinutes =
    typeof settingsRaw.dailyMinutes === "number" && Number.isFinite(settingsRaw.dailyMinutes)
      ? Math.min(600, Math.max(15, Math.round(settingsRaw.dailyMinutes)))
      : base.settings.dailyMinutes;

  const planRaw = isRecord(raw.plan) ? raw.plan : {};
  const custom: CustomTask[] = Array.isArray(planRaw.custom)
    ? planRaw.custom
        .filter(isRecord)
        .map((task) => ({
          id: String(task.id ?? crypto.randomUUID()),
          text: String(task.text ?? "").slice(0, 140),
          done: Boolean(task.done),
        }))
        .filter((task) => task.text.length > 0)
    : [];

  const plan: DayPlan =
    planRaw.date === todayKey()
      ? {
          date: todayKey(),
          custom,
          doneBase: Array.isArray(planRaw.doneBase) ? planRaw.doneBase.map(String) : [],
        }
      : emptyPlan();

  const readChapters = Array.isArray(raw.readChapters) ? raw.readChapters.map(String) : [];
  const sessions = Array.isArray(raw.sessions) ? (raw.sessions as StudySession[]) : [];
  const practiceAttempts = Array.isArray(raw.practiceAttempts)
    ? (raw.practiceAttempts as PracticeAttempt[])
    : [];
  const mockAttempts = Array.isArray(raw.mockAttempts) ? (raw.mockAttempts as MockAttempt[]) : [];
  const activeMock = isRecord(raw.activeMock) ? (raw.activeMock as unknown as ActiveMock) : null;

  if (raw.activeMock !== null && raw.activeMock !== undefined && !isRecord(raw.activeMock)) {
    throw new Error("The saved mock attempt in this backup is not readable.");
  }

  return {
    version: 1,
    settings: { session, dailyMinutes },
    readChapters: [...new Set(readChapters)],
    sessions,
    practiceAttempts,
    mockAttempts,
    activeMock,
    plan,
  };
}

function readStorage(): AppData {
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (!stored) return defaultData();
  return parseAppData(JSON.parse(stored));
}

interface AppContextValue {
  data: AppData;
  hydrated: boolean;
  storageError: string | null;
  retryStorage: () => void;
  resetData: () => void;
  exportData: () => string;
  importData: (raw: string) => void;
  markRead: (chapterId: string, read: boolean) => void;
  recordSession: (input: { chapterId: string | null; label: string; minutes: number }) => void;
  recordPractice: (attempt: PracticeAttempt) => void;
  saveMockAttempt: (attempt: MockAttempt) => void;
  setActiveMock: (active: ActiveMock | null) => void;
  toggleBaseTask: (id: string) => void;
  addCustomTask: (text: string) => void;
  toggleCustomTask: (id: string) => void;
  removeCustomTask: (id: string) => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => defaultData());
  const [hydrated, setHydrated] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const skipPersist = useRef(true);

  const loadFromStorage = useCallback(() => {
    try {
      const loaded = readStorage();
      skipPersist.current = true;
      setData(loaded);
      setStorageError(null);
      setHydrated(true);
    } catch (error) {
      skipPersist.current = true;
      setData(defaultData());
      setStorageError(
        error instanceof Error
          ? `Saved progress could not be read: ${error.message}`
          : "Saved progress could not be read.",
      );
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    loadFromStorage();
  }, [loadFromStorage]);

  useEffect(() => {
    if (!hydrated) return;
    if (skipPersist.current) {
      skipPersist.current = false;
      return;
    }
    if (storageError) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      setStorageError("Progress could not be saved in this browser. Check private browsing or storage space.");
    }
  }, [data, hydrated, storageError]);

  const mutate = useCallback((updater: (previous: AppData) => AppData) => {
    setData((previous) => updater(previous));
  }, []);

  const markRead = useCallback(
    (chapterId: string, read: boolean) => {
      mutate((prev) => ({
        ...prev,
        readChapters: read
          ? [...new Set([...prev.readChapters, chapterId])]
          : prev.readChapters.filter((id) => id !== chapterId),
      }));
    },
    [mutate],
  );

  const recordSession = useCallback(
    (input: { chapterId: string | null; label: string; minutes: number }) => {
      const minutes = Math.round(input.minutes);
      if (!Number.isFinite(minutes) || minutes <= 0) return;
      const session: StudySession = {
        id: crypto.randomUUID(),
        chapterId: input.chapterId,
        label: input.label.slice(0, 100),
        minutes,
        completedAt: new Date().toISOString(),
      };
      mutate((prev) => ({ ...prev, sessions: [session, ...prev.sessions].slice(0, 300) }));
    },
    [mutate],
  );

  const recordPractice = useCallback(
    (attempt: PracticeAttempt) => {
      mutate((prev) => ({
        ...prev,
        practiceAttempts: [attempt, ...prev.practiceAttempts].slice(0, 300),
      }));
    },
    [mutate],
  );

  const saveMockAttempt = useCallback(
    (attempt: MockAttempt) => {
      mutate((prev) => ({
        ...prev,
        mockAttempts: [attempt, ...prev.mockAttempts].slice(0, 50),
        activeMock: null,
      }));
    },
    [mutate],
  );

  const setActiveMock = useCallback(
    (active: ActiveMock | null) => {
      mutate((prev) => ({ ...prev, activeMock: active }));
    },
    [mutate],
  );

  function currentPlan(plan: DayPlan): DayPlan {
    return plan.date === todayKey() ? plan : emptyPlan();
  }

  const toggleBaseTask = useCallback(
    (id: string) => {
      mutate((prev) => {
        const plan = currentPlan(prev.plan);
        const done = plan.doneBase.includes(id);
        return {
          ...prev,
          plan: {
            ...plan,
            doneBase: done ? plan.doneBase.filter((item) => item !== id) : [...plan.doneBase, id],
          },
        };
      });
    },
    [mutate],
  );

  const addCustomTask = useCallback(
    (text: string) => {
      const clean = text.trim().slice(0, 140);
      if (!clean) return;
      mutate((prev) => {
        const plan = currentPlan(prev.plan);
        return {
          ...prev,
          plan: { ...plan, custom: [...plan.custom, { id: crypto.randomUUID(), text: clean, done: false }] },
        };
      });
    },
    [mutate],
  );

  const toggleCustomTask = useCallback(
    (id: string) => {
      mutate((prev) => {
        const plan = currentPlan(prev.plan);
        return {
          ...prev,
          plan: {
            ...plan,
            custom: plan.custom.map((task) => (task.id === id ? { ...task, done: !task.done } : task)),
          },
        };
      });
    },
    [mutate],
  );

  const removeCustomTask = useCallback(
    (id: string) => {
      mutate((prev) => {
        const plan = currentPlan(prev.plan);
        return { ...prev, plan: { ...plan, custom: plan.custom.filter((task) => task.id !== id) } };
      });
    },
    [mutate],
  );

  const updateSettings = useCallback(
    (partial: Partial<AppSettings>) => {
      mutate((prev) => ({ ...prev, settings: { ...prev.settings, ...partial } }));
    },
    [mutate],
  );

  const resetData = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Storage may be unavailable; the in-memory reset still works for this tab.
    }
    skipPersist.current = true;
    setData(defaultData());
    setStorageError(null);
    setHydrated(true);
  }, []);

  const retryStorage = useCallback(() => {
    loadFromStorage();
  }, [loadFromStorage]);

  const exportData = useCallback(() => JSON.stringify(data, null, 2), [data]);

  const importData = useCallback((raw: string) => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error("That file is not valid JSON. Choose a Next Hour export file.");
    }
    const next = parseAppData(parsed);
    skipPersist.current = false;
    setData(next);
    setStorageError(null);
    setHydrated(true);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      data,
      hydrated,
      storageError,
      retryStorage,
      resetData,
      exportData,
      importData,
      markRead,
      recordSession,
      recordPractice,
      saveMockAttempt,
      setActiveMock,
      toggleBaseTask,
      addCustomTask,
      toggleCustomTask,
      removeCustomTask,
      updateSettings,
    }),
    [
      data,
      hydrated,
      storageError,
      retryStorage,
      resetData,
      exportData,
      importData,
      markRead,
      recordSession,
      recordPractice,
      saveMockAttempt,
      setActiveMock,
      toggleBaseTask,
      addCustomTask,
      toggleCustomTask,
      removeCustomTask,
      updateSettings,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used inside AppProvider");
  return context;
}
