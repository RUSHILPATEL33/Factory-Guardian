import { useCallback, useEffect, useState } from "react";

export const HISTORY_KEY = "factory-guardian-predictions";

function readHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export function usePredictionHistory() {
  const [history, setHistory] = useState(readHistory);

  useEffect(() => {
    const refresh = () => setHistory(readHistory());
    window.addEventListener("storage", refresh);
    window.addEventListener("factory-guardian-history-changed", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("factory-guardian-history-changed", refresh);
    };
  }, []);

  const savePrediction = useCallback((prediction, input) => {
    const record = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      input,
      result: prediction,
    };
    const next = [record, readHistory()].flat().slice(0, 100);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("factory-guardian-history-changed"));
    return record;
  }, []);

  const deletePrediction = useCallback((id) => {
    const next = readHistory().filter((record) => record.id !== id);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("factory-guardian-history-changed"));
  }, []);

  const clearHistory = useCallback(() => {
    localStorage.removeItem(HISTORY_KEY);
    window.dispatchEvent(new Event("factory-guardian-history-changed"));
  }, []);

  return { history, savePrediction, deletePrediction, clearHistory };
}
