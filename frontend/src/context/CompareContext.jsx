import { createContext, useContext, useEffect, useState } from "react";

const CompareContext = createContext(null);
const KEY = "standauto.compare";
const MAX = 3;

export function CompareProvider({ children }) {
  const [compare, setCompare] = useState(() => {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  });
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(compare)); }, [compare]);

  const toggle = (id) => {
    setCompare((prev) => {
      if (prev.includes(id)) return prev.filter(x => x !== id);
      if (prev.length >= MAX) return prev;
      return [...prev, id];
    });
  };
  const inCompare = (id) => compare.includes(id);
  const clear = () => setCompare([]);

  return (
    <CompareContext.Provider value={{ compare, toggle, inCompare, clear, max: MAX }}>
      {children}
    </CompareContext.Provider>
  );
}
export function useCompare() { return useContext(CompareContext); }
