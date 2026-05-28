import { useState, useEffect, useCallback, useDeferredValue } from "react";
import { ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { callGeminiAPI } from "../services";

export const useDebounce = (value, delay = 200) => {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
};

export const useDeferredSearch = (value) => useDeferredValue(value);

export const useSort = (defaultKey = "", defaultDirection = "asc") => {
  const [sortConfig, setSortConfig] = useState({
    key: defaultKey,
    direction: defaultDirection,
  });

  const requestSort = useCallback((key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  }, []);

  const getSortIcon = useCallback(
    (columnKey) => {
      if (sortConfig.key !== columnKey)
        return <ArrowUpDown size={14} className="text-slate-300 ml-1" />;
      return sortConfig.direction === "asc" ? (
        <ArrowUp size={14} className="text-blue-600 ml-1" />
      ) : (
        <ArrowDown size={14} className="text-blue-600 ml-1" />
      );
    },
    [sortConfig]
  );

  const sortItems = useCallback(
    (items, comparators = {}) => {
      if (!sortConfig.key) return items;
      return [...items].sort((a, b) => {
        const customCompare = comparators[sortConfig.key];
        if (customCompare)
          return sortConfig.direction === "asc"
            ? customCompare(a, b)
            : customCompare(b, a);
        const valA = a[sortConfig.key];
        const valB = b[sortConfig.key];
        if (typeof valA === "string") {
          return sortConfig.direction === "asc"
            ? valA.localeCompare(valB)
            : valB.localeCompare(valA);
        }
        return sortConfig.direction === "asc" ? valA - valB : valB - valA;
      });
    },
    [sortConfig]
  );

  return { sortConfig, requestSort, getSortIcon, sortItems };
};

export const useXLSX = () => {
  const [isLoaded, setIsLoaded] = useState(!!window.XLSX);
  useEffect(() => {
    if (window.XLSX) {
      setIsLoaded(true);
      return;
    }
    const existing = document.querySelector("script[data-xlsx]");
    if (existing) {
      existing.addEventListener("load", () => setIsLoaded(true));
      return;
    }
    const script = document.createElement("script");
    script.src =
      "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
    script.async = true;
    script.dataset.xlsx = "true";
    script.onload = () => setIsLoaded(true);
    document.body.appendChild(script);
  }, []);
  return isLoaded;
};

export const useGemini = () => {
  const [result, setResult] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const generate = useCallback(async (prompt) => {
    setIsLoading(true);
    setError(null);
    setResult("");
    try {
      const text = await callGeminiAPI(prompt);
      setResult(text);
      return text;
    } catch (err) {
      setError(err.message ?? "Error desconocido");
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const clear = useCallback(() => {
    setResult("");
    setError(null);
  }, []);

  return { generate, result, isLoading, error, clear };
};
