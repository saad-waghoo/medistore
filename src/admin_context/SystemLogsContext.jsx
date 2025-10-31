import * as XLSX from "xlsx";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

const SystemLogsContext = createContext(undefined);

const LS_KEY = "systemLogs";

const seedLogs = [
  {
    id: 1,
    action: "Record Updated",
    user: "Admin Sharma",
    role: "Admin",
    timestamp: "Oct 1, 2025, 10:15 AM",
    details: "Updated patient medical records for Rahul Khanna",
    actionColor: "blue",
  },
  {
    id: 2,
    action: "Prescription Added",
    user: "Dr. Arvind Rao",
    role: "Doctor",
    timestamp: "Oct 1, 2025, 09:30 AM",
    details: "Added prescription for patient Aisha Singh",
    actionColor: "green",
  },
  {
    id: 3,
    action: "User Created",
    user: "Admin Sharma",
    role: "Admin",
    timestamp: "Sep 30, 2025, 04:45 PM",
    details: "Created new doctor account for Dr. Vivek Kulkarni",
    actionColor: "green",
  },
];

export const SystemLogsProvider = ({ children }) => {
  const [logs, setLogs] = useState([]);

  // load from localStorage on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setLogs(parsed);
      } else {
        setLogs(seedLogs);
      }
    } catch {
      setLogs(seedLogs);
    }
  }, []);

  // persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(logs));
    } catch {}
  }, [logs]);

  const addLog = (entry) => {
    setLogs((prev) => {
      const next = {
        id: prev.length ? Math.max(...prev.map((l) => l.id)) + 1 : 1,
        timestamp: entry.timestamp ?? new Date().toLocaleString(),
        action: entry.action,
        user: entry.user,
        role: entry.role,
        details: entry.details,
        actionColor: entry.actionColor,
      };
      return [next, ...prev]; // newest first
    });
  };

  const clearLogs = () => setLogs([]);

  const value = useMemo(() => ({ logs, addLog, clearLogs }), [logs]);

  return (
    <SystemLogsContext.Provider value={value}>
      {children}
    </SystemLogsContext.Provider>
  );
};

export const useSystemLogs = () => {
  const ctx = useContext(SystemLogsContext);
  if (!ctx) throw new Error("useSystemLogs must be used within SystemLogsProvider");
  return ctx;
};
