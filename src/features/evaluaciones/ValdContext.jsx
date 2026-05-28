import React, { createContext, useContext, useState, useCallback } from "react";
import { parseValdExcel } from "../../services";
import { useXLSX } from "../../hooks";

const ValdContext = createContext(null);

export const ValdProvider = ({ children }) => {
  const [data, setData] = useState([]);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const isXlsxLoaded = useXLSX();

  const loadFile = useCallback(
    (file) => {
      if (!isXlsxLoaded) {
        setError(
          "La biblioteca Excel se está cargando. Intenta en unos segundos."
        );
        return;
      }
      setFileName(file.name);
      setError("");
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const workbook = window.XLSX.read(e.target.result, {
            type: "binary",
          });
          const sheetName = workbook.SheetNames.includes("MST - Vald")
            ? "MST - Vald"
            : workbook.SheetNames[0];
          const rawData = window.XLSX.utils.sheet_to_json(
            workbook.Sheets[sheetName],
            { header: 1 }
          );
          setData(parseValdExcel(rawData));
        } catch (err) {
          setError(err.message || "Error al leer el archivo Excel.");
          setData([]);
        }
      };
      reader.onerror = () => setError("Error al cargar el archivo.");
      reader.readAsBinaryString(file);
    },
    [isXlsxLoaded]
  );

  return (
    <ValdContext.Provider
      value={{ data, fileName, error, loadFile, isXlsxLoaded }}
    >
      {children}
    </ValdContext.Provider>
  );
};

export const useVald = () => {
  const ctx = useContext(ValdContext);
  if (!ctx) throw new Error("useVald debe usarse dentro de ValdProvider");
  return ctx;
};
