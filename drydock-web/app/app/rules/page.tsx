"use client";

import { useEffect, useState } from "react";
import {
  Settings,
  Plus,
  ToggleLeft,
  ToggleRight,
  Globe,
  Calendar,
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";

interface CountryRule {
  id: string;
  countryName: string;
  isoCode: string;
  callingCode: string;
  digitLength: string;
  example: string;
  active: boolean;
}

interface DateFormatRule {
  id: string;
  formatPattern: string;
  active: boolean;
}

interface PaymentModeRule {
  id: string;
  value: string;
  active: boolean;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export default function RulesPage() {
  const [activeTab, setActiveTab] = useState<"countries" | "dates" | "payments">("countries");
  const [loading, setLoading] = useState(true);

  // Data states
  const [countries, setCountries] = useState<CountryRule[]>([]);
  const [dateFormats, setDateFormats] = useState<DateFormatRule[]>([]);
  const [paymentModes, setPaymentModes] = useState<PaymentModeRule[]>([]);

  // Form states - Countries
  const [countryForm, setCountryForm] = useState({
    countryName: "",
    isoCode: "",
    callingCode: "",
    digitLength: "",
    example: "",
  });

  // Form states - Dates
  const [dateForm, setDateForm] = useState({
    formatPattern: "",
  });

  // Form states - Payments
  const [paymentForm, setPaymentForm] = useState({
    value: "",
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [resCountries, resDates, resPayments] = await Promise.all([
        fetch(`${API_BASE_URL}/api/rules/countries`),
        fetch(`${API_BASE_URL}/api/rules/date-formats`),
        fetch(`${API_BASE_URL}/api/rules/payment-modes`),
      ]);

      if (!resCountries.ok || !resDates.ok || !resPayments.ok) {
        throw new Error("Failed to load validation configuration rules.");
      }

      const dataCountries = await resCountries.json();
      const dataDates = await resDates.json();
      const dataPayments = await resPayments.json();

      setCountries(dataCountries);
      setDateFormats(dataDates);
      setPaymentModes(dataPayments);
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || "Error loading rules configuration.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Generic toggle helper
  const handleToggle = async (type: "countries" | "date-formats" | "payment-modes", id: string, currentStatus: boolean) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/rules/${type}/${id}/toggle`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !currentStatus }),
      });

      if (!res.ok) throw new Error("Failed to toggle rule state.");

      toast.success("Validation rule status updated.");
      fetchData(); // reload rules
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Error updating rule state.");
    }
  };

  // Submit forms
  const handleCountrySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!countryForm.countryName || !countryForm.isoCode || !countryForm.callingCode || !countryForm.digitLength) {
      toast.error("Please fill in all required country rule fields.");
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/rules/countries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(countryForm),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to create country rule.");
      }

      toast.success(`Country rule '${countryForm.countryName}' added successfully.`);
      setCountryForm({ countryName: "", isoCode: "", callingCode: "", digitLength: "", example: "" });
      fetchData();
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Error saving country rule.");
    }
  };

  const handleDateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dateForm.formatPattern) {
      toast.error("Please specify a format pattern.");
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/rules/date-formats`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dateForm),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to add date format.");
      }

      toast.success(`Date format pattern '${dateForm.formatPattern}' registered.`);
      setDateForm({ formatPattern: "" });
      fetchData();
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Error saving date format.");
    }
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentForm.value) {
      toast.error("Please enter a payment mode value.");
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/rules/payment-modes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value: paymentForm.value.toLowerCase() }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to add payment mode.");
      }

      toast.success(`Payment mode '${paymentForm.value}' added.`);
      setPaymentForm({ value: "" });
      fetchData();
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Error saving payment mode.");
    }
  };

  return (
    <div className="flex-1 p-8 space-y-8 max-w-5xl mx-auto w-full">
      {/* Header */}
      <div className="border-b border-steel/10 pb-6">
        <h1 className="text-3xl font-display font-black tracking-tight uppercase">
          validation configuration desk
        </h1>
        <p className="text-sm text-steel">
          Configure rule structures for country cellular plans, accepted calendar patterns, and payment modes.
        </p>
      </div>

      {/* Tabs Menu */}
      <div className="flex border-b border-steel/20 gap-4">
        <button
          onClick={() => setActiveTab("countries")}
          className={`pb-4 px-2 font-display font-bold uppercase tracking-wider text-xs border-b-2 transition-all flex items-center gap-2 ${
            activeTab === "countries"
              ? "border-safety-amber text-hull"
              : "border-transparent text-steel hover:text-hull"
          }`}
        >
          <Globe className="w-4 h-4" /> Country Phone Rules
        </button>
        <button
          onClick={() => setActiveTab("dates")}
          className={`pb-4 px-2 font-display font-bold uppercase tracking-wider text-xs border-b-2 transition-all flex items-center gap-2 ${
            activeTab === "dates"
              ? "border-safety-amber text-hull"
              : "border-transparent text-steel hover:text-hull"
          }`}
        >
          <Calendar className="w-4 h-4" /> Date Formats
        </button>
        <button
          onClick={() => setActiveTab("payments")}
          className={`pb-4 px-2 font-display font-bold uppercase tracking-wider text-xs border-b-2 transition-all flex items-center gap-2 ${
            activeTab === "payments"
              ? "border-safety-amber text-hull"
              : "border-transparent text-steel hover:text-hull"
          }`}
        >
          <CreditCard className="w-4 h-4" /> Payment Modes
        </button>
      </div>

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3 font-mono text-xs text-steel">
          <RefreshCw className="w-6 h-6 animate-spin text-safety-amber" />
          <span>Synchronizing rules database...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main rules list table */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="font-display font-extrabold uppercase text-xs tracking-wider text-steel">
              active system rules list
            </h3>

            {/* TAB: Countries */}
            {activeTab === "countries" && (
              <div className="bg-[#FAF9F6] border-2 border-hull shadow-sm overflow-x-auto">
                <table className="w-full text-left font-mono text-xs border-collapse">
                  <thead>
                    <tr className="bg-hull text-concrete uppercase tracking-wider text-[10px]">
                      <th className="p-3 border-r border-steel/20">country</th>
                      <th className="p-3 border-r border-steel/20 text-center">iso</th>
                      <th className="p-3 border-r border-steel/20">prefix</th>
                      <th className="p-3 border-r border-steel/20">lengths</th>
                      <th className="p-3 border-r border-steel/20">example</th>
                      <th className="p-3 text-center">active</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-steel/20">
                    {countries.map((c) => (
                      <tr key={c.id} className="hover:bg-concrete/20 transition-colors">
                        <td className="p-3 border-r border-steel/20 font-bold text-hull">{c.countryName}</td>
                        <td className="p-3 border-r border-steel/20 text-center font-bold text-steel">{c.isoCode}</td>
                        <td className="p-3 border-r border-steel/20 font-bold text-cleared-green">{c.callingCode}</td>
                        <td className="p-3 border-r border-steel/20 text-steel">{c.digitLength}</td>
                        <td className="p-3 border-r border-steel/20 text-steel/70">{c.example || "--"}</td>
                        <td className="p-3 text-center">
                          <button
                            onClick={() => handleToggle("countries", c.id, c.active)}
                            className="focus:outline-none transition-transform active:scale-95"
                          >
                            {c.active ? (
                              <ToggleRight className="w-7 h-7 text-cleared-green" />
                            ) : (
                              <ToggleLeft className="w-7 h-7 text-steel/40" />
                            )}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB: Dates */}
            {activeTab === "dates" && (
              <div className="bg-[#FAF9F6] border-2 border-hull shadow-sm overflow-x-auto">
                <table className="w-full text-left font-mono text-xs border-collapse">
                  <thead>
                    <tr className="bg-hull text-concrete uppercase tracking-wider text-[10px]">
                      <th className="p-3 border-r border-steel/20">pattern token</th>
                      <th className="p-3 text-center">active</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-steel/20">
                    {dateFormats.map((d) => (
                      <tr key={d.id} className="hover:bg-concrete/20 transition-colors">
                        <td className="p-3 border-r border-steel/20 font-bold text-hull">{d.formatPattern}</td>
                        <td className="p-3 text-center">
                          <button
                            onClick={() => handleToggle("date-formats", d.id, d.active)}
                            className="focus:outline-none"
                          >
                            {d.active ? (
                              <ToggleRight className="w-7 h-7 text-cleared-green" />
                            ) : (
                              <ToggleLeft className="w-7 h-7 text-steel/40" />
                            )}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB: Payments */}
            {activeTab === "payments" && (
              <div className="bg-[#FAF9F6] border-2 border-hull shadow-sm overflow-x-auto">
                <table className="w-full text-left font-mono text-xs border-collapse">
                  <thead>
                    <tr className="bg-hull text-concrete uppercase tracking-wider text-[10px]">
                      <th className="p-3 border-r border-steel/20">allowed token value</th>
                      <th className="p-3 text-center">active</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-steel/20">
                    {paymentModes.map((p) => (
                      <tr key={p.id} className="hover:bg-concrete/20 transition-colors">
                        <td className="p-3 border-r border-steel/20 font-bold text-hull uppercase">{p.value}</td>
                        <td className="p-3 text-center">
                          <button
                            onClick={() => handleToggle("payment-modes", p.id, p.active)}
                            className="focus:outline-none"
                          >
                            {p.active ? (
                              <ToggleRight className="w-7 h-7 text-cleared-green" />
                            ) : (
                              <ToggleLeft className="w-7 h-7 text-steel/40" />
                            )}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Sidebar configuration form */}
          <div className="space-y-4">
            <h3 className="font-display font-extrabold uppercase text-xs tracking-wider text-steel">
              add new configuration
            </h3>

            {/* FORM: Countries */}
            {activeTab === "countries" && (
              <form onSubmit={handleCountrySubmit} className="bg-[#FAF9F6] border border-steel/20 p-6 space-y-4 shadow-sm">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-steel uppercase font-bold">Country Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Vietnam"
                    value={countryForm.countryName}
                    onChange={(e) => setCountryForm({ ...countryForm, countryName: e.target.value })}
                    className="w-full bg-concrete/20 border border-steel/30 px-3 py-2 text-xs font-mono focus:outline-none focus:border-safety-amber"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono text-steel uppercase font-bold">ISO Code *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. VN"
                      maxLength={2}
                      value={countryForm.isoCode}
                      onChange={(e) => setCountryForm({ ...countryForm, isoCode: e.target.value.toUpperCase() })}
                      className="w-full bg-concrete/20 border border-steel/30 px-3 py-2 text-xs font-mono text-center focus:outline-none focus:border-safety-amber"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono text-steel uppercase font-bold">Prefix Dial *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. +84"
                      value={countryForm.callingCode}
                      onChange={(e) => setCountryForm({ ...countryForm, callingCode: e.target.value })}
                      className="w-full bg-concrete/20 border border-steel/30 px-3 py-2 text-xs font-mono text-center focus:outline-none focus:border-safety-amber"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-steel uppercase font-bold">Digit Length(s) *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 9 or [9, 11]"
                    value={countryForm.digitLength}
                    onChange={(e) => setCountryForm({ ...countryForm, digitLength: e.target.value })}
                    className="w-full bg-concrete/20 border border-steel/30 px-3 py-2 text-xs font-mono focus:outline-none focus:border-safety-amber"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-steel uppercase font-bold">Cell Example</label>
                  <input
                    type="text"
                    placeholder="e.g. 912345678"
                    value={countryForm.example}
                    onChange={(e) => setCountryForm({ ...countryForm, example: e.target.value })}
                    className="w-full bg-concrete/20 border border-steel/30 px-3 py-2 text-xs font-mono focus:outline-none focus:border-safety-amber"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-safety-amber hover:bg-safety-amber/90 text-hull font-display font-bold uppercase tracking-wider text-xs transition-colors"
                >
                  <Plus className="w-4 h-4" /> Save Country Rule
                </button>
              </form>
            )}

            {/* FORM: Dates */}
            {activeTab === "dates" && (
              <form onSubmit={handleDateSubmit} className="bg-[#FAF9F6] border border-steel/20 p-6 space-y-4 shadow-sm">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-steel uppercase font-bold">Format Pattern *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. YYYY/MM/DD"
                    value={dateForm.formatPattern}
                    onChange={(e) => setDateForm({ ...dateForm, formatPattern: e.target.value })}
                    className="w-full bg-concrete/20 border border-steel/30 px-3 py-2 text-xs font-mono focus:outline-none focus:border-safety-amber"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-safety-amber hover:bg-safety-amber/90 text-hull font-display font-bold uppercase tracking-wider text-xs transition-colors"
                >
                  <Plus className="w-4 h-4" /> Add Date Format
                </button>
              </form>
            )}

            {/* FORM: Payments */}
            {activeTab === "payments" && (
              <form onSubmit={handlePaymentSubmit} className="bg-[#FAF9F6] border border-steel/20 p-6 space-y-4 shadow-sm">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-steel uppercase font-bold">Mode Value Token *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. bitcoin"
                    value={paymentForm.value}
                    onChange={(e) => setPaymentForm({ ...paymentForm, value: e.target.value })}
                    className="w-full bg-concrete/20 border border-steel/30 px-3 py-2 text-xs font-mono focus:outline-none focus:border-safety-amber"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-safety-amber hover:bg-safety-amber/90 text-hull font-display font-bold uppercase tracking-wider text-xs transition-colors"
                >
                  <Plus className="w-4 h-4" /> Add Payment Mode
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
