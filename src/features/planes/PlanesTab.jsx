import React, { useState, useMemo } from "react";
import {
  Upload,
  Calendar,
  Users,
  Activity,
  ChevronDown,
  AlertTriangle,
  Search,
  Smartphone,
  Sparkles,
  Loader2,
  XCircle,
  BarChart3,
  Trophy,
} from "lucide-react";
import { usePlanes } from "./PlanesContext";
import { useSort, useDebounce, useGemini } from "../../hooks";
import { ModalWrapper, CopyButton } from "../../components";
import { formatDateDDMMAAAA } from "../../utils";

export default function PlanesTab() {
  const { data, isLoading, error, loadFile } = usePlanes();
  const [searchRaw, setSearchRaw] = useState("");
  const searchTerm = useDebounce(searchRaw, 200);
  const [filterProf, setFilterProf] = useState("Todos");
  const [filterPlan, setFilterPlan] = useState("Todos");
  const [dateRange, setDateRange] = useState({ start: "", end: "" });
  const { sortConfig, requestSort, getSortIcon, sortItems } = useSort(
    "fechaFinalizacion",
    "asc"
  );
  const [renewalModal, setRenewalModal] = useState({
    open: false,
    patient: null,
  });
  const {
    generate,
    result: renewalMessage,
    isLoading: isGeneratingRenewal,
    clear: clearRenewal,
  } = useGemini();

  const uniqueProfessionals = useMemo(
    () => [
      "Todos",
      ...[
        ...new Set(data.map((i) => i.profesional).filter((p) => p !== "N/A")),
      ].sort(),
    ],
    [data]
  );
  const uniquePlans = useMemo(
    () => [
      "Todos",
      ...[
        ...new Set(data.map((i) => i.plan).filter((p) => p !== "N/A")),
      ].sort(),
    ],
    [data]
  );

  const filteredData = useMemo(() => {
    let result = data;
    if (searchTerm)
      result = result.filter((i) =>
        i.nombre.toLowerCase().includes(searchTerm.toLowerCase())
      );
    if (filterProf !== "Todos")
      result = result.filter((i) => i.profesional === filterProf);
    if (filterPlan !== "Todos")
      result = result.filter((i) => i.plan === filterPlan);
    if (dateRange.start)
      result = result.filter(
        (i) =>
          i.fechaFinalizacion !== "N/A" &&
          i.fechaFinalizacion >= dateRange.start
      );
    if (dateRange.end)
      result = result.filter(
        (i) =>
          i.fechaFinalizacion !== "N/A" && i.fechaFinalizacion <= dateRange.end
      );
    return sortItems(result);
  }, [data, searchTerm, filterProf, filterPlan, dateRange, sortConfig]);

  const kpiData = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const m = today.getMonth();
    const y = today.getFullYear();
    let activos = 0;
    let vencenEsteMes = 0;
    const desglose = {};
    data.forEach((item) => {
      if (!item.fechaFinalizacion || item.fechaFinalizacion === "N/A") return;
      const [yr, mo, dy] = item.fechaFinalizacion.split("-").map(Number);
      const exp = new Date(yr, mo - 1, dy);
      if (exp >= today) activos++;
      if (exp.getMonth() === m && exp.getFullYear() === y) {
        vencenEsteMes++;
        if (item.profesional !== "N/A")
          desglose[item.profesional] = (desglose[item.profesional] || 0) + 1;
      }
    });
    return {
      activos,
      vencenEsteMes,
      desglose: Object.entries(desglose).sort((a, b) => b[1] - a[1]),
    };
  }, [data]);

  const chartData = useMemo(() => {
    const monthNames = [
      "Ene",
      "Feb",
      "Mar",
      "Abr",
      "May",
      "Jun",
      "Jul",
      "Ago",
      "Sep",
      "Oct",
      "Nov",
      "Dic",
    ];
    const counts = {};
    filteredData.forEach((item) => {
      if (!item.fechaFinalizacion || item.fechaFinalizacion === "N/A") return;
      const d = new Date(`${item.fechaFinalizacion}T12:00:00`);
      if (isNaN(d)) return;
      const sortKey = `${d.getFullYear()}${(d.getMonth() + 1)
        .toString()
        .padStart(2, "0")}`;
      if (!counts[sortKey])
        counts[sortKey] = {
          label: `${monthNames[d.getMonth()]} ${d
            .getFullYear()
            .toString()
            .slice(-2)}`,
          count: 0,
        };
      counts[sortKey].count++;
    });
    return Object.entries(counts)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, v]) => v)
      .slice(0, 12);
  }, [filteredData]);

  const leaderboard = useMemo(() => {
    const counts = {};
    filteredData.forEach((i) => {
      if (i.profesional !== "N/A")
        counts[i.profesional] = (counts[i.profesional] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [filteredData]);
  const maxLeaderboard = leaderboard[0]?.count || 1;
  const maxChart = Math.max(...chartData.map((d) => d.count), 10);
  const yAxisMax = Math.ceil(maxChart / 10) * 10;

  const handleGenerateRenewal = async (patient) => {
    setRenewalModal({ open: true, patient });
    clearRenewal();
    await generate(
      `Mensaje WhatsApp renovación para "${patient.nombre}". Plan: "${
        patient.plan
      }". Vence: ${formatDateDDMMAAAA(
        patient.fechaFinalizacion
      )}. Profesional: ${
        patient.profesional
      }. Tono entusiasta, emojis, breve, sin links.`
    );
  };
  return (
    <div className="space-y-6">
      <ModalWrapper
        isOpen={renewalModal.open}
        onClose={() => setRenewalModal({ open: false })}
        maxWidth="max-w-lg"
      >
        <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-green-50/50">
          <div>
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Smartphone className="text-green-600" size={20} /> Asistente de
              Renovación
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Para:{" "}
              <span className="font-semibold">
                {renewalModal.patient?.nombre}
              </span>
            </p>
          </div>
          <button
            onClick={() => setRenewalModal({ open: false })}
            className="text-slate-400 hover:text-slate-600"
          >
            <XCircle size={24} />
          </button>
        </div>
        <div className="p-6">
          {isGeneratingRenewal ? (
            <div className="flex flex-col items-center py-12 gap-4">
              <Loader2 className="animate-spin text-green-500" size={40} />
              <p className="text-slate-500 animate-pulse">
                Redactando mensaje...
              </p>
            </div>
          ) : (
            <div className="bg-[#e5ddd5] p-4 rounded-xl">
              <div className="prose prose-sm text-slate-800 whitespace-pre-line bg-white p-3 rounded-lg shadow-sm">
                {renewalMessage}
              </div>
            </div>
          )}
        </div>
        <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
          <button
            onClick={() => setRenewalModal({ open: false })}
            className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-700 hover:bg-slate-50"
          >
            Cerrar
          </button>
          {!isGeneratingRenewal && renewalMessage && (
            <CopyButton
              text={renewalMessage}
              className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 flex items-center gap-2"
            />
          )}
        </div>
      </ModalWrapper>

      <div className="bg-white border-b border-slate-200 px-6 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Módulo: Planes y Vencimientos
          </h2>
          <p className="text-sm text-slate-500">
            Gestión de pacientes y renovaciones
          </p>
        </div>
        <label
          className={`flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-md text-sm font-medium cursor-pointer shadow-sm ${
            isLoading ? "opacity-70 pointer-events-none" : ""
          }`}
        >
          <input
            type="file"
            onChange={(e) => {
              if (e.target.files[0]) loadFile(e.target.files[0]);
              e.target.value = "";
            }}
            accept=".csv,.xlsx,.xls"
            className="hidden"
            disabled={isLoading}
          />
          {isLoading ? (
            <Activity className="animate-spin" size={16} />
          ) : (
            <Upload size={16} />
          )}
          {isLoading ? "Procesando..." : "Cargar Excel de Planes"}
        </label>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center gap-4">
          <div className="p-3 bg-blue-100 text-blue-600 rounded-lg">
            <Users size={24} />
          </div>
          <div>
            <p className="text-sm text-slate-500">Pacientes Activos</p>
            <p className="text-2xl font-bold text-slate-800">
              {kpiData.activos}
            </p>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center gap-4">
          <div className="p-3 bg-amber-100 text-amber-600 rounded-lg">
            <AlertTriangle size={24} />
          </div>
          <div>
            <p className="text-sm text-slate-500">Vencen Este Mes</p>
            <p className="text-2xl font-bold text-slate-800">
              {kpiData.vencenEsteMes}
            </p>
          </div>
        </div>
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <p className="text-sm text-slate-500 font-medium mb-3">
            Vencimientos del Mes por Profesional
          </p>
          {kpiData.desglose.length > 0 ? (
            <div className="grid grid-cols-2 gap-2">
              {kpiData.desglose.map(([prof, count]) => (
                <div
                  key={prof}
                  className="flex justify-between text-sm border-b border-slate-100 pb-1"
                >
                  <span className="text-slate-700 truncate mr-2">{prof}</span>
                  <span className="font-bold text-xs bg-slate-100 px-2 py-0.5 rounded-full">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400 italic">
              Sin vencimientos este mes.
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
            <BarChart3 size={20} className="text-slate-400" /> Tendencia de
            Vencimientos
          </h2>
          {chartData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-slate-400 italic text-sm">
              Sin datos
            </div>
          ) : (
            <div className="flex h-48 w-full relative">
              <div className="flex flex-col justify-between pr-3 text-xs text-slate-400 text-right w-10">
                {[
                  yAxisMax,
                  Math.round(yAxisMax * 0.75),
                  Math.round(yAxisMax * 0.5),
                  Math.round(yAxisMax * 0.25),
                  0,
                ].map((v) => (
                  <span key={v}>{v}</span>
                ))}
              </div>
              <div className="flex-1 flex items-end justify-around pb-6 pl-2 relative">
                <div className="absolute inset-0 pb-6 flex flex-col justify-between pointer-events-none">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="border-b border-dashed border-slate-200 w-full"
                    />
                  ))}
                  <div className="border-b border-slate-300 w-full" />
                </div>
                {chartData.map((d, i) => (
                  <div
                    key={i}
                    className="relative flex flex-col items-center justify-end h-full group z-10 w-full px-1"
                  >
                    <div className="absolute bottom-full mb-2 opacity-0 group-hover:opacity-100 bg-slate-800 text-white text-xs py-1 px-2 rounded whitespace-nowrap z-20 pointer-events-none">
                      {d.count} vencimientos
                    </div>
                    <div
                      className="w-full max-w-[35px] bg-blue-500 rounded-t-sm hover:bg-blue-600 transition-colors"
                      style={{
                        height: `${Math.max((d.count / yAxisMax) * 100, 1)}%`,
                      }}
                    />
                    <span className="absolute top-full mt-2 text-[10px] text-slate-500 whitespace-nowrap">
                      {d.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Trophy size={20} className="text-yellow-500" /> Carga de
            Profesionales
          </h2>
          <div className="space-y-4 max-h-48 overflow-y-auto">
            {leaderboard.length === 0 ? (
              <p className="text-sm text-slate-400 italic text-center mt-8">
                Sin datos
              </p>
            ) : (
              leaderboard.map((prof, idx) => (
                <div key={prof.name}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium text-slate-700 truncate">
                      {idx + 1}. {prof.name}
                    </span>
                    <span className="font-bold">{prof.count}</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full ${
                        idx === 0
                          ? "bg-yellow-400"
                          : idx === 1
                          ? "bg-slate-400"
                          : idx === 2
                          ? "bg-amber-600"
                          : "bg-blue-500"
                      }`}
                      style={{
                        width: `${(prof.count / maxLeaderboard) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 space-y-4">
          <h3 className="font-bold text-slate-800 text-lg">
            Detalle de Pacientes ({filteredData.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-2.5 text-slate-400"
              />
              <input
                type="text"
                placeholder="Buscar paciente..."
                value={searchRaw}
                onChange={(e) => setSearchRaw(e.target.value)}
                className="pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-md text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="relative">
              <Calendar
                size={16}
                className="absolute left-3 top-2.5 text-slate-400"
              />
              <input
                type="date"
                value={dateRange.start}
                onChange={(e) =>
                  setDateRange((p) => ({ ...p, start: e.target.value }))
                }
                className="pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-md text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-600"
              />
            </div>
            <div className="relative">
              <Calendar
                size={16}
                className="absolute left-3 top-2.5 text-slate-400"
              />
              <input
                type="date"
                value={dateRange.end}
                onChange={(e) =>
                  setDateRange((p) => ({ ...p, end: e.target.value }))
                }
                className="pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-md text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-600"
              />
            </div>
            <div className="relative">
              <select
                value={filterProf}
                onChange={(e) => setFilterProf(e.target.value)}
                className="appearance-none w-full bg-white border border-slate-300 text-slate-700 py-2 pl-3 pr-8 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {uniqueProfessionals.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
              <ChevronDown
                size={14}
                className="absolute right-3 top-3 text-slate-400 pointer-events-none"
              />
            </div>
            <div className="relative">
              <select
                value={filterPlan}
                onChange={(e) => setFilterPlan(e.target.value)}
                className="appearance-none w-full bg-white border border-slate-300 text-slate-700 py-2 pl-3 pr-8 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {uniquePlans.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
              <ChevronDown
                size={14}
                className="absolute right-3 top-3 text-slate-400 pointer-events-none"
              />
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white border-b border-slate-200">
                {[
                  ["nombre", "Nombre"],
                  ["fechaFinalizacion", "Vencimiento"],
                  ["profesional", "Profesional"],
                  ["plan", "Plan"],
                ].map(([key, label]) => (
                  <th
                    key={key}
                    className="p-4 text-xs font-semibold text-slate-500 uppercase tracking-wider cursor-pointer hover:bg-slate-50"
                    onClick={() => requestSort(key)}
                  >
                    <div className="flex items-center gap-1">
                      {label} {getSortIcon(key)}
                    </div>
                  </th>
                ))}
                <th className="p-4 text-xs font-semibold text-slate-500 uppercase text-center">
                  Acción
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredData.length > 0 ? (
                filteredData.map((row) => {
                  const now = new Date();
                  now.setHours(0, 0, 0, 0);
                  const expDate =
                    row.fechaFinalizacion !== "N/A"
                      ? new Date(`${row.fechaFinalizacion}T12:00:00`)
                      : null;
                  const isExpired = expDate && expDate < now;
                  const isExpiringSoon =
                    expDate &&
                    !isExpired &&
                    expDate <=
                      new Date(new Date().setDate(new Date().getDate() + 15));
                  return (
                    <tr key={row.id} className="hover:bg-slate-50">
                      <td className="p-4 text-sm font-medium text-slate-900">
                        {row.nombre}
                      </td>
                      <td className="p-4 text-sm">
                        <span
                          className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${
                            isExpired
                              ? "bg-red-100 text-red-700"
                              : isExpiringSoon
                              ? "bg-yellow-100 text-yellow-700"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {formatDateDDMMAAAA(row.fechaFinalizacion)}
                        </span>
                      </td>
                      <td className="p-4 text-sm text-slate-600">
                        {row.profesional}
                      </td>
                      <td className="p-4 text-sm text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              row.plan === "Sin Plan"
                                ? "bg-slate-300"
                                : "bg-blue-500"
                            }`}
                          />
                          {row.plan}
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        <button
                          onClick={() => handleGenerateRenewal(row)}
                          className="text-green-600 hover:text-green-800 hover:bg-green-50 px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 mx-auto border border-transparent hover:border-green-200"
                        >
                          <Sparkles size={12} /> Renovar
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan="5"
                    className="p-8 text-center text-slate-500 italic"
                  >
                    Sin resultados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
