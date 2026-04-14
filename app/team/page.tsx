"use client";
import React, { useState, useEffect } from "react";
import { supabase } from "../../lib/supabaseClient";
// @ts-ignore
import confetti from "canvas-confetti";

// --- CSS Animations for the "Jumping" UI ---
const jumpStyles = `
  .worker-card { 
    transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275); 
    cursor: pointer;
    background: white;
    padding: 40px 20px;
    border-radius: 20px;
    text-align: center;
    border: 2px solid #e2e8f0;
  }
  .worker-card:hover { 
    transform: translateY(-12px); 
    border-color: #1e40af; 
    box-shadow: 0 15px 30px rgba(0,0,0,0.1); 
  }
  .task-card {
    transition: transform 0.2s;
    background: white; 
    padding: 25px; 
    border-radius: 18px; 
    box-shadow: 0 4px 6px rgba(0,0,0,0.02); 
    border: 1px solid #e2e8f0;
    border-top: 8px solid #1e40af;
  }
  .task-card:hover { transform: translateY(-5px); }
  .complete-btn {
    width: 100%; padding: 18px; background: #166534; color: white; 
    border: none; border-radius: 12px; fontWeight: bold; cursor: pointer; 
    font-size: 18px; transition: background 0.2s;
  }
  .complete-btn:active { transform: scale(0.98); background: #14532d; }
`;

export default function PermanentTeamsPage() {
  const [employees, setEmployees] = useState<any[]>([]);
  const [selectedEmp, setSelectedEmp] = useState<string | null>(null); // This handles the view switch
  const [tasks, setTasks] = useState<any[]>([]);

  // 1. Load Employees
  useEffect(() => {
    const fetchEmps = async () => {
      const { data } = await supabase.from("employees").select("*").order("name");
      if (data) setEmployees(data);
    };
    fetchEmps();
  }, []);

  // 2. Load Tasks for Selected Employee
  useEffect(() => {
    if (selectedEmp) {
      const fetchTasks = async () => {
        const { data } = await supabase.from("production_strategy_queue")
          .select("*")
          .eq("assigned_to", selectedEmp)
          .is("closed_at", null);
        if (data) setTasks(data);
      };
      fetchTasks();
      const interval = setInterval(fetchTasks, 4000);
      return () => clearInterval(interval);
    }
  }, [selectedEmp]);

  const handleComplete = async (id: string) => {
    const { data: unit } = await supabase.from("production_strategy_queue").select("*").eq("id", id).single();
    if (!unit) return;
    const update: any = {};
    if (!unit.assembled_at) update.assembled_at = new Date().toISOString();
    else if (!unit.tested_at) update.tested_at = new Date().toISOString();
    else {
        update.closed_at = new Date().toISOString();
        confetti();
    }
    await supabase.from("production_strategy_queue").update(update).eq("id", id);
  };

  return (
    <div style={{ padding: "40px", backgroundColor: "#f8fafc", minHeight: "100vh", fontFamily: "sans-serif" }}>
      <style>{jumpStyles}</style>

      {/* --- VIEW 1: SELECT EMPLOYEE (No 404 possible) --- */}
      {!selectedEmp ? (
        <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
          <h1 style={{ textAlign: "center", color: "#1e293b", marginBottom: "50px", fontSize: "32px", fontWeight: "800" }}>
            Production Team Portal
          </h1>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "30px" }}>
            {employees.map(emp => (
              <div key={emp.id} className="worker-card" onClick={() => setSelectedEmp(emp.name)}>
                <div style={{ width: "70px", height: "70px", background: "#1e40af", color: "white", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px", fontWeight: "bold", fontSize: "28px" }}>
                  {emp.name.charAt(0)}
                </div>
                <h3 style={{ margin: 0, fontSize: "22px" }}>{emp.name}</h3>
                <div style={{ marginTop: "15px", color: "#3b82f6", fontWeight: "bold", fontSize: "12px" }}>OPEN STATION →</div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* --- VIEW 2: WORKER STATION (Swaps inside the same page) --- */
        <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
          <button 
            onClick={() => setSelectedEmp(null)}
            style={{ background: "#64748b", color: "white", border: "none", padding: "10px 20px", borderRadius: "10px", cursor: "pointer", marginBottom: "20px", fontWeight: "bold" }}
          >
            ← Back to All Names
          </button>
          
          <header style={{ background: "white", padding: "25px", borderRadius: "15px", marginBottom: "30px", borderLeft: "10px solid #1e40af", boxShadow: "0 2px 10px rgba(0,0,0,0.05)" }}>
            <h1 style={{ margin: 0, color: "#1e293b" }}>{selectedEmp}'s Station</h1>
            <p style={{ color: "#64748b", fontWeight: "bold", marginTop: "5px" }}>Current Units: {tasks.length}</p>
          </header>

          {tasks.length === 0 ? (
            <div style={{ padding: "80px", textAlign: "center", color: "#94a3b8", background: "white", borderRadius: "20px" }}>
              <h2>No active units.</h2>
              <p>Check back when the supervisor assigns a new job.</p>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "25px" }}>
              {tasks.map(t => (
                <div key={t.id} className="task-card">
                  <div style={{ color: "#64748b", fontSize: "12px", fontWeight: "800", textTransform: "uppercase" }}>{t.customer_name}</div>
                  <div style={{ fontSize: "26px", fontWeight: "900", color: "#1e293b", margin: "10px 0 25px 0" }}>{t.model}</div>
                  <button className="complete-btn" onClick={() => handleComplete(t.id)}>
                    COMPLETE STAGE ✅
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}