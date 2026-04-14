import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Production Control Hub",
  description: "Internal production tracking and strategy",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`} style={{ margin: 0 }}>
        
        {/* 🧭 NAVIGATION BAR */}
        <nav style={{ 
          padding: "15px 25px", 
          background: "#1e293b", 
          color: "white", 
          display: "flex", 
          alignItems: "center",
          gap: "25px",
          boxShadow: "0 4px 6px rgba(0,0,0,0.1)",
          position: "sticky",
          top: 0,
          zIndex: 1000
        }}>
          <div style={{ fontWeight: "bold", color: "#38bdf8", marginRight: "10px" }}>PROD-HUB</div>
          
          <a href="/master" style={navLinkStyle}>Task Master</a>
          <a href="/entry" style={navLinkStyle}>Daily Entry</a>
          <a href="/strategy" style={navLinkStyle}>Weekly Strategy</a>
          <a href="/team" style={{ ...navLinkStyle, color: "#fbbf24" }}>★ Team Portal</a>
        </nav>

        {/* PAGE CONTENT */}
        <div style={{ padding: "10px" }}>
          {children}
        </div>

      </body>
    </html>
  );
}

// Simple object for reusable styles
const navLinkStyle = {
  color: "white",
  textDecoration: "none",
  fontSize: "14px",
  fontWeight: "500",
  opacity: 0.9
};