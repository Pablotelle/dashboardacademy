import React, { useState, useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  ZAxis,
  ReferenceLine,
  ComposedChart,
  Cell,
  Legend,
  Tooltip as RechartsTooltip,
} from "recharts";
import {
  Calendar,
  Users,
  Activity,
  Clock,
  Sparkles,
  Loader2,
  FileText,
  Lightbulb,
  DollarSign,
  TrendingDown,
  CalendarDays,
  Target,
  BarChart2,
} from "lucide-react";
import { useGeneralData } from "./GeneralDataContext";
import { useSort, useGemini } from "../../hooks";
import {
  MultiSelect,
  CustomTooltip,
  CustomScatterTooltip,
  AIResultCard,
  ModalWrapper,
} from "../../components";
import {
  formatNumber,
  formatCurrency,
  getCellColor,
  getHeatmapColor,
  getStatusColor,
  DAY_MAP,
  DAYS_OF_WEEK,
} from "../../utils";

const useTablaOcupacion = (filteredData, sortConfig, sortItems) => {
  return useMemo(() => {
    const grouped = {};
    filteredData.forEach((d) => {
      if (!grouped[d.empleado])
        grouped[d.empleado] = { asistencia: 0, target: 0 };
      grouped[d.empleado].asistencia += d.asistencia;
      grouped[d.empleado].target += d.target;
    });
    const rows = Object.entries(grouped).map(([name, data]) => {
      const tasa = data.target > 0 ? (data.asistencia / data.target) * 100 : 0;
      return {
        profesional: name,
        asistencia: data.asistencia,
        target: data.target,
        tasa: parseFloat(tasa.toFixed(1)),
        status: getStatusColor(tasa),
      };
    });
    return sortItems(rows, {
      profesional: (a, b) => a.profesional.localeCompare(b.profesional),
    });
  }, [filteredData, sortConfig]);
};

const useMatrizHoraria = (
  filteredData,
  sortConfig,
  sortItems,
  selectedDays
) => {
  return useMemo(() => {
    const horasSet = new Set();
    const dataByProf = {};
    const totalsByHour = {};
    const normalizeHour = (t) => {
      if (!t) return "00:00";
      const parts = t.split(":");
      let h = parseInt(parts[0], 10);
      let m = parseInt(parts[1], 10);
      if (m === 15) h += 1;
      return `${h.toString().padStart(2, "0")}:00`;
    };
    const matrix = filteredData.filter((d) =>
      selectedDays.includes(DAY_MAP[d.fechaObj.getDay()])
    );
    matrix.forEach((d) => {
      const h = normalizeHour(d.hora);
      horasSet.add(h);
      if (!dataByProf[d.empleado]) dataByProf[d.empleado] = {};
      if (!dataByProf[d.empleado][h])
        dataByProf[d.empleado][h] = { asistencia: 0, target: 0 };
      dataByProf[d.empleado][h].asistencia += d.asistencia;
      dataByProf[d.empleado][h].target += d.target;
      if (!totalsByHour[h]) totalsByHour[h] = { asistencia: 0, target: 0 };
      totalsByHour[h].asistencia += d.asistencia;
      totalsByHour[h].target += d.target;
    });
    const columnas = Array.from(horasSet).sort();
    let filas = Object.keys(dataByProf).map((prof) => {
      const row = { profesional: prof };
      columnas.forEach((h) => {
        const d = dataByProf[prof][h];
        row[h] = d
          ? d.target > 0
            ? (d.asistencia / d.target) * 100
            : 0
          : null;
      });
      return row;
    });
    filas = sortItems(filas, {
      profesional: (a, b) => a.profesional.localeCompare(b.profesional),
    });
    const filaTotal = { profesional: "PROMEDIO TOTAL ACADEMIA" };
    columnas.forEach((h) => {
      const d = totalsByHour[h];
      filaTotal[h] = d
        ? d.target > 0
          ? (d.asistencia / d.target) * 100
          : 0
        : null;
    });
    return { columnas, filas, filaTotal };
  }, [filteredData, sortConfig, selectedDays]);
};

