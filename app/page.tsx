"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabaseClient";

// 1. Types
type TaskTimeMaster = {
  pre_assembly_notes: string | null;
  id: string;
  family: string;
  model: string;
  customer_name: string;
  assembly_time: number;
  testing_time: number;
  closing_time: number;
  bios_version: string;
  notes: string | null;
  manual_url?: string | null;
};

type RowFormState = {
  assembly: string;
  testing: string;
  closing: string;
  bios: string;
  notes: string;
  preAssembly: string;
};

const TASK_CATEGORIES = ["ACUPANEL", "ROUGHNECK", "POWERBRICK"] as const;

const FIXED_SYSTEM_MODELS: Record<string, string[]> = {
  ACUPANEL: ["AP10", "AP12", "AP13.3", "AP15", "AP17", "AP19", "AP22"],
  ROUGHNECK: ["RN 15 WIDE", "RN 15.6", "RN 22"],
  POWERBRICK: ["PBDV", "PB SLIM"],
};

export default function TaskTimeMasterPage() {
  const [session, setSession] = useState<any>(null);
  const [tasks, setTasks] = useState<TaskTimeMaster[]>([]);
  const [msg, setMsg] = useState("");
  const [rowValues, setRowValues] = useState<Record<string, RowFormState>>({});

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setSession(session));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => { if (session) fetchTasks(); }, [session]);

  const fetchTasks = async () => {
    const { data } = await supabase.from("task_time_master").select("*");
    setTasks(data || []);
  };

  useEffect(() => {
    const next: Record<string, RowFormState> = {};
    tasks.forEach((t) => {
      const key = `${t.family}__${t.model}__${t.customer_name}`;
      next[key] = {
        assembly: String(t.assembly_time || ""),
        testing: String(t.testing_time || ""),
        closing: String(t.closing_time || ""),
        bios: t.bios_version || "",
        notes: t.notes || "",
        preAssembly: t.pre_assembly_notes || "",
      };
    });
    setRowValues(next);
  }, [tasks]);

  const setRowValue = (f: string, m: string, c: string, field: keyof RowFormState, val: string) => {
    const key = `${f}__${m}__${c}`;
    setRowValues(prev => ({
      ...prev,
      [key]: { ...(prev[key] || { assembly: "", testing: "", closing: "", bios: "", notes: "", preAssembly: "" }), [field]: val }
    }));
  };

  const upsertTask = async (family: string, model: string, customer: string, form: RowFormState) => {
    if (!form) return setMsg("Error: Row data missing.");
    setMsg("Saving...");
    
    const { error } = await supabase.from("task_time_master").upsert({
      family,
      model,
      customer_name: customer,
      assembly_time: parseFloat(form.assembly) || 0,
      testing_time: parseFloat(form.testing) || 0,
      closing_time: parseFloat(form.closing) || 0,
      bios_version: form.bios,
      pre_assembly_notes: form.preAssembly,
      notes: form.notes,
    }, { onConflict: 'family,model,customer_name' });

    if (error) setMsg(error.message);
    else {
      setMsg(`Success: ${model} for ${customer} updated.`);
      await fetchTasks(); 
    }
  };

  const deleteTask = async (family: string, model: string, customer: string) => {
    if (customer === "Default") return alert("Cannot delete the Default row.");
    if (!confirm(`Are you sure you want to delete the entry for ${model} - ${customer}?`)) return;

    setMsg("Deleting...");
    const { error } = await supabase
      .from("task_time_master")
      .delete()
      .match({ family, model, customer_name: customer });

    if (error) {
      setMsg("Error: " + error.message);
    } else {
      setMsg(`Success: Entry for ${customer} removed.`);
      const key = `${family}__${model}__${customer}`;
      setRowValues(prev => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      await fetchTasks();
    }
  };

  const addCustomerRow = (family: string, model: string) => {
    const cust = window.prompt(`Enter Customer Name for ${model}:`);
    if (!cust) return;
    const key = `${family}__${model}__${cust.trim()}`;
    setRowValues(prev => ({
      ...prev,
      [key]: { assembly: "", testing: "", closing: "", bios: "", notes: "", preAssembly: "" }
    }));
  };

  const groupedData = useMemo(() => {
    return TASK_CATEGORIES.map(family => ({
      family,
      models: FIXED_SYSTEM_MODELS[family].map(model => {
        const dbCustomers = tasks.filter(t => t.family === family && t.model === model).map(t => t.customer_name);
        const localCustomers = Object.keys(rowValues).filter(k => k.startsWith(`${family}__${model}__`)).map(k => k.split("__")[2]);
        return { model, entries: Array.from(new Set(["Default", ...dbCustomers, ...localCustomers])) };
      })
    }));
  }, [tasks, rowValues]);

  if (!session) return <div style={{ padding: 50, textAlign: "center" }}>Please Login via Supabase</div>;

  return (
    <main style={{ padding: 20, maxWidth: 1400, margin: "0 auto", fontFamily: "sans-serif" }}>
      {/* 🧩 PHYSICAL BUTTON STYLES */}
      <style jsx global>{`
        .pushable {
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-weight: bold;
          transition: all 0.1s ease;
          box-shadow: 0 3px rgba(0,0,0,0.2);
          position: relative;
          outline: none;
        }
        .pushable:active {
          transform: translateY(2px);
          box-shadow: 0 1px rgba(0,0,0,0.2) !important;
        }
        input, textarea {
          border: 1px solid #cbd5e1;
          border-radius: 4px;
          padding: 4px;
        }
      `}</style>

      <h1 style={{ color: "#1e293b", marginBottom: "20px" }}>Task Time Master</h1>
      {msg && <div style={{ background: "#e0f2fe", color: "#0369a1", padding: 12, borderRadius: 8, marginBottom: 20, fontWeight: "bold" }}>{msg}</div>}

      <table style={{ width: "100%", borderCollapse: "collapse", background: "white", boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)" }}>
        <thead style={{ background: "#f8fafc", textAlign: "left" }}>
          <tr>
            <th style={{ padding: 12, borderBottom: "2px solid #e2e8f0" }}>Family</th>
            <th style={{ padding: 12, borderBottom: "2px solid #e2e8f0" }}>Model</th>
            <th style={{ padding: 12, borderBottom: "2px solid #e2e8f0" }}>Customer</th>
            <th style={{ padding: 12, borderBottom: "2px solid #e2e8f0" }}>Manual</th>
            <th style={{ padding: 12, borderBottom: "2px solid #e2e8f0" }}>Asm / Test / Close (Mins)</th>
            <th style={{ padding: 12, borderBottom: "2px solid #e2e8f0" }}>BIOS / Prep</th>
            <th style={{ padding: 12, borderBottom: "2px solid #e2e8f0" }}>Action</th>
          </tr>
        </thead>
        <tbody>
          {TASK_CATEGORIES.map((familyName) => {
            const fGroup = groupedData.find((g) => g.family === familyName);
            if (!fGroup) return null;
            const totalRowsInFamily = fGroup.models.reduce((acc, m) => acc + m.entries.length, 0);

            return fGroup.models.map((mGroup, mIdx) =>
              mGroup.entries.map((cust, cIdx) => {
                const isFirstOfFamily = mIdx === 0 && cIdx === 0;
                const isFirstOfModel = cIdx === 0;
                const key = `${familyName}__${mGroup.model}__${cust}`;
                const form = rowValues[key] || { assembly: "", testing: "", closing: "", bios: "", notes: "", preAssembly: "" };

                return (
                  <tr key={key} style={{ borderTop: "1px solid #f1f5f9" }}>
                    {isFirstOfFamily && (
                      <td rowSpan={totalRowsInFamily} style={{ backgroundColor: familyName === "ACUPANEL" ? "#1e40af" : familyName === "ROUGHNECK" ? "#991b1b" : "#166534", color: "white", width: "60px", textAlign: "center", fontWeight: "900", verticalAlign: "middle" }}>
                        <div style={{ writingMode: "vertical-rl", transform: "rotate(180deg)", fontSize: "28px", letterSpacing: "2px" }}>{familyName}</div>
                      </td>
                    )}

                    {isFirstOfModel && (
                      <td rowSpan={mGroup.entries.length} style={{ padding: 12, fontWeight: "bold", borderRight: "1px solid #f1f5f9", verticalAlign: "top" }}>
                        <div style={{ marginBottom: 8 }}>{mGroup.model}</div>
                        <button className="pushable" onClick={() => addCustomerRow(familyName, mGroup.model)} style={{ fontSize: 10, background: "#f1f5f9", padding: "4px 8px", border: "1px solid #cbd5e1", color: "#475569" }}>+ Customer</button>
                      </td>
                    )}

                    <td style={{ padding: 12, borderRight: "1px solid #f1f5f9", color: cust === "Default" ? "#94a3b8" : "#1e293b", fontWeight: cust === "Default" ? "normal" : "bold" }}>{cust}</td>

                    {isFirstOfModel && (
                      <td rowSpan={mGroup.entries.length} style={{ padding: 12, borderRight: "1px solid #f1f5f9" }}>
                        <input type="file" accept=".pdf" style={{ fontSize: "10px", width: "120px" }} />
                      </td>
                    )}

                    <td style={{ padding: 12, borderRight: "1px solid #f1f5f9" }}>
                      <div style={{ display: "flex", gap: 5 }}>
                        <input value={form.assembly} onChange={e => setRowValue(familyName, mGroup.model, cust, "assembly", e.target.value)} placeholder="Asm" style={{ width: 45, textAlign: 'center' }} />
                        <input value={form.testing} onChange={e => setRowValue(familyName, mGroup.model, cust, "testing", e.target.value)} placeholder="Test" style={{ width: 45, textAlign: 'center' }} />
                        <input value={form.closing} onChange={e => setRowValue(familyName, mGroup.model, cust, "closing", e.target.value)} placeholder="Close" style={{ width: 45, textAlign: 'center' }} />
                      </div>
                    </td>

                    <td style={{ padding: 12, borderRight: "1px solid #f1f5f9" }}>
                      <input value={form.bios} onChange={e => setRowValue(familyName, mGroup.model, cust, "bios", e.target.value)} placeholder="BIOS" style={{ width: 90, display: "block", marginBottom: 4, fontSize: "11px" }} />
                      <textarea value={form.preAssembly} onChange={e => setRowValue(familyName, mGroup.model, cust, "preAssembly", e.target.value)} placeholder="Prep Notes..." style={{ width: 120, height: 40, fontSize: "10px" }} />
                    </td>

                    <td style={{ padding: 12 }}>
                      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <button className="pushable" onClick={() => upsertTask(familyName, mGroup.model, cust, form)} style={{ background: "#0f172a", color: "white", padding: "6px 12px", fontSize: "12px" }}>Save</button>
                        {cust !== "Default" && (
                          <button className="pushable" onClick={() => deleteTask(familyName, mGroup.model, cust)} style={{ background: "#fee2e2", color: "#ef4444", padding: "6px 12px", fontSize: "12px" }}>Delete</button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            );
          })}
        </tbody>
      </table>
    </main>
  );
}