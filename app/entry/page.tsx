"use client";
import { useState, useEffect, useMemo } from "react";
import { supabase } from "../../lib/supabaseClient";

export default function ProductionEntry() {
  const [worker, setWorker] = useState("");
  const [selectedFamily, setSelectedFamily] = useState("");
  const [selectedModel, setSelectedModel] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [masterData, setMasterData] = useState<any[]>([]);
  const [msg, setMsg] = useState("");

  // Form Fields (Auto-filled)
  const [asm, setAsm] = useState(0);
  const [test, setTest] = useState(0);
  const [close, setClose] = useState(0);
  const [bios, setBios] = useState("");

  useEffect(() => {
    const getMaster = async () => {
      const { data } = await supabase.from("task_time_master").select("*");
      setMasterData(data || []);
    };
    getMaster();
  }, []);

  // --- FILTER LOGIC FOR DROPDOWNS ---
  
  // 1. Get unique families available
  const families = useMemo(() => 
    Array.from(new Set(masterData.map(m => m.family))), 
  [masterData]);

  // 2. Get models belonging to the selected family
  const models = useMemo(() => 
    Array.from(new Set(masterData.filter(m => m.family === selectedFamily).map(m => m.model))),
  [masterData, selectedFamily]);

  // 3. Get customers belonging to the selected model
  const customers = useMemo(() => 
    masterData.filter(m => m.family === selectedFamily && m.model === selectedModel).map(m => m.customer_name),
  [masterData, selectedFamily, selectedModel]);

  // --- AUTO-FILL LOGIC ---
  useEffect(() => {
    const match = masterData.find(m => 
      m.family === selectedFamily && 
      m.model === selectedModel && 
      m.customer_name === selectedCustomer
    );

    if (match) {
      setAsm(match.assembly_time);
      setTest(match.testing_time);
      setClose(match.closing_time);
      setBios(match.bios_version || "");
    }
  }, [selectedCustomer, selectedModel, selectedFamily, masterData]);

  const submitEntry = async () => {
    if (!worker || !selectedModel || !selectedCustomer) return alert("Please complete all fields.");

    const { error } = await supabase.from("daily_production").insert({
      worker_name: worker,
      family: selectedFamily,
      model: selectedModel,
      customer_name: selectedCustomer,
      assembly_time: asm,
      testing_time: test,
      closing_time: close,
      total_time: (asm + test + close),
      bios_version: bios
    });

    if (error) setMsg(error.message);
    else {
      setMsg(`Success! Logged ${selectedModel} for ${worker}.`);
      // Reset only the model and customer so the worker name stays for the next entry
      setSelectedModel("");
      setSelectedCustomer("");
    }
  };

  return (
    <div style={{ padding: 40, maxWidth: 500, margin: "0 auto", fontFamily: 'sans-serif', backgroundColor: '#f9fafb', borderRadius: 12, boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
      <h1 style={{ color: '#111827' }}>Daily Production Entry</h1>
      <p style={{ color: '#6b7280', marginBottom: 20 }}>Select the system details below.</p>

      <div style={{ display: "flex", flexDirection: "column", gap: 15 }}>
        
        <label><strong>Worker Name</strong></label>
        <input placeholder="Enter your name" value={worker} onChange={e => setWorker(e.target.value)} style={{ padding: 12, borderRadius: 6, border: '1px solid #d1d5db' }} />
        
        <label><strong>1. Family</strong></label>
        <select value={selectedFamily} onChange={e => { setSelectedFamily(e.target.value); setSelectedModel(""); setSelectedCustomer(""); }} style={{ padding: 12, borderRadius: 6 }}>
          <option value="">-- Select Family --</option>
          {families.map(f => <option key={f} value={f}>{f}</option>)}
        </select>

        <label><strong>2. Model</strong></label>
        <select value={selectedModel} disabled={!selectedFamily} onChange={e => { setSelectedModel(e.target.value); setSelectedCustomer(""); }} style={{ padding: 12, borderRadius: 6 }}>
          <option value="">-- Select Model --</option>
          {models.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
        
        <label><strong>3. Customer</strong></label>
        <select value={selectedCustomer} disabled={!selectedModel} onChange={e => setSelectedCustomer(e.target.value)} style={{ padding: 12, borderRadius: 6 }}>
          <option value="">-- Select Customer --</option>
          {customers.map(c => <option key={c} value={c}>{c}</option>)}
        </select>

        <div style={{ background: "#f3f4f6", padding: 15, borderRadius: 8, marginTop: 10 }}>
          <h4 style={{ margin: '0 0 10px 0' }}>Target Times (Minutes)</h4>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>Asm: <b>{asm}</b></span>
            <span>Test: <b>{test}</b></span>
            <span>Close: <b>{close}</b></span>
          </div>
          <p style={{ marginTop: 10, borderTop: '1px solid #d1d5db', paddingTop: 10 }}>
            <strong>Total Time: {asm + test + close} mins</strong>
          </p>
        </div>

        <button onClick={submitEntry} style={{ padding: 15, background: "#2563eb", color: "white", border: "none", borderRadius: 6, fontWeight: "bold", cursor: "pointer", marginTop: 10 }}>
          Submit System
        </button>
        {msg && <p style={{ color: "#059669", fontWeight: "bold", textAlign: "center" }}>{msg}</p>}
      </div>
    </div>
  );
}