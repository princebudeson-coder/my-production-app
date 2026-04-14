"use client";
import React, { useState, useEffect } from "react";
import { supabase } from "../../lib/supabaseClient";

export default function StrategyPage() {
  const [queue, setQueue] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [model, setModel] = useState("");
  const [customer, setCustomer] = useState("");

  useEffect(() => {
    fetchData();
    const sync = setInterval(fetchData, 3000); // Auto-refresh every 3 seconds
    return () => clearInterval(sync);
  }, []);

  const fetchData = async () => {
    const { data: q } = await supabase.from("production_strategy_queue").select("*").order("created_at", { ascending: false });
    const { data: e } = await supabase.from("employees").select("*");
    if (q) setQueue(q);
    if (e) setEmployees(e);
  };

  const addUnit = async () => {
    if (!model || !customer) return alert("Fill in Model and Customer");
    await supabase.from("production_strategy_queue").insert([{ model, customer_name: customer, status_flag: "Normal" }]);
    setModel(""); setCustomer(""); fetchData();
  };

  const assignWorker = async (id: string, name: string) => {
    await supabase.from("production_strategy_queue").update({ assigned_to: name }).eq("id", id);
    fetchData();
  };

  return (
    <div style={{ padding: "20px", fontFamily: "sans-serif" }}>
      <h1>Strategy Board</h1>
      
      {/* ADD SECTION */}
      <div style={{ marginBottom: "20px", display: "flex", gap: "10px" }}>
        <input placeholder="Model" value={model} onChange={e => setModel(e.target.value)} style={{ padding: "10px" }} />
        <input placeholder="Customer" value={customer} onChange={e => setCustomer(e.target.value)} style={{ padding: "10px" }} />
        <button onClick={addUnit} style={{ padding: "10px", background: "blue", color: "white" }}>Add Unit</button>
      </div>

      {/* QUEUE TABLE */}
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ background: "#eee" }}>
            <th style={{ padding: "10px", textAlign: "left" }}>Unit</th>
            <th style={{ padding: "10px", textAlign: "left" }}>Customer</th>
            <th style={{ padding: "10px", textAlign: "left" }}>Assigned To</th>
          </tr>
        </thead>
        <tbody>
          {queue.map(u => (
            <tr key={u.id} style={{ borderBottom: "1px solid #ccc" }}>
              <td style={{ padding: "10px" }}>{u.model}</td>
              <td style={{ padding: "10px" }}>{u.customer_name}</td>
              <td style={{ padding: "10px" }}>
                <select value={u.assigned_to || ""} onChange={(e) => assignWorker(u.id, e.target.value)}>
                  <option value="">-- Assign Someone --</option>
                  {employees.map(emp => <option key={emp.id} value={emp.name}>{emp.name}</option>)}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}