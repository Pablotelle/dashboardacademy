import React, { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Cell,
  Tooltip as RechartsTooltip,
} from "recharts";
import {
  Activity,
  Users,
  UploadCloud,
  FileSpreadsheet,
  AlertCircle,
  BarChart3,
  Zap,
  Loader2,
} from "lucide-react";
import { useVald } from "./ValdContext";
import { useSort, useGemini } from "../../hooks";
import { AIResultCard } from "../../components";
import { getColorByPercent } from "../../utils";

export default function EvaluacionesTab() {
  const { data, fileName, error, loadFile } = useVald();
  const { sortConfig, requestSort, getSortIcon, sortItems } = useSort(
    "percentOk",
    "desc"
  );
  const {
    generate,
    result: valdInsight,
    isLoading,
    error: aiError,
    clear,
  } = useGemini();
  const sortedData = useMemo(() => sortItems(data), [data, sortConfig]);

  const handleGenerateInsight = async () => {
    const top = data
      .slice(0, 3)
      .map((p) => `${p.name} (${p.percentOk}% OK)`)
      .join(", ");
    const bottom = data
      .slice(-3)
      .reverse()
      .map((p) => `${p.name} (${p.percentOk}% OK)`)
      .join(", ");
    const total = data.reduce((a, c) => a + c.total, 0);
    const ok = data.reduce((a, c) => a + c.ok, 0);
    await generate(
      `Eres Director Científico de academia de alto rendimiento. Evaluaciones Vald: Total: ${total}, Tasa Éxito: ${(
        (ok / total) *
        100
      ).toFixed(
        1
      )}%, Top 3: ${top}, Requieren apoyo: ${bottom}. Análisis ejecutivo máx 3 párrafos: conclusión, capacitación interna, retención pacientes.`
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-4">
          <div className="bg-blue-600 p-3 rounded-xl text-white">
            <Activity size={28} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Rendimiento Evaluaciones Kinesiólogos
            </h2>
            <p className="text-slate-500 text-sm">
              Carga tu Excel para analizar las evaluaciones Vald
            </p>
          </div>
        </div>
        {data.length > 0 && (
          <button
            onClick={handleGenerateInsight}
            disabled={isLoading}
            className="px-4 py-2 bg-blue-600 text-white font-medium rounded-lg shadow-md hover:bg-blue-700 flex items-center gap-2 disabled:opacity-70"
          >
            {isLoading ? (
              <Loader2 className="animate-spin" size={18} />
            ) : (
              <Zap size={18} />
            )}
            {isLoading ? "Analizando..." : "✨ Analizar Rendimiento"}
          </button>
        )}
      </div>

      <AIResultCard
        content={valdInsight}
        error={aiError}
        onClose={clear}
        title="Insight Clínico de IA"
      />

      <div
        className="bg-white rounded-2xl border-2 border-dashed border-slate-300 hover:border-blue-400 hover:bg-slate-50 p-10 text-center transition-all"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files[0]) loadFile(e.dataTransfer.files[0]);
        }}
      >
        <div className="flex flex-col items-center gap-4">
          <div className="p-4 rounded-full bg-slate-100 text-slate-500">
            <UploadCloud size={40} />
          </div>
          <div>
            <p className="text-lg font-medium text-slate-700">
              Arrastra y suelta tu archivo Excel aquí
            </p>
            <p className="text-sm text-slate-500 mt-1">
              Soporta .xlsx y .csv (hoja "MST - Vald")
            </p>
          </div>
          <label className="mt-2 px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg cursor-pointer transition-colors shadow-sm">
            Seleccionar Archivo
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => {
                if (e.target.files[0]) loadFile(e.target.files[0]);
              }}
            />
          </label>
          {fileName && !error && (
            <div className="flex items-center gap-2 text-green-600 bg-green-50 px-4 py-2 rounded-lg">
              <FileSpreadsheet size={18} />
              <span className="text-sm font-medium">Cargado: {fileName}</span>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl flex items-start gap-3">
          <AlertCircle className="mt-0.5 flex-shrink-0" size={20} />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      {data.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/50 flex items-center gap-2">
              <Users className="text-slate-500" size={20} />
              <h3 className="text-lg font-semibold text-slate-800">
                Detalle por Kinesiólogo
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 text-sm font-semibold">
                    <th
                      className="px-6 py-4 border-b border-slate-200 cursor-pointer hover:bg-slate-100"
                      onClick={() => requestSort("name")}
                    >
                      <div className="flex items-center gap-1">
                        Kinesiólogo {getSortIcon("name")}
                      </div>
                    </th>
                    <th
                      className="px-6 py-4 border-b text-center cursor-pointer hover:bg-slate-100"
                      onClick={() => requestSort("total")}
                    >
                      <div className="flex items-center justify-center gap-1">
                        Total {getSortIcon("total")}
                      </div>
                    </th>
                    <th
                      className="px-6 py-4 border-b text-center text-green-600 cursor-pointer hover:bg-green-100"
                      onClick={() => requestSort("ok")}
                    >
                      <div className="flex items-center justify-center gap-1">
                        OK {getSortIcon("ok")}
                      </div>
                    </th>
                    <th
                      className="px-6 py-4 border-b text-center text-red-500 cursor-pointer hover:bg-red-100"
                      onClick={() => requestSort("no")}
                    >
                      <div className="flex items-center justify-center gap-1">
                        NO {getSortIcon("no")}
                      </div>
                    </th>
                    <th
                      className="px-6 py-4 border-b text-right cursor-pointer hover:bg-slate-100"
                      onClick={() => requestSort("percentOk")}
                    >
                      <div className="flex items-center justify-end gap-1">
                        Rendimiento {getSortIcon("percentOk")}
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sortedData.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/80">
                      <td className="px-6 py-4 font-medium text-slate-800 whitespace-nowrap">
                        {row.name}
                      </td>
                      <td className="px-6 py-4 text-center text-slate-600">
                        {row.total}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className="text-green-600 bg-green-50 px-2.5 py-1 rounded-md font-medium text-sm">
                          {row.ok}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className="text-red-600 bg-red-50 px-2.5 py-1 rounded-md font-medium text-sm">
                          {row.no}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-3">
                          <span className="font-bold text-slate-800">
                            {row.percentOk}%
                          </span>
                          <div className="w-16 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${row.percentOk}%`,
                                backgroundColor: getColorByPercent(
                                  row.percentOk
                                ),
                              }}
                            />
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center gap-2 mb-6">
              <BarChart3 className="text-slate-500" size={20} />
              <h3 className="text-lg font-semibold text-slate-800">
                % de Éxito (OK)
              </h3>
            </div>
            <div className="h-[400px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={sortedData}
                  layout="vertical"
                  margin={{ top: 0, right: 30, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <YAxis
                    dataKey="name"
                    type="category"
                    width={100}
                    tick={{ fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <RechartsTooltip
                    formatter={(v, n, p) => [`${v}% OK`, p.payload.name]}
                  />
                  <Bar dataKey="percentOk" radius={[0, 4, 4, 0]} barSize={24}>
                    {sortedData.map((e, i) => (
                      <Cell key={i} fill={getColorByPercent(e.percentOk)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
