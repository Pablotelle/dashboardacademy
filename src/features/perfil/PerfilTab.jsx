import React, { useState, useMemo, useEffect } from "react";
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Legend,
  Tooltip as RechartsTooltip,
} from "recharts";
import {
  ChevronDown,
  Activity,
  Users,
  Target,
  Clock,
  CalendarDays,
  BarChart2,
  Sparkles,
  Loader2,
  Check,
  X,
} from "lucide-react";
import { useGeneralData } from "../general/GeneralDataContext";
import { useVald } from "../evaluaciones/ValdContext";
import { usePlanes } from "../planes/PlanesContext";
import { useGemini } from "../../hooks";
import { MultiSelect, AIResultCard, CustomTooltip } from "../../components";
import {
  normalizeProfessionalName,
  formatNumber,
  formatDateDDMMAAAA,
  DAYS_OF_WEEK,
  DAY_MAP,
  MONTH_NAMES,
} from "../../utils";

const useUnifiedProfessionals = (rawData, valdData, planesData) => {
  return useMemo(() => {
    const map = {};
    const add = (name) => {
      if (!name || name === "N/A" || name === "Desconocido") return;
      const norm = normalizeProfessionalName(name);
      if (!map[norm]) map[norm] = name;
    };
    rawData.forEach((d) => add(d.empleado));
    valdData.forEach((d) => add(d.name));
    planesData.forEach((d) => add(d.profesional));
    return Object.entries(map)
      .sort((a, b) => a[1].localeCompare(b[1]))
      .map(([norm, display]) => ({ norm, display }));
  }, [rawData, valdData, planesData]);
};

const useProfData = (
  selectedNorm,
  rawData,
  valdData,
  planesData,
  selectedYear,
  selectedDays
) => {
  return useMemo(() => {
    if (!selectedNorm) return null;
    const gen = rawData.filter(
      (d) =>
        normalizeProfessionalName(d.empleado) === selectedNorm &&
        d.fechaObj.getFullYear() === Number(selectedYear) &&
        selectedDays.includes(DAY_MAP[d.fechaObj.getDay()])
    );
    const totalAtenciones = gen.reduce((a, d) => a + d.asistencia, 0);
    const totalTarget = gen.reduce((a, d) => a + d.target, 0);
    const ocupacion =
      totalTarget > 0 ? (totalAtenciones / totalTarget) * 100 : 0;
    const hours = {};
    gen.forEach((d) => {
      const parts = d.hora?.split(":") || ["0", "0"];
      const h = `${parseInt(parts[0], 10).toString().padStart(2, "0")}:00`;
      if (!hours[h]) hours[h] = { hour: h, asistencia: 0, target: 0 };
      hours[h].asistencia += d.asistencia;
      hours[h].target += d.target;
    });
    const scheduleData = Object.values(hours)
      .map((i) => ({
        hour: i.hour,
        occupancy: i.target > 0 ? (i.asistencia / i.target) * 100 : 0,
        asistencia: i.asistencia,
      }))
      .sort((a, b) => a.hour.localeCompare(b.hour));
    const months = {};
    gen.forEach((d) => {
      const mi = d.fechaObj.getMonth();
      if (!months[mi])
        months[mi] = {
          name: MONTH_NAMES[mi],
          monthIdx: mi,
          asistencia: 0,
          target: 0,
        };
      months[mi].asistencia += d.asistencia;
      months[mi].target += d.target;
    });
    const monthlyData = Object.values(months)
      .map((i) => ({
        name: i.name,
        monthIdx: i.monthIdx,
        asistencia: i.asistencia,
        occupancy: i.target > 0 ? (i.asistencia / i.target) * 100 : 0,
      }))
      .sort((a, b) => a.monthIdx - b.monthIdx);
    const vald = valdData.find(
      (d) => normalizeProfessionalName(d.name) === selectedNorm
    );
    const valdMetrics = vald
      ? {
          total: vald.total,
          ok: vald.ok,
          percentOk: vald.percentOk,
          pacientes: vald.pacientes,
        }
      : null;
    const planes = planesData.filter(
      (d) => normalizeProfessionalName(d.profesional) === selectedNorm
    );
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const activos = planes.filter(
      (p) =>
        p.fechaFinalizacion !== "N/A" &&
        new Date(`${p.fechaFinalizacion}T12:00:00`) >= today
    ).length;
    const list = [...planes].sort((a, b) => {
      const da =
        a.fechaFinalizacion !== "N/A"
          ? new Date(`${a.fechaFinalizacion}T12:00:00`)
          : new Date(8640000000000000);
      const db =
        b.fechaFinalizacion !== "N/A"
          ? new Date(`${b.fechaFinalizacion}T12:00:00`)
          : new Date(8640000000000000);
      return da - db;
    });
    return {
      ocupacion,
      totalAtenciones,
      scheduleData,
      monthlyData,
      valdMetrics,
      planes: { activos, total: planes.length, list },
    };
  }, [selectedNorm, rawData, valdData, planesData, selectedYear, selectedDays]);
};

