import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";
import { parseCSV } from "../../services";
import { DAYS_OF_WEEK } from "../../utils";

const DEMO_DATA = `Fecha;Hora;Actividad;Empleado;NIF;Suma de Asistencia;Suma de Target;% Asistencia / Target;% Asistencia / Aforo;Suma de Aforo;En espera;Valoración;Observaciones;Estado;Centro;Sala
01-12-26;07:00:00;ACADEMY GROUP - 4FORM;Constanza San Martin;;12;10;120,00 %;100,00 %;12;;5,00;;Validated;Iccus;Academy Group
01-12-26;07:15:00;BASTIAN FUENTES;Bastian Fuentes Diaz;;1;2;50,00 %;50,00 %;2;;;;Validated;Iccus;Academy & Cancha
01-12-26;07:30:00;CONSTANZA VARGAS;Constanza Vargas;;3;2;150,00 %;150,00 %;2;;;;Validated;Iccus;Academy & Cancha
01-12-26;07:00:00;CRISTOBAL RAMIREZ;Cristóbal Ignacio Ramírez Martin;;0;2;0,00 %;0,00 %;2;;;;Validated;Iccus;Academy & Cancha
01-12-26;07:00:00;DIEGO SARRAS;Diego Sarras;;2;2;100,00 %;100,00 %;2;;;;Validated;Iccus;Academy & Cancha
02-12-26;08:00:00;FRANCISCO VERA;Francisco Vera;;2;2;100,00 %;100,00 %;2;;;;Validated;Iccus;Academy & Cancha
02-12-26;09:00:00;JOSE ARAVENA;Jose Aravena Rodriguez;;1;2;50,00 %;50,00 %;2;;;;Validated;Iccus;Academy & Cancha
03-12-26;10:00:00;JOSE PABLO OLIVARES;Jose Olivares Jarpa;;0;2;0,00 %;0,00 %;2;;;;Validated;Iccus;Academy & Cancha
04-12-26;11:00:00;MATIAS VALDES;Matias Valdes;;1;2;50,00 %;50,00 %;2;;;;Validated;Iccus;Academy & Cancha
05-12-26;12:00:00;PABLO TELLECHEA;Pablo Tellechea;;0;2;0,00 %;0,00 %;2;;;;Validated;Iccus;Academy & Cancha
05-12-26;13:00:00;SEBASTIAN LLANO;Sebastian Llano;;1;2;50,00 %;50,00 %;2;;;;Validated;Iccus;Academy & Cancha`;

const getDefaultDateRange = () => {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const last = new Date(now.getFullYear(), now.getMonth(), 0);
  const fmt = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
  return { start: fmt(first), end: fmt(last) };
};

const GeneralDataContext = createContext(null);

export const GeneralDataProvider = ({ children }) => {
  const [rawData, setRawData] = useState([]);
  const [professionals, setProfessionals] = useState([]);
  const [services, setServices] = useState([]);
  const [selectedProfessionals, setSelectedProfessionals] = useState([]);
  const [selectedServices, setSelectedServices] = useState([]);
  const [dateRange, setDateRange] = useState(getDefaultDateRange());
  const [avgTicketPrice, setAvgTicketPrice] = useState(15000);
  const [selectedDays, setSelectedDays] = useState(DAYS_OF_WEEK);

  useEffect(() => {
    loadCSV(DEMO_DATA);
  }, []);

  const loadCSV = useCallback((csvText) => {
    const parsed = parseCSV(csvText);
    setRawData(parsed);
    const uniqueProfs = [...new Set(parsed.map((d) => d.empleado))].sort();
    const uniqueServices = [...new Set(parsed.map((d) => d.actividad))].sort();
    setProfessionals(uniqueProfs);
    setServices(uniqueServices);
    setSelectedProfessionals(uniqueProfs);
    setSelectedServices(uniqueServices);
  }, []);

  const filteredData = useMemo(() => {
    let result = rawData;
    if (selectedProfessionals.length > 0)
      result = result.filter((d) => selectedProfessionals.includes(d.empleado));
    else result = [];
    if (selectedServices.length > 0)
      result = result.filter((d) => selectedServices.includes(d.actividad));
    else result = [];
    if (dateRange.start)
      result = result.filter(
        (d) => d.fechaObj.toISOString().split("T")[0] >= dateRange.start
      );
    if (dateRange.end)
      result = result.filter(
        (d) => d.fechaObj.toISOString().split("T")[0] <= dateRange.end
      );
    return result;
  }, [rawData, selectedProfessionals, selectedServices, dateRange]);

  const globalStats = useMemo(() => {
    const totalAtenciones = filteredData.reduce(
      (acc, d) => acc + d.asistencia,
      0
    );
    const totalTarget = filteredData.reduce((acc, d) => acc + d.target, 0);
    const ocupacionGlobal =
      totalTarget > 0 ? (totalAtenciones / totalTarget) * 100 : 0;
    const totalEmptySpots = filteredData.reduce(
      (acc, d) =>
        acc + (d.target > 0 ? Math.max(0, d.target - d.asistencia) : 0),
      0
    );
    return {
      totalAtenciones,
      totalTarget,
      ocupacionGlobal,
      totalEmptySpots,
      opportunityCost: totalEmptySpots * avgTicketPrice,
    };
  }, [filteredData, avgTicketPrice]);

  const value = {
    rawData,
    filteredData,
    professionals,
    services,
    globalStats,
    selectedProfessionals,
    setSelectedProfessionals,
    selectedServices,
    setSelectedServices,
    dateRange,
    setDateRange,
    avgTicketPrice,
    setAvgTicketPrice,
    selectedDays,
    setSelectedDays,
    loadCSV,
  };

  return (
    <GeneralDataContext.Provider value={value}>
      {children}
    </GeneralDataContext.Provider>
  );
};

export const useGeneralData = () => {
  const ctx = useContext(GeneralDataContext);
  if (!ctx)
    throw new Error("useGeneralData debe usarse dentro de GeneralDataProvider");
  return ctx;
};
