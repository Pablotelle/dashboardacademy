import React, { useState, lazy, Suspense } from "react";
import {
  Activity,
  Upload,
  FileText,
  User,
  BarChart2,
  Loader2,
} from "lucide-react";
import {
  GeneralDataProvider,
  useGeneralData,
} from "./features/general/GeneralDataContext";
import { ValdProvider } from "./features/evaluaciones/ValdContext";
import { PlanesProvider } from "./features/planes/PlanesContext";

const GeneralTab = lazy(() => import("./features/general/GeneralTab"));
const EvaluacionesTab = lazy(() =>
  import("./features/evaluaciones/EvaluacionesTab")
);
const PlanesTab = lazy(() => import("./features/planes/PlanesTab"));
const PerfilTab = lazy(() => import("./features/perfil/PerfilTab"));

const TABS = [
  { id: "general", label: "Análisis General", icon: BarChart2 },
  { id: "evaluaciones", label: "Evaluaciones Fuerza (Vald)", icon: Activity },
  { id: "planes", label: "Planes y Vencimientos", icon: FileText },
  { id: "perfil", label: "Perfil Profesional", icon: User },
];

const TabFallback = () => (
  <div className="flex items-center justify-center py-20 text-slate-400">
    <Loader2 className="animate-spin mr-2" size={20} />
    <span>Cargando módulo...</span>
  </div>
);

const AppInner = () => {
  const [activeTab, setActiveTab] = useState("general");
  const { loadCSV } = useGeneralData();

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => loadCSV(ev.target.result);
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans p-6 pb-20">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Activity className="w-8 h-8 text-blue-600" /> Dashboard Data
              Academy
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              Análisis de rendimiento y ocupación
            </p>
          </div>
          <label className="mt-4 md:mt-0 flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg cursor-pointer hover:bg-blue-700 transition-colors shadow-sm text-sm font-medium">
            <Upload size={18} />
            <span>Cargar CSV General</span>
            <input
              type="file"
              accept=".csv"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </header>

        <div className="flex space-x-4 border-b border-slate-200 overflow-x-auto">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`pb-3 font-medium text-sm border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === id
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
              }`}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>

        <Suspense fallback={<TabFallback />}>
          {activeTab === "general" && <GeneralTab />}
          {activeTab === "evaluaciones" && <EvaluacionesTab />}
          {activeTab === "planes" && <PlanesTab />}
          {activeTab === "perfil" && <PerfilTab />}
        </Suspense>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <GeneralDataProvider>
      <ValdProvider>
        <PlanesProvider>
          <AppInner />
        </PlanesProvider>
      </ValdProvider>
    </GeneralDataProvider>
  );
}
