"use client";

// Caixa de selecao com busca usada na janela de novo agendamento.
// Antes ficava em NovoAgendamentoModal.tsx; o corpo e o mesmo.


import { useEffect, useRef, useState } from "react";
import { Search, ChevronDown, Check } from "lucide-react";

import type { SearchableSelectProps } from "./tipos";
import { matchesSearch } from "./utilitarios";

export default function SearchableSelect({
  value,
  onChange,
  options,
  placeholder,
  searchPlaceholder,
  emptyText,
  selectionHint,
  clearLabel = "Selecione...",
  disabled = false,
  showSelectedDescription = false,
  onSearchChange,
  isSearching = false,
  searchingText = "Buscando...",
  searchError,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const selectedOption = options.find((option) => option.value === value) || null;
  const filteredOptions = options.filter((option) =>
    matchesSearch(
      [option.label, option.description || "", option.searchText || ""].filter(Boolean).join(" "),
      search
    )
  );

  useEffect(() => {
    if (!open) {
      setSearch("");
      onSearchChange?.("");
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (wrapperRef.current?.contains(target)) return;
      setOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [open, onSearchChange]);

  useEffect(() => {
    if (!open) return;

    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [open]);

  const selecionar = (nextValue: string) => {
    onChange(nextValue);
    setOpen(false);
    setSearch("");
  };

  return (
    <div ref={wrapperRef} className="fc-appointment-select relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className={`fc-appointment-select-trigger flex w-full items-center justify-between gap-3 rounded-lg border border-gray-300 bg-white px-3 py-2 text-left transition focus:outline-none ${
          disabled ? "cursor-not-allowed bg-gray-100 text-gray-400" : "hover:border-gray-400"
        }`}
        aria-expanded={open}
      >
        <span className="min-w-0 flex-1">
          <span className={`block truncate ${selectedOption ? "text-gray-900" : "text-gray-500"}`}>
            {selectedOption?.label || placeholder}
          </span>
          {showSelectedDescription && selectedOption?.description ? (
            <span className="mt-0.5 block truncate text-xs text-gray-500">
              {selectedOption.description}
            </span>
          ) : null}
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-gray-500 transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="fc-appointment-select-menu absolute left-0 right-0 z-30 mt-1 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-xl">
          <div className="border-b border-gray-100 p-2">
            <div className="fc-appointment-select-search flex items-center gap-2 rounded-md border border-gray-200 bg-gray-50 px-3 py-2">
              <Search className="h-4 w-4 shrink-0 text-gray-400" />
              <input
                ref={inputRef}
                type="text"
                value={search}
                autoComplete="off"
                onChange={(event) => {
                  const nextSearch = event.target.value;
                  setSearch(nextSearch);
                  onSearchChange?.(nextSearch);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    event.preventDefault();
                    setOpen(false);
                    return;
                  }

                  if (event.key === "Enter") {
                    event.preventDefault();
                    if (filteredOptions.length === 1) {
                      selecionar(filteredOptions[0].value);
                    }
                  }
                }}
                placeholder={searchPlaceholder}
                className="w-full bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400"
              />
            </div>
            {selectionHint ? (
              <p className="mt-1.5 px-1 text-xs text-amber-800">
                {selectionHint}
              </p>
            ) : null}
            {searchError ? (
              <p className="mt-1.5 px-1 text-xs text-red-700" role="alert">
                {searchError}
              </p>
            ) : null}
          </div>

          <div className="max-h-72 overflow-y-auto py-1">
            {isSearching && filteredOptions.length > 0 ? (
              <div className="px-3 py-2 text-xs text-gray-500" role="status">{searchingText}</div>
            ) : null}
            <button
              type="button"
              onClick={() => selecionar("")}
              className={`fc-appointment-select-option flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm transition ${
                !value ? "bg-blue-50 text-blue-700" : "text-gray-700"
              }`}
            >
              <span className="truncate">{clearLabel}</span>
              {!value ? <Check className="h-4 w-4 shrink-0" /> : null}
            </button>

            {filteredOptions.length === 0 ? (
              <div className="px-3 py-4 text-sm text-gray-500">
                {isSearching ? searchingText : emptyText}
              </div>
            ) : (
              filteredOptions.map((option) => {
                const isSelected = option.value === value;

                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => selecionar(option.value)}
                    className={`fc-appointment-select-option flex w-full items-start justify-between gap-3 px-3 py-2 text-left transition ${
                      isSelected ? "bg-blue-50 text-blue-700" : "text-gray-900"
                    }`}
                    title={option.description || option.label}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{option.label}</span>
                      {option.description ? (
                        <span className={`mt-0.5 block text-xs leading-4 ${isSelected ? "text-blue-600" : "text-gray-500"}`}>
                          {option.description}
                        </span>
                      ) : null}
                    </span>
                    {isSelected ? <Check className="mt-0.5 h-4 w-4 shrink-0" /> : null}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
