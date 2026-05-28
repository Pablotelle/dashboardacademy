import {
  parseDate,
  parseEuropeanNumber,
  normalizeProfessionalName,
} from "../utils";

const GEMINI_API_KEY = "";
const GEMINI_MODEL = "gemini-2.5-flash-preview-09-2025";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

export class GeminiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "GeminiError";
    this.status = status;
  }
}

export const callGeminiAPI = async (prompt) => {
  if (!GEMINI_API_KEY) {
    throw new GeminiError("API key no configurada.", 401);
  }
  const response = await fetch(GEMINI_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
  });
  if (!response.ok) {
    const status = response.status;
    const msg =
      status === 429
        ? "Límite de solicitudes alcanzado."
        : status === 401
        ? "API key inválida."
        : `Error de servidor (${status}).`;
    throw new GeminiError(msg, status);
  }
  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? "Sin respuesta.";
};

export const parseCSV = (csvText) => {
  const lines = csvText.split("\n").filter((line) => line.trim() !== "");
  const headers = lines[0].split(";").map((h) => h.trim());
  return lines
    .slice(1)
    .map((line, idx) => {
      const values = line.split(";");
      const row = {};
      headers.forEach((header, index) => {
        row[header] = values[index]?.trim();
      });
      return {
        ...row,
        id: idx,
        fechaObj: parseDate(row["Fecha"]),
        asistencia: parseEuropeanNumber(row["Suma de Asistencia"]),
        target: parseEuropeanNumber(row["Suma de Target"]),
        empleado: row["Empleado"] || "Desconocido",
        actividad: row["Actividad"] || "Sin Actividad",
        hora: row["Hora"],
      };
    })
    .filter((item) => item.fechaObj);
};

export const parsePlanesExcel = (rawData) => {
  return rawData
    .map((row, index) => {
      const getVal = (possibleNames) => {
        const key = Object.keys(row).find((k) =>
          possibleNames.some((pn) => k.toLowerCase().includes(pn.toLowerCase()))
        );
        const val = key ? row[key] : "";
        return val !== "" ? val : "N/A";
      };
      let fecha = getVal(["fecha finalizacion", "fecha", "vencimiento"]);
      if (fecha instanceof Date) {
        fecha = fecha.toISOString().split("T")[0];
      } else if (
        typeof fecha === "string" &&
        fecha !== "N/A" &&
        fecha.includes("/")
      ) {
        const parts = fecha.split("/");
        if (parts.length === 3)
          fecha = `${parts[2]}-${parts[1].padStart(2, "0")}-${parts[0].padStart(
            2,
            "0"
          )}`;
      }
      let plan = getVal(["tipo de plan", "plan"]);
      if (plan === "N/A" || !plan) plan = "Sin Plan";
      const profRaw = getVal([
        "profesional responsible",
        "profesional responsable",
        "profesional",
      ]);
      return {
        id: index + 1,
        nombre: getVal(["nombre completo", "nombre", "cliente"]),
        fechaFinalizacion: fecha,
        profesional: normalizeProfessionalName(profRaw),
        plan,
      };
    })
    .filter((item) => item.nombre !== "N/A");
};

export const parseValdExcel = (dataArray) => {
  let headerRowIndex = -1,
    profColIdx = -1,
    estadoColIdx = -1,
    pacienteColIdx = -1;
  for (let i = 0; i < Math.min(20, dataArray.length); i++) {
    const row = dataArray[i];
    if (!row) continue;
    const rowString = row.map((cell) => String(cell).toLowerCase()).join(" ");
    if (rowString.includes("profesional") && rowString.includes("estado")) {
      headerRowIndex = i;
      profColIdx = row.findIndex(
        (c) => typeof c === "string" && c.toLowerCase().includes("profesional")
      );
      estadoColIdx = row.findIndex(
        (c) => typeof c === "string" && c.toLowerCase().includes("estado")
      );
      pacienteColIdx = row.findIndex(
        (c) =>
          typeof c === "string" &&
          (c.toLowerCase().includes("paciente") ||
            c.toLowerCase().includes("nombre") ||
            c.toLowerCase().includes("atleta") ||
            c.toLowerCase().includes("name"))
      );
      break;
    }
  }
  if (headerRowIndex === -1 || profColIdx === -1 || estadoColIdx === -1) {
    throw new Error("No se encontraron las columnas 'Profesional' y 'Estado'.");
  }
  const stats = {};
  for (let i = headerRowIndex + 1; i < dataArray.length; i++) {
    const row = dataArray[i];
    if (!row || row.length === 0) continue;
    const profesional = row[profColIdx]?.toString().trim();
    let estado = row[estadoColIdx]?.toString().trim().toUpperCase();
    const paciente =
      pacienteColIdx !== -1 ? row[pacienteColIdx]?.toString().trim() : null;
    if (!profesional) continue;
    if (estado === "O.K." || estado === "O.K") estado = "OK";
    if (estado !== "OK" && estado !== "NO") continue;
    if (!stats[profesional])
      stats[profesional] = {
        name: profesional,
        ok: 0,
        no: 0,
        total: 0,
        pacientes: [],
      };
    stats[profesional].total += 1;
    if (estado === "OK") {
      stats[profesional].ok += 1;
      if (paciente)
        stats[profesional].pacientes.push({ nombre: paciente, estado: "OK" });
    } else {
      stats[profesional].no += 1;
      if (paciente)
        stats[profesional].pacientes.push({ nombre: paciente, estado: "NO" });
    }
  }
  return Object.values(stats)
    .map((s) => ({
      ...s,
      percentOk:
        s.total > 0 ? parseFloat(((s.ok / s.total) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.percentOk - a.percentOk);
};
