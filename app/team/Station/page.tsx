"use client";
import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "../../../lib/supabaseClient";

function StationContent() {
  const searchParams = useSearchParams();
  const empName = searchParams.get("emp");
  const [tasks, setTasks] = useState<any[]>([]);

  useEffect(() => {
    if (empName) {
      const fetchTasks = async () => {
        const { data } = await supabase.from("production_strategy_queue")
          .select("*")
          .eq("assigned_to", empName)
          .is("closed_at", null);
        if (data) setTasks(data);
      };
      fetchTasks();
      const interval = setInterval(fetchTasks, 5000);
      return () => clearInterval(interval);
    }
  }, [empName]);

  const completeTask = async (id: string) => {
    // Logic to move to next station or close
    await supabase.from("production_strategy_queue").update({ closed_at: new Date().toISOString() }).eq("id", id);
  };

  if (!empName) return <div style={{ padding: "50px" }}>Error: No Employee Selected</div>;

  return (
    <div style={{ padding: "20px", fontFamily: "sans-serif", backgroundColor: "#f8fafc", minHeight: "100vh" }}>
      <h1 style={{ color: "#1e40af" }}>{empName}'s Station</h1>
      <div style={{ display: "grid", gap: "15px" }}>
        {tasks.map(t => (
          <div key={t.id} style={{ background: "white", padding: "20px", borderRadius: "10px", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }}>
            <h3>{t.model}</h3>
            <p>Customer: {t.customer_name}</p>
            <button 
              onClick={() => completeTask(t.id)}
              style={{ background: "#166534", color: "white", padding: "10px 20px", border: "none", borderRadius: "5px", cursor: "pointer" }}
            >
              Complete ✅
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function StationPage() {
  return <Suspense fallback={<div>Loading...</div>}><StationContent /></Suspense>;
}