export default function GeneralTab() {
  const {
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
  } = useGeneralData();

  const { sortConfig, requestSort, getSortIcon, sortItems } = useSort(
    "profesional",
    "asc"
  );
  const {
    sortConfig: occSort,
    requestSort: requestOccSort,
    getSortIcon: getOccIcon,
    sortItems: sortOccItems,
  } = useSort("tasa", "desc");
  const [timeGranularity, setTimeGranularity] = useState("day");
  const [aiTarget, setAiTarget] = useState("global");
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [dailyModal, setDailyModal] = useState({
    open: false,
    date: null,
    details: [],
  });
  const {
    generate,
    result: aiReport,
    isLoading: isGeneratingAI,
    error: aiError,
    clear: clearAI,
  } = useGemini();
  const {
    generate: generateSchedule,
    result: scheduleResult,
    isLoading: isGeneratingSchedule,
  } = useGemini();
  const tablaOcupacion = useTablaOcupacion(filteredData, occSort, sortOccItems);
  const matrizHoraria = useMatrizHoraria(
    filteredData,
    sortConfig,
    sortItems,
    selectedDays
  );

  const atencionesPorDia = useMemo(() => {
    const counts = Array(7).fill(0);
    filteredData.forEach((d) => (counts[d.fechaObj.getDay()] += d.asistencia));
    return ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((name, i) => ({
      name,
      value: counts[i === 6 ? 0 : i + 1],
    }));
  }, [filteredData]);

  const timeChartData = useMemo(() => {
    const grouped = {};
    filteredData.forEach((d) => {
      const date = d.fechaObj;
      const m = date.getMonth();
      const y = date.getFullYear();
      let key = "";
      switch (timeGranularity) {
        case "day":
          key = `${date.getDate()}/${m + 1}`;
          break;
        case "month":
          key = `${m + 1}/${y}`;
          break;
        case "year":
          key = `${y}`;
          break;
        default:
          key = `${date.getDate()}/${m + 1}`;
      }
      grouped[key] = (grouped[key] || 0) + d.asistencia;
    });
    return Object.entries(grouped).map(([name, value]) => ({ name, value }));
  }, [filteredData, timeGranularity]);

  const performanceQuadrantData = useMemo(() => {
    const grouped = {};
    filteredData.forEach((d) => {
      if (!grouped[d.empleado])
        grouped[d.empleado] = { name: d.empleado, asistencia: 0, target: 0 };
      grouped[d.empleado].asistencia += d.asistencia;
      grouped[d.empleado].target += d.target;
    });
    return Object.values(grouped)
      .map((item) => ({
        name: item.name,
        x: item.asistencia,
        y:
          item.target > 0
            ? parseFloat(((item.asistencia / item.target) * 100).toFixed(1))
            : 0,
        z: item.target,
      }))
      .filter((item) => item.z > 0);
  }, [filteredData]);

  const heatmapData = useMemo(() => {
    if (filteredData.length === 0) return [];
    const dates = filteredData.map((d) => d.fechaObj);
    const minDate = new Date(Math.min(...dates));
    const maxDate = new Date(Math.max(...dates));
    minDate.setHours(0, 0, 0, 0);
    maxDate.setHours(0, 0, 0, 0);
    const dayMap = {};
    filteredData.forEach((d) => {
      const key = d.fechaObj.toDateString();
      if (!dayMap[key]) dayMap[key] = { count: 0, totalTarget: 0 };
      dayMap[key].count += d.asistencia;
      dayMap[key].totalTarget += d.target;
    });
    const grid = [];
    const current = new Date(minDate);
    const startDay = current.getDay();
    const offset = startDay === 0 ? 6 : startDay - 1;
    for (let i = 0; i < offset; i++) grid.push(null);
    while (current <= maxDate) {
      const key = current.toDateString();
      const data = dayMap[key];
      grid.push({
        date: new Date(current),
        occupancy:
          data?.totalTarget > 0 ? (data.count / data.totalTarget) * 100 : 0,
        count: data?.count ?? 0,
        hasData: !!data,
      });
      current.setDate(current.getDate() + 1);
    }
    return grid;
  }, [filteredData]);

  const handleDayClick = (date) => {
    if (!date) return;
    const dayData = filteredData.filter(
      (d) =>
        d.fechaObj.getDate() === date.getDate() &&
        d.fechaObj.getMonth() === date.getMonth() &&
        d.fechaObj.getFullYear() === date.getFullYear()
    );
    const statsByProf = {};
    dayData.forEach((d) => {
      if (!statsByProf[d.empleado])
        statsByProf[d.empleado] = { asistencia: 0, target: 0 };
      statsByProf[d.empleado].asistencia += d.asistencia;
      statsByProf[d.empleado].target += d.target;
    });
    const details = Object.entries(statsByProf)
      .map(([prof, st]) => ({
        professional: prof,
        asistencia: st.asistencia,
        target: st.target,
        tasa: st.target > 0 ? (st.asistencia / st.target) * 100 : 0,
      }))
      .sort((a, b) => b.tasa - a.tasa);
    setDailyModal({ open: true, date, details });
  };

  const handleGenerateAI = async () => {
    const topPerformers = tablaOcupacion
      .slice(0, 3)
      .map((p) => `${p.profesional} (${p.tasa}%)`)
      .join(", ");
    const lowPerformers = tablaOcupacion
      .slice(-3)
      .map((p) => `${p.profesional} (${p.tasa}%)`)
      .join(", ");
    const prompt =
      aiTarget === "global"
        ? `Analiza KPIs globales academia deportiva: Total Atenciones: ${
            globalStats.totalAtenciones
          }, Ocupación: ${globalStats.ocupacionGlobal.toFixed(
            1
          )}%, Costo Oportunidad: ${formatCurrency(
            globalStats.opportunityCost
          )}, Top: ${topPerformers}, Bajo: ${lowPerformers}. Reporte gerencial en Español: 1.Resumen 2.Hallazgos 3.Recomendaciones.`
        : `Analiza profesional "${aiTarget}": Ocupación: ${
            tablaOcupacion.find((p) => p.profesional === aiTarget)?.tasa
          }%, Promedio: ${globalStats.ocupacionGlobal.toFixed(
            1
          )}%. Reporte en Español: 1.Evaluación 2.Horarios 3.Plan de Acción.`;
    setAiModalOpen(false);
    await generate(prompt);
  };

  const handleGenerateSchedule = async () => {
    const summary = matrizHoraria.columnas
      .map((h) => {
        const vals = matrizHoraria.filas
          .map((f) => f[h])
          .filter((v) => v !== null);
        const avg = vals.length
          ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(0)
          : 0;
        return `${h}: ${avg}%`;
      })
      .join(", ");
    await generateSchedule(
      `Analiza ocupación por hora: ${summary}. Dame 3 recomendaciones tácticas en Español.`
    );
  };
  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      <ModalWrapper
        isOpen={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        maxWidth="max-w-md"
      >
        <div className="p-6">
          <h3 className="text-lg font-bold text-slate-800 mb-4">
            Configurar Reporte Analítico
          </h3>
          <select
            value={aiTarget}
            onChange={(e) => setAiTarget(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm mb-4"
          >
            <option value="global">✨ Resumen Global</option>
            {tablaOcupacion.map((p) => (
              <option key={p.profesional} value={p.profesional}>
                👤 {p.profesional}
              </option>
            ))}
          </select>
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setAiModalOpen(false)}
              className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Cancelar
            </button>
            <button
              onClick={handleGenerateAI}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium flex items-center gap-2"
            >
              <Sparkles size={16} /> Generar
            </button>
          </div>
        </div>
      </ModalWrapper>

      <ModalWrapper
        isOpen={dailyModal.open}
        onClose={() => setDailyModal({ open: false })}
        maxWidth="max-w-lg"
      >
        <div className="p-5 border-b border-slate-100">
          <h3 className="text-lg font-bold text-slate-800">
            {dailyModal.date?.toLocaleDateString("es-CL", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </h3>
        </div>
        <div className="overflow-y-auto max-h-96">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 sticky top-0">
              <tr>
                <th className="px-4 py-3 text-left">Profesional</th>
                <th className="px-4 py-3 text-center">Asist.</th>
                <th className="px-4 py-3 text-center">Target</th>
                <th className="px-4 py-3 text-center">Ocup.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dailyModal.details?.map((row, i) => (
                <tr key={i} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium">{row.professional}</td>
                  <td className="px-4 py-3 text-center">{row.asistencia}</td>
                  <td className="px-4 py-3 text-center">{row.target}</td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-bold ${
                        row.tasa > 75
                          ? "bg-green-100 text-green-800"
                          : row.tasa >= 60
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {row.tasa.toFixed(0)}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ModalWrapper>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 z-20 relative">
        <MultiSelect
          label="Profesional"
          icon={Users}
          options={professionals}
          selected={selectedProfessionals}
          onChange={setSelectedProfessionals}
        />
        <MultiSelect
          label="Servicio / Actividad"
          icon={Activity}
          options={services}
          selected={selectedServices}
          onChange={setSelectedServices}
        />
        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-600 flex items-center gap-2">
            <Calendar size={16} /> Desde
          </label>
          <input
            type="date"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            value={dateRange.start}
            onChange={(e) =>
              setDateRange({ ...dateRange, start: e.target.value })
            }
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-600 flex items-center gap-2">
            <Calendar size={16} /> Hasta
          </label>
          <input
            type="date"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            value={dateRange.end}
            onChange={(e) =>
              setDateRange({ ...dateRange, end: e.target.value })
            }
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 border-l-4 border-l-blue-500">
          <p className="text-slate-500 font-medium">Total Atenciones</p>
          <p className="text-3xl font-bold text-slate-800 mt-1">
            {formatNumber(globalStats.totalAtenciones)}
          </p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 border-l-4 border-l-purple-500">
          <p className="text-slate-500 font-medium">Ocupación Global</p>
          <p className="text-3xl font-bold text-slate-800 mt-1">
            {globalStats.ocupacionGlobal.toFixed(1)}%
          </p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 border-l-4 border-l-red-500 md:col-span-2 flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <p className="text-slate-500 font-medium flex items-center gap-2">
              <TrendingDown size={18} className="text-red-500" /> Costo de
              Oportunidad
            </p>
            <p className="text-3xl font-bold text-slate-800 mt-1">
              {formatCurrency(globalStats.opportunityCost)}
            </p>
            <p className="text-xs text-red-400 mt-1">
              {formatNumber(globalStats.totalEmptySpots)} cupos vacíos
            </p>
          </div>
          <div className="flex-1 bg-slate-50 p-3 rounded-lg border border-slate-100">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
              Ticket promedio ($)
            </label>
            <div className="flex items-center gap-2">
              <DollarSign size={16} className="text-slate-400" />
              <input
                type="number"
                value={avgTicketPrice}
                onChange={(e) => setAvgTicketPrice(Number(e.target.value))}
                className="w-full bg-transparent border-b border-slate-300 focus:border-blue-500 focus:outline-none py-1 font-mono text-slate-700"
              />
            </div>
          </div>
        </div>
      </div>

      <AIResultCard
        content={aiReport}
        error={aiError}
        onClose={clearAI}
        title={`Análisis IA ${
          aiTarget !== "global" ? `(${aiTarget})` : "(Global)"
        }`}
      />

      <div className="flex justify-end">
        <button
          onClick={() => setAiModalOpen(true)}
          disabled={isGeneratingAI || filteredData.length === 0}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium shadow-md hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2"
        >
          {isGeneratingAI ? (
            <Loader2 className="animate-spin" size={16} />
          ) : (
            <FileText size={16} />
          )}
          {isGeneratingAI ? "Generando..." : "Reporte Analítico IA"}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 h-96 flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Activity size={20} className="text-blue-500" /> Evolución de
              Atenciones
            </h3>
            <select
              value={timeGranularity}
              onChange={(e) => setTimeGranularity(e.target.value)}
              className="px-3 py-1 border border-slate-300 rounded text-sm bg-slate-50"
            >
              <option value="day">Diario</option>
              <option value="month">Mensual</option>
              <option value="year">Anual</option>
            </select>
          </div>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timeChartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tickFormatter={formatNumber} />
                <RechartsTooltip content={<CustomTooltip />} />
                <Bar
                  dataKey="value"
                  fill="#3b82f6"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={60}
                  name="Atenciones"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 h-96 flex flex-col">
          <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Calendar size={20} className="text-purple-500" /> Tendencia Semanal
          </h3>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={atencionesPorDia}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis tickFormatter={formatNumber} />
                <RechartsTooltip content={<CustomTooltip />} />
                <Bar
                  dataKey="value"
                  fill="#8b5cf6"
                  radius={[4, 4, 0, 0]}
                  name="Atenciones"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 h-96 flex flex-col">
        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
          <Target size={20} className="text-indigo-500" /> Cuadrante de
          Rendimiento
        </h3>
        <div className="flex-1 min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" dataKey="x" name="Asistencia" />
              <YAxis type="number" dataKey="y" name="Ocupación" unit="%" />
              <ZAxis dataKey="z" range={[50, 400]} />
              <RechartsTooltip content={<CustomScatterTooltip />} />
              <Scatter data={performanceQuadrantData}>
                {performanceQuadrantData.map((e, i) => (
                  <Cell
                    key={i}
                    fill={
                      e.y > 75 ? "#10b981" : e.y < 60 ? "#ef4444" : "#f59e0b"
                    }
                  />
                ))}
              </Scatter>
              <ReferenceLine
                y={70}
                stroke="#cbd5e1"
                strokeDasharray="3 3"
                label="Meta 70%"
              />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-200">
          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Activity size={20} className="text-emerald-500" /> Tasa de
            Ocupación por Profesional
          </h3>
        </div>
        <div className="overflow-x-auto max-h-96">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 sticky top-0 border-b border-slate-200">
              <tr>
                <th
                  className="px-6 py-4 cursor-pointer hover:bg-slate-100"
                  onClick={() => requestOccSort("profesional")}
                >
                  <div className="flex items-center gap-1">
                    Profesional {getOccIcon("profesional")}
                  </div>
                </th>
                <th
                  className="px-6 py-4 text-center cursor-pointer hover:bg-slate-100"
                  onClick={() => requestOccSort("asistencia")}
                >
                  <div className="flex items-center justify-center gap-1">
                    Atendidos {getOccIcon("asistencia")}
                  </div>
                </th>
                <th
                  className="px-6 py-4 text-center cursor-pointer hover:bg-slate-100"
                  onClick={() => requestOccSort("tasa")}
                >
                  <div className="flex items-center justify-center gap-1">
                    Ocupación {getOccIcon("tasa")}
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tablaOcupacion.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  <td className="px-6 py-4 font-medium text-slate-900">
                    {row.profesional}
                  </td>
                  <td className="px-6 py-4 text-center">
                    {formatNumber(row.asistencia)}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span
                      className={`px-3 py-1 rounded-full text-sm font-bold border ${
                        row.status === "green"
                          ? "bg-green-100 text-green-800 border-green-200"
                          : row.status === "yellow"
                          ? "bg-yellow-100 text-yellow-800 border-yellow-200"
                          : "bg-red-100 text-red-800 border-red-200"
                      }`}
                    >
                      {row.tasa}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-visible relative">
        <div className="p-6 border-b border-slate-200 bg-slate-50 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Clock size={20} className="text-orange-500" /> Matriz de Ocupación
            Horaria
          </h3>
          <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
            <div className="w-64 z-30">
              <MultiSelect
                options={DAYS_OF_WEEK}
                selected={selectedDays}
                onChange={setSelectedDays}
              />
            </div>
            <button
              onClick={handleGenerateSchedule}
              disabled={isGeneratingSchedule}
              className="px-4 py-2 bg-white border border-orange-200 text-orange-700 rounded-lg text-sm font-medium hover:bg-orange-50 flex items-center gap-2"
            >
              {isGeneratingSchedule ? (
                <Loader2 className="animate-spin" size={16} />
              ) : (
                <Lightbulb size={16} />
              )}
              Sugerir Mejoras ✨
            </button>
          </div>
        </div>
        {scheduleResult && (
          <div className="bg-orange-50 p-4 border-b border-orange-100">
            <h4 className="font-bold text-orange-800 text-sm mb-2 flex items-center gap-2">
              <Lightbulb size={14} /> Recomendaciones:
            </h4>
            <p className="text-sm text-orange-900 whitespace-pre-line">
              {scheduleResult}
            </p>
          </div>
        )}
        <div className="overflow-x-auto max-h-[500px]">
          <table className="w-full text-left text-sm text-slate-600 border-collapse">
            <thead className="bg-white sticky top-0 z-20 shadow-sm border-b border-slate-200">
              <tr>
                <th
                  className="px-4 py-3 border-r border-slate-100 min-w-[200px] sticky left-0 bg-white z-30 cursor-pointer hover:bg-slate-50"
                  onClick={() => requestSort("profesional")}
                >
                  <div className="flex items-center justify-between">
                    Profesional {getSortIcon("profesional")}
                  </div>
                </th>
                {matrizHoraria.columnas.map((h) => (
                  <th
                    key={h}
                    className="px-2 py-3 text-center min-w-[80px] border-r border-slate-100 cursor-pointer hover:bg-slate-50"
                    onClick={() => requestSort(h)}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {matrizHoraria.filas.map((fila, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900 border-r border-slate-100 sticky left-0 bg-white z-10">
                    {fila.profesional}
                  </td>
                  {matrizHoraria.columnas.map((h) => (
                    <td
                      key={h}
                      className={`px-2 py-3 text-center border-r border-white ${getCellColor(
                        fila[h]
                      )}`}
                    >
                      {fila[h] !== null ? `${fila[h].toFixed(0)}%` : "-"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-100 font-bold sticky bottom-0 z-20 border-t-2 border-slate-300">
              <tr>
                <td className="px-4 py-3 border-r border-slate-200 sticky left-0 bg-slate-100 z-30">
                  {matrizHoraria.filaTotal.profesional}
                </td>
                {matrizHoraria.columnas.map((h) => (
                  <td
                    key={h}
                    className={`px-2 py-3 text-center border-r border-slate-200 ${getCellColor(
                      matrizHoraria.filaTotal[h]
                    )}`}
                  >
                    {matrizHoraria.filaTotal[h] !== null
                      ? `${matrizHoraria.filaTotal[h].toFixed(0)}%`
                      : "-"}
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="p-6 border-b border-slate-200 bg-slate-50">
          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <CalendarDays size={20} className="text-blue-500" /> Mapa de Calor
            de Ocupación
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            Haz clic en un día para ver detalle.
          </p>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-7 gap-2 mb-2 text-center text-xs font-bold text-slate-400 uppercase">
            {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {heatmapData.map((day, i) => {
              if (!day)
                return (
                  <div
                    key={`e-${i}`}
                    className="aspect-square bg-transparent"
                  />
                );
              return (
                <div
                  key={i}
                  onClick={() => day.hasData && handleDayClick(day.date)}
                  className={`aspect-square rounded-lg flex flex-col items-center justify-center text-xs border border-slate-100 transition-all hover:scale-105 cursor-pointer ${getHeatmapColor(
                    day
                  )}`}
                >
                  {day.hasData ? (
                    <>
                      <span className="font-bold text-sm opacity-80">
                        {day.date.getDate()}
                      </span>
                      <span className="font-bold">
                        {day.occupancy.toFixed(0)}%
                      </span>
                    </>
                  ) : (
                    <span className="text-slate-300">{day.date.getDate()}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
