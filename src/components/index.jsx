import React, { useState, useEffect, useRef, useMemo } from "react";
import { Check, ChevronDown, Copy, X } from "lucide-react";
import { formatNumber } from "../utils";

export const CopyButton = ({ text, className }) => {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button onClick={handleCopy} className={className}>
      {copied ? <Check size={16} /> : <Copy size={16} />}
      {copied ? "¡Copiado!" : "Copiar Texto"}
    </button>
  );
};

export const MultiSelect = ({
  options,
  selected,
  onChange,
  label,
  icon: Icon,
  className = "",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target))
        setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
  const isAllSelected =
    options.length > 0 && selected.length === options.length;
  const toggleAll = () => onChange(isAllSelected ? [] : [...options]);
  const toggleOption = (option) => {
    onChange(
      selected.includes(option)
        ? selected.filter((s) => s !== option)
        : [...selected, option]
    );
  };
  const displayText = useMemo(() => {
    if (selected.length === 0) return "Ninguno";
    if (selected.length === options.length) return "Todos";
    if (selected.length === 1) return selected[0];
    return `${selected.length} selec.`;
  }, [selected, options]);
  return (
    <div className={`relative ${className}`} ref={containerRef}>
      {label && (
        <label className="text-sm font-semibold text-slate-600 flex items-center gap-2 mb-2">
          {Icon && <Icon size={16} />} {label}
        </label>
      )}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex justify-between items-center px-3 py-2 border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 text-left text-sm hover:border-blue-400 transition-colors shadow-sm"
      >
        <span className="truncate text-slate-700 font-medium">
          {displayText}
        </span>
        <ChevronDown
          size={16}
          className={`text-slate-400 transition-transform ${
            isOpen ? "rotate-180" : ""
          } ml-2`}
        />
      </button>
      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-xl max-h-80 overflow-y-auto flex flex-col min-w-[200px] right-0">
          <div
            className="px-3 py-3 hover:bg-blue-50 cursor-pointer flex items-center gap-3 text-sm border-b border-slate-100 sticky top-0 bg-white z-10 font-semibold text-blue-800"
            onClick={toggleAll}
          >
            <div
              className={`w-5 h-5 border rounded flex items-center justify-center transition-colors ${
                isAllSelected
                  ? "bg-blue-600 border-blue-600"
                  : "border-slate-300 bg-white"
              }`}
            >
              {isAllSelected && (
                <Check size={14} className="text-white" strokeWidth={3} />
              )}
            </div>
            <span>
              {isAllSelected ? "Deseleccionar Todos" : "Seleccionar Todos"}
            </span>
          </div>
          <div className="py-1">
            {options.map((option) => {
              const isSelected = selected.includes(option);
              return (
                <div
                  key={option}
                  className={`px-3 py-2 cursor-pointer flex items-center gap-3 text-sm transition-colors ${
                    isSelected
                      ? "bg-blue-50/50 hover:bg-blue-100/50"
                      : "hover:bg-slate-50"
                  }`}
                  onClick={() => toggleOption(option)}
                >
                  <div
                    className={`w-5 h-5 border rounded flex items-center justify-center transition-colors ${
                      isSelected
                        ? "bg-blue-500 border-blue-500"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {isSelected && (
                      <Check size={14} className="text-white" strokeWidth={3} />
                    )}
                  </div>
                  <span
                    className={`truncate ${
                      isSelected
                        ? "text-slate-900 font-medium"
                        : "text-slate-600"
                    }`}
                  >
                    {option}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export const AIResultCard = ({
  content,
  error,
  onClose,
  title = "Resultado de IA",
  className = "",
}) => {
  if (!content && !error) return null;
  return (
    <div
      className={`relative p-6 rounded-xl border animate-in fade-in duration-300 ${
        error
          ? "bg-red-50 border-red-100"
          : "bg-gradient-to-r from-indigo-50 to-purple-50 border-indigo-100"
      } ${className}`}
    >
      <button
        onClick={onClose}
        className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
      >
        <X size={20} />
      </button>
      <h4 className="font-bold text-slate-800 mb-3 text-sm border-b border-indigo-100 pb-2">
        {title}
      </h4>
      {error ? (
        <p className="text-sm text-red-700">{error}</p>
      ) : (
        <>
          <div className="prose prose-sm text-slate-700 max-w-none whitespace-pre-line leading-relaxed">
            {content}
          </div>
          <div className="mt-4 pt-4 border-t border-indigo-100 flex justify-end">
            <CopyButton
              text={content}
              className="px-4 py-2 bg-white text-indigo-600 border border-indigo-200 rounded-lg text-sm font-medium hover:bg-indigo-50 transition-colors flex items-center gap-2"
            />
          </div>
        </>
      )}
    </div>
  );
};

export const ModalWrapper = ({
  isOpen,
  onClose,
  children,
  maxWidth = "max-w-2xl",
}) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div
        className={`bg-white rounded-xl shadow-2xl ${maxWidth} w-full max-h-[90vh] overflow-y-auto`}
      >
        {children}
      </div>
    </div>
  );
};

export const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white p-3 border border-slate-200 shadow-lg rounded-lg z-50">
      <p className="font-bold text-slate-800 mb-2 border-b pb-1">{label}</p>
      {payload.map((entry, index) => {
        const isPercentage =
          entry.name?.toLowerCase().includes("%") ||
          entry.name?.toLowerCase().includes("ocupación") ||
          entry.unit === "%";
        const valueDisplay = isPercentage
          ? `${Number(entry.value).toFixed(1)}%`
          : formatNumber(entry.value);
        return (
          <p
            key={index}
            style={{ color: entry.color }}
            className="text-sm flex justify-between gap-4"
          >
            <span>{entry.name}:</span>
            <span className="font-mono font-bold">{valueDisplay}</span>
          </p>
        );
      })}
    </div>
  );
};

export const CustomScatterTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const data = payload[0].payload;
  return (
    <div className="bg-white p-3 border border-slate-200 shadow-lg rounded-lg z-50">
      <p className="font-bold text-slate-800">{data.name}</p>
      <p className="text-sm text-slate-600">
        Asistencia: <span className="font-bold">{formatNumber(data.x)}</span>
      </p>
      <p className="text-sm text-slate-600">
        Ocupación: <span className="font-bold">{data.y}%</span>
      </p>
      <p className="text-xs text-slate-400 mt-1">
        Target Total: {formatNumber(data.z)}
      </p>
    </div>
  );
};
