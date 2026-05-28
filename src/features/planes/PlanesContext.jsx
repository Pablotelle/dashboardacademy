import React, { createContext, useContext, useState, useCallback } from "react";
import { parsePlanesExcel } from "../../services";
import { useXLSX } from "../../hooks";

const generateMockData = () => {
  const professionals = [
    "Matias Valdes",
    "Diego Sarras",
    "Daniel Yanez",
    "Sergio Oyharcabal",
    "Bastian Fuentes",
  ];
  const plans = ["Plan Básico", "Plan Premium", "Sin Plan"];
  const now = new Date();
  return Array.from({ length: 150 }, (_, i) => {
    const offset = Math.floor(Math.random() * 12) - 3;
    const date = new Date(
      now.getFullYear(),
      now.getMonth() + offset,
      Math.floor(Math.random() * 28) + 1
    );
    return {
      id: i + 1,
      nombre: `Cliente de Prueba ${i + 1}`,
      fechaFinalizacion: date.toISOString().split("T")[0],
      profesional:
        professionals[Math.floor(Math.random() * professionals.length)],
      plan: plans[Math.floor(Math.random() * plans.length)],
    };
  });
};

const PlanesContext = createContext(null);

export const PlanesProvider = ({ children }) => {
  const [data, setData] = useState(generateMockData);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const isXlsxLoaded = useXLSX();

  const loadFile = useCallback((file) => {
    setIsLoading(true);
    setError(null);
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        if (!window.XLSX) throw new Error("La librería aún no ha cargado.");
        const wb = window.XLSX.read(evt.target.result, {
          type: "array",
          cellDates: true,
        });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rawData = window.XLSX.utils.sheet_to_json(ws, { defval: "" });
        setData(parsePlanesExcel(rawData));
      } catch (err) {
        setError("Error al leer el archivo. Verifica el formato.");
      } finally {
        setIsLoading(false);
      }
    };
    reader.onerror = () => {
      setError("Error al leer el archivo.");
      setIsLoading(false);
    };
    reader.readAsArrayBuffer(file);
  }, []);

  return (
    <PlanesContext.Provider
      value={{ data, isLoading, error, loadFile, isXlsxLoaded }}
    >
      {children}
    </PlanesContext.Provider>
  );
};

export const usePlanes = () => {
  const ctx = useContext(PlanesContext);
  if (!ctx) throw new Error("usePlanes debe usarse dentro de PlanesProvider");
  return ctx;
};
