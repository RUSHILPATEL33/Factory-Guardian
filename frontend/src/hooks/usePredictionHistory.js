import { useCallback, useEffect, useState } from "react";
import { clearPredictions, deletePrediction as deleteServerPrediction, getPredictions } from "../services/api";

export function usePredictionHistory() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setHistory(await getPredictions());
    } catch (requestError) {
      setError(requestError?.response?.data?.message || "Could not load server prediction history.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const savePrediction = useCallback(async (prediction, input) => {
    if (!prediction?.id) {
      await refresh();
      throw new Error("Prediction was not persisted to server history.");
    }
    await refresh();
    return {
      id: prediction.id,
      createdAt: new Date().toISOString(),
      input,
      result: prediction,
    };
  }, [refresh]);

  const deletePrediction = useCallback(async (id) => {
    await deleteServerPrediction(id);
    await refresh();
  }, [refresh]);

  const clearHistory = useCallback(async () => {
    await clearPredictions();
    await refresh();
  }, [refresh]);

  return { history, loading, error, refresh, savePrediction, deletePrediction, clearHistory };
}
