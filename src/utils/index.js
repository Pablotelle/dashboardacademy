export const parseDate = (dateStr) => {
  if (!dateStr) return null;
  const parts = dateStr.split("-");
  if (parts.length !== 3) return null;
  return new Date(`20${parts[2]}`, parts[1] - 1, parts[0]);
};

export const parseEuropeanNumber = (str) => {
  if (!str) return 0;
  if (typeof str === "string" && str.includes("%"))
    str = str.replace("%", "").trim();
  const normalized = str.toString().replace(",", ".");
  const val = parseFloat(normalized);
  return isNaN(val) ? 0 : val;
};

export const normalizeProfessionalName = (name) => {
  if (!name || typeof name !== "string" || name.trim() === "" || name === "N/A")
    return "N/A";
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

export const formatNumber = (num) => new Intl.NumberFormat("es-CL").format(num);

export const formatCurrency = (val) =>
  new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" }).format(
    val
  );

export const formatDateDDMMAAAA = (dateString) => {
  if (!dateString || dateString === "N/A") return "Sin Fecha";
  const parts = dateString.split("-");
  if (parts.length === 3) return `${parts[2]}-${parts[1]}-${parts[0]}`;
  return dateString;
};

export const getCellColor = (value) => {
  if (value === null) return "bg-gray-50 text-gray-300";
  if (value > 75) return "bg-green-100 text-green-800 font-bold";
  if (value >= 60) return "bg-yellow-100 text-yellow-800 font-medium";
  return "bg-red-100 text-red-800 font-medium";
};

export const getHeatmapColor = (data) => {
  if (!data.hasData) return "bg-gray-100 border-gray-200 text-gray-300";
  if (data.occupancy > 75)
    return "bg-green-500 hover:bg-green-600 text-white border-green-600";
  if (data.occupancy >= 60)
    return "bg-yellow-400 hover:bg-yellow-500 text-yellow-900 border-yellow-500";
  return "bg-red-400 hover:bg-red-500 text-white border-red-500";
};

export const getStatusColor = (tasa) => {
  if (tasa > 75) return "green";
  if (tasa >= 60) return "yellow";
  return "red";
};

export const getColorByPercent = (percent) => {
  if (percent > 70) return "#22c55e";
  if (percent >= 55) return "#eab308";
  return "#ef4444";
};

export const DAYS_OF_WEEK = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
];

export const DAY_MAP = {
  0: "Domingo",
  1: "Lunes",
  2: "Martes",
  3: "Miércoles",
  4: "Jueves",
  5: "Viernes",
  6: "Sábado",
};

export const MONTH_NAMES = [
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
