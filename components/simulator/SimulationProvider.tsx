"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { DEFAULT_SIMULATION_INPUTS, type SimulationField, type SimulationInputs } from "@/lib/simulator";

interface SimulationContextValue {
  inputs: SimulationInputs;
  updateField: (field: SimulationField, value: number) => void;
  resetInputs: () => void;
}

const SimulationContext = createContext<SimulationContextValue | null>(null);

export function SimulationProvider({ children }: { children: ReactNode }) {
  const [inputs, setInputs] = useState<SimulationInputs>({ ...DEFAULT_SIMULATION_INPUTS });

  const updateField = useCallback((field: SimulationField, value: number) => {
    setInputs((current) => ({ ...current, [field]: value }));
  }, []);

  const resetInputs = useCallback(() => {
    setInputs({ ...DEFAULT_SIMULATION_INPUTS });
  }, []);

  return (
    <SimulationContext.Provider value={{ inputs, updateField, resetInputs }}>
      {children}
    </SimulationContext.Provider>
  );
}

export function useSimulation() {
  const context = useContext(SimulationContext);
  if (!context) {
    throw new Error("useSimulation deve ser usado dentro de SimulationProvider.");
  }
  return context;
}
