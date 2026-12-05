"use client";

import React, { useCallback, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Download,
  Loader2,
  Lock,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import { CosmoshiftLogo } from "@/components/CosmoshiftLogo";
import { LiquidGlassTabs } from "@/components/LiquidGlassTabs";
import type { BookingRecord, LeadRecord } from "@/lib/supabase";

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [authed, setAuthed] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [storage, setStorage] = useState<string>("supabase");
  const [tab, setTab] = useState<"leads" | "bookings">("leads");
  const [search, setSearch] = useState("");

  const fetchData = useCallback(async (pwd: string) => {
    setLoading(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/admin", {
        headers: { "x-admin-password": pwd },
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Invalid password.");
        setAuthed(false);
        return;
      }
      setLeads(Array.isArray(data.leads) ? data.leads : []);
      setBookings(Array.isArray(data.bookings) ? data.bookings : []);
      setStorage(data.storage || "supabase");
      setAuthed(true);
    } catch {
      setAuthError("Network error while loading data.");
    } finally {
      setLoading(false);
    }
  }, []);

  async function handleStatusChange(
    table: "leads" | "bookings",
    id: string,
    status: string
  ) {
    try {
      const res = await fetch("/api/admin", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-password": password,
        },
        body: JSON.stringify({ table, id, status }),
      });
      if (res.ok) {
        if (table === "leads") {
          setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, status } : l)));
        } else {
          setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
        }
      }
    } catch {
      // Ignore update errors
    }
  }

  function exportCsv() {
    const rows =
      tab === "leads"
        ? [
            ["Created", "Name", "Email", "Phone", "Company", "Status", "GCLID", "Message"],
            ...leads.map((l) => [
              l.created_at,
              l.full_name,
              l.email,
              l.phone,
              l.company,
              l.status,
              l.gclid ?? "",
              (l.message ?? "").replace(/[\r\n]+/g, " "),
            ]),
          ]
        : [
            ["Date", "Time (GST)", "Name", "Email", "Phone", "Company", "Status", "Notes"],
            ...bookings.map((b) => [
              b.booking_date,
              b.time_slot,
              b.full_name,
              b.email,
              b.phone,
              b.company,
              b.status,
              (b.notes ?? "").replace(/[\r\n]+/g, " "),
            ]),
          ];

    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cosmoshift-${tab}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const q = search.toLowerCase();
  const filteredLeads = leads.filter(
    (l) =>
      l.full_name.toLowerCase().includes(q) ||
      l.email.toLowerCase().includes(q) ||
      l.company.toLowerCase().includes(q) ||
      l.phone.toLowerCase().includes(q)
  );
  const filteredBookings = bookings.filter(
    (b) =>
      b.full_name.toLowerCase().includes(q) ||
      b.email.toLowerCase().includes(q) ||
      b.company.toLowerCase().includes(q) ||
      b.booking_date.includes(q)
  );

  const voiceLeadsCount = leads.filter((l) =>
    (l.message ?? "").toLowerCase().includes("voice agent")
  ).length;
  const gclidCount = leads.filter((l) => Boolean(l.gclid)).length;

  return (
    <div className="min-h-screen bg-[#050811] text-[#F8FAFC]">
      <header className="border-b border-white/10 bg-[#0D1117]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" aria-label="Cosmoshift Home">
            <CosmoshiftLogo />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Site
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {!authed ? (
          <div className="mx-auto mt-10 max-w-md rounded-3xl border border-white/15 bg-[#0D1117] p-8 shadow-2xl">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#DCF263] text-[#0D1117]">
              <Lock className="h-5 w-5" />
            </div>
            <h1 className="font-display mt-4 text-2xl font-bold text-white">
              Cosmoshift Admin Portal
            </h1>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Enter your admin password to view live Supabase leads &amp; Strategy Call bookings.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void fetchData(password);
              }}
              className="mt-6 space-y-4"
            >
              <div>
                <label htmlFor="admin-password" className="mb-1 block text-xs text-[#94A3B8]">
                  Admin Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full rounded-xl border border-white/15 bg-[#050811] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-[#DCF263] focus:outline-none"
                />
              </div>

              {authError ? (
                <p className="rounded-lg bg-rose-500/15 px-3 py-2 text-xs text-rose-300">
                  {authError}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={loading}
                className="cs-transition flex w-full items-center justify-center gap-2 rounded-full bg-[#16C784] py-3 text-sm font-bold text-[#0D1117] hover:bg-[#20E89C] disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Unlock Dashboard"}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#16C784]">
                  CONNECTED TO {storage.toUpperCase()}
                </p>
                <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                  Leads &amp; Bookings
                </h1>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void fetchData(password)}
                  className="cs-transition inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={exportCsv}
                  className="cs-transition inline-flex items-center gap-1.5 rounded-full bg-[#DCF263] px-4 py-2 text-xs font-bold text-[#0D1117] hover:bg-[#CFE650]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </button>
              </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-2xl border border-white/10 bg-[#0D1117] p-5">
                <p className="text-xs text-[#94A3B8]">Total Leads</p>
                <p className="font-display mt-1 text-2xl font-bold text-white">{leads.length}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#0D1117] p-5">
                <p className="text-xs text-[#94A3B8]">Calendar Bookings</p>
                <p className="font-display mt-1 text-2xl font-bold text-[#16C784]">
                  {bookings.length}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#0D1117] p-5">
                <p className="text-xs text-[#94A3B8]">Voice Agent Leads</p>
                <p className="font-display mt-1 text-2xl font-bold text-[#DCF263]">
                  {voiceLeadsCount}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#0D1117] p-5">
                <p className="text-xs text-[#94A3B8]">Google Ads (GCLID)</p>
                <p className="font-display mt-1 text-2xl font-bold text-white">{gclidCount}</p>
              </div>
            </div>

            {/* Tabs + Search */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <LiquidGlassTabs
                items={[
                  {
                    id: "leads",
                    label: (
                      <>
                        <Users className="h-3.5 w-3.5" />
                        Leads ({leads.length})
                      </>
                    ),
                  },
                  {
                    id: "bookings",
                    label: (
                      <>
                        <Calendar className="h-3.5 w-3.5" />
                        Bookings ({bookings.length})
                      </>
                    ),
                  },
                ]}
                activeId={tab}
                onSelect={(id) => setTab(id as "leads" | "bookings")}
                layoutId="admin-tabs-glass"
                variant="dark"
                containerClassName="inline-flex gap-1.5 rounded-full border border-white/10 bg-[#0D1117] p-1"
                itemClassName="px-4 py-2 text-xs font-semibold"
              />

              <div className="relative w-full max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, email, company..."
                  className="w-full rounded-full border border-white/15 bg-[#0D1117] py-2 pl-9 pr-4 text-xs text-white placeholder:text-slate-500 focus:border-[#DCF263] focus:outline-none"
                />
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0D1117]">
              {tab === "leads" ? (
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 bg-[#050811] text-[11px] uppercase tracking-wider text-[#94A3B8]">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">Email &amp; Phone</th>
                      <th className="px-4 py-3">Company / Notes</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {filteredLeads.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-[#94A3B8]">
                          No leads found yet.
                        </td>
                      </tr>
                    ) : (
                      filteredLeads.map((lead) => (
                        <tr key={lead.id} className="hover:bg-white/[0.02]">
                          <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-[#94A3B8]">
                            {new Date(lead.created_at).toLocaleDateString("en-AE", {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </td>
                          <td className="px-4 py-3 font-semibold text-white">{lead.full_name}</td>
                          <td className="px-4 py-3">
                            <p className="text-[#DCF263]">{lead.email}</p>
                            <p className="text-[#94A3B8]">{lead.phone}</p>
                          </td>
                          <td className="max-w-xs px-4 py-3">
                            <p className="font-medium text-white">{lead.company}</p>
                            {lead.message ? (
                              <p className="mt-0.5 truncate text-[11px] text-[#94A3B8]">
                                {lead.message}
                              </p>
                            ) : null}
                          </td>
                          <td className="px-4 py-3">
                            <select
                              aria-label={`Status for ${lead.full_name}`}
                              value={lead.status}
                              onChange={(e) =>
                                void handleStatusChange("leads", lead.id, e.target.value)
                              }
                              className="rounded-lg border border-white/15 bg-[#050811] px-2.5 py-1.5 text-xs text-white focus:border-[#DCF263] focus:outline-none"
                            >
                              <option value="new">new</option>
                              <option value="contacted">contacted</option>
                              <option value="qualified">qualified</option>
                              <option value="closed">closed</option>
                            </select>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 bg-[#050811] text-[11px] uppercase tracking-wider text-[#94A3B8]">
                    <tr>
                      <th className="px-4 py-3">Slot (Dubai GST)</th>
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">Email &amp; Phone</th>
                      <th className="px-4 py-3">Company / Notes</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {filteredBookings.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-[#94A3B8]">
                          No bookings found yet.
                        </td>
                      </tr>
                    ) : (
                      filteredBookings.map((b) => (
                        <tr key={b.id} className="hover:bg-white/[0.02]">
                          <td className="whitespace-nowrap px-4 py-3 font-mono text-[#16C784]">
                            {b.booking_date} &middot; {b.time_slot}
                          </td>
                          <td className="px-4 py-3 font-semibold text-white">{b.full_name}</td>
                          <td className="px-4 py-3">
                            <p className="text-[#DCF263]">{b.email}</p>
                            <p className="text-[#94A3B8]">{b.phone}</p>
                          </td>
                          <td className="max-w-xs px-4 py-3">
                            <p className="font-medium text-white">{b.company}</p>
                            {b.notes ? (
                              <p className="mt-0.5 truncate text-[11px] text-[#94A3B8]">
                                {b.notes}
                              </p>
                            ) : null}
                          </td>
                          <td className="px-4 py-3">
                            <select
                              aria-label={`Status for ${b.full_name}`}
                              value={b.status}
                              onChange={(e) =>
                                void handleStatusChange("bookings", b.id, e.target.value)
                              }
                              className="rounded-lg border border-white/15 bg-[#050811] px-2.5 py-1.5 text-xs text-white focus:border-[#16C784] focus:outline-none"
                            >
                              <option value="confirmed">confirmed</option>
                              <option value="completed">completed</option>
                              <option value="cancelled">cancelled</option>
                            </select>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