export default function PerfilTab() {
  const { rawData } = useGeneralData();
  const { data: valdData } = useVald();
  const { data: planesData } = usePlanes();
  const currentYear = new Date().getFullYear();
  const [selectedNorm, setSelectedNorm] = useState("");
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedDays, setSelectedDays] = useState(DAYS_OF_WEEK);
  const {
    generate,
    result: aiReport,
    isLoading: isGeneratingAI,
    error: aiError,
    clear: clearAI,
  } = useGemini();
  const unified = useUnifiedProfessionals(rawData, valdData, planesData);

  useEffect(() => {
    if (!selectedNorm && unified.length > 0) setSelectedNorm(unified[0].norm);
  }, [unified, selectedNorm]);

  const profData = useProfData(
    selectedNorm,
    rawData,
    valdData,
    planesData,
    selectedYear,
    selectedDays
  );
  const displayName =
    unified.find((u) => u.norm === selectedNorm)?.display ?? selectedNorm;

  const handleGenerate360 = async () => {
    if (!profData) return;
    const valdStr = profData.valdMetrics
      ? `${profData.valdMetrics.total} evaluaciones, ${profData.valdMetrics.percentOk}% OK`
      : "Sin datos";
    const nextPatients = profData.planes.list
      .slice(0, 3)
      .map((p) => `${p.nombre} (${formatDateDDMMAAAA(p.fechaFinalizacion)})`)
      .join(", ");
    await generate(
      `Reporte 360° para "${displayName}": Ocupación ${selectedYear}: ${profData.ocupacion.toFixed(
        1
      )}% — ${
        profData.totalAtenciones
      } atenciones. Vald: ${valdStr}. Pacientes activos: ${
        profData.planes.activos
      }. Próximos vencimientos: ${
        nextPatients || "ninguno"
      }. Estructura: 1.Párrafo motivador. 2.Insight pacientes por vencer. Tono profesional.`
    );
  };

  if (!profData)
    return (
      <div className="p-8 text-center text-slate-500">
        Carga datos para ver el perfil.
      </div>
    );
  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 w-full md:w-auto">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center font-bold text-2xl flex-shrink-0">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Profesional
              </p>
              <div className="relative">
                <select
                  value={selectedNorm}
                  onChange={(e) => {
                    setSelectedNorm(e.target.value);
                    clearAI();
                  }}
                  className="appearance-none bg-white border border-slate-300 text-slate-800 py-2 pl-3 pr-8 rounded-lg text-sm font-semibold shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 min-w-[250px]"
                >
                  {unified.map((p) => (
                    <option key={p.norm} value={p.norm}>
                      {p.display}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={16}
                  className="absolute right-3 top-2.5 text-slate-500 pointer-events-none"
                />
              </div>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4 border-t sm:border-t-0 sm:border-l border-slate-200 pt-4 sm:pt-0 sm:pl-6 w-full sm:w-auto">
            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1 block">
                Año
              </label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="appearance-none bg-white border border-slate-300 text-slate-800 py-2 pl-3 pr-8 rounded-lg text-sm font-semibold shadow-sm focus:outline-none min-w-[100px]"
              >
                {[2024, 2025, 2026, 2027].map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </select>
            </div>
            <div className="w-64 z-20">
              <MultiSelect
                label="Días"
                options={DAYS_OF_WEEK}
                selected={selectedDays}
                onChange={setSelectedDays}
              />
            </div>
          </div>
        </div>
        <button
          onClick={handleGenerate360}
          disabled={isGeneratingAI}
          className="px-5 py-2.5 bg-indigo-600 text-white font-medium rounded-lg shadow-md hover:bg-indigo-700 flex items-center gap-2 disabled:opacity-70 whitespace-nowrap"
        >
          {isGeneratingAI ? (
            <Loader2 className="animate-spin" size={18} />
          ) : (
            <Sparkles size={18} />
          )}
          Análisis 360° IA
        </button>
      </div>

      <AIResultCard
        content={aiReport}
        error={aiError}
        onClose={clearAI}
        title="Reporte de Rendimiento 360°"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex flex-col justify-center h-40">
          <p className="text-sm text-slate-500 flex items-center gap-1">
            <Activity size={16} /> Ocupación ({selectedYear})
          </p>
          <p className="text-3xl font-bold text-indigo-700 mt-2">
            {profData.ocupacion.toFixed(1)}%
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {formatNumber(profData.totalAtenciones)} atenciones
          </p>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex flex-col justify-center h-40">
          <p className="text-sm text-slate-500 flex items-center gap-1">
            <Users size={16} /> Pacientes y Planes
          </p>
          <p className="text-2xl font-bold text-slate-800 mt-2">
            {profData.planes.activos}{" "}
            <span className="text-sm font-normal text-slate-400">activos</span>
          </p>
          <p className="text-2xl font-bold text-slate-800 mt-1">
            {profData.planes.total}{" "}
            <span className="text-sm font-normal text-slate-400">
              histórico
            </span>
          </p>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex flex-col h-40 lg:col-span-2">
          <p className="text-sm text-slate-500 flex items-center gap-1">
            <Target size={16} /> Eficiencia Vald
          </p>
          {profData.valdMetrics ? (
            <>
              <p className="text-2xl font-bold text-emerald-600 mt-1">
                {profData.valdMetrics.percentOk}% OK{" "}
                <span className="text-sm font-normal text-slate-400">
                  ({profData.valdMetrics.total} evals.)
                </span>
              </p>
              <div className="flex-1 overflow-y-auto mt-2 min-h-0">
                <div className="grid grid-cols-2 gap-1">
                  {profData.valdMetrics.pacientes?.map((p, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2 text-xs text-slate-700 bg-slate-50 px-2 py-1 rounded-md border border-slate-100"
                    >
                      {p.estado === "OK" ? (
                        <div className="w-4 h-4 rounded-full bg-emerald-100 flex items-center justify-center">
                          <Check
                            size={10}
                            className="text-emerald-600"
                            strokeWidth={3}
                          />
                        </div>
                      ) : (
                        <div className="w-4 h-4 rounded-full bg-red-100 flex items-center justify-center">
                          <X
                            size={10}
                            className="text-red-600"
                            strokeWidth={3}
                          />
                        </div>
                      )}
                      <span className="truncate">{p.nombre}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-400 mt-4 italic">
              Sin registros Vald
            </p>
          )}
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 h-96 flex flex-col">
        <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
          <BarChart2 size={18} className="text-blue-500" /> Evolución Mensual (
          {selectedYear})
        </h3>
        <div className="flex-1 min-h-0">
          {profData.monthlyData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={profData.monthlyData}
                margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis
                  yAxisId="left"
                  stroke="#3b82f6"
                  tickFormatter={formatNumber}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  stroke="#10b981"
                  unit="%"
                />
                <RechartsTooltip content={<CustomTooltip />} />
                <Legend />
                <Bar
                  yAxisId="left"
                  dataKey="asistencia"
                  name="Atenciones"
                  fill="#3b82f6"
                  radius={[4, 4, 0, 0]}
                  barSize={40}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="occupancy"
                  name="% Ocupación"
                  stroke="#10b981"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-400 italic text-sm">
              Sin datos para {selectedYear}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 h-96 flex flex-col">
          <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Clock size={18} className="text-blue-500" /> Curva Diaria de
            Ocupación
          </h3>
          <div className="flex-1 min-h-0">
            {profData.scheduleData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={profData.scheduleData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="hour" tick={{ fontSize: 10 }} />
                  <YAxis yAxisId="left" stroke="#6366f1" />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    stroke="#10b981"
                    unit="%"
                  />
                  <RechartsTooltip content={<CustomTooltip />} />
                  <Legend />
                  <Bar
                    yAxisId="left"
                    dataKey="asistencia"
                    fill="#6366f1"
                    radius={[4, 4, 0, 0]}
                    name="Total Atenciones"
                    maxBarSize={40}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="occupancy"
                    stroke="#10b981"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                    name="% Ocupación"
                  />
                </ComposedChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 italic text-sm">
                Sin datos horarios
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col h-96">
          <div className="p-5 border-b border-slate-100 bg-slate-50 rounded-t-xl">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <CalendarDays size={18} className="text-orange-500" /> Estado de
              Planes
            </h3>
          </div>
          <div className="flex-1 overflow-y-auto">
            {profData.planes.list.length > 0 ? (
              <table className="w-full text-sm">
                <thead className="bg-white sticky top-0 border-b border-slate-100">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Paciente
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Plan
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                      Vence
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {profData.planes.list.map((p) => {
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    const exp =
                      p.fechaFinalizacion !== "N/A"
                        ? new Date(`${p.fechaFinalizacion}T12:00:00`)
                        : null;
                    const isExpired = exp && exp < today;
                    const isSoon =
                      exp &&
                      !isExpired &&
                      exp <=
                        new Date(new Date().setDate(new Date().getDate() + 15));
                    return (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium text-slate-700">
                          {p.nombre}
                        </td>
                        <td className="px-4 py-3 text-slate-500 text-xs">
                          {p.plan}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex px-2 py-1 rounded-md text-[11px] font-bold ${
                              isExpired
                                ? "bg-red-100 text-red-700"
                                : isSoon
                                ? "bg-orange-100 text-orange-700"
                                : "bg-emerald-100 text-emerald-700"
                            }`}
                          >
                            {formatDateDDMMAAAA(p.fechaFinalizacion)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 italic text-sm">
                Sin pacientes asignados.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
