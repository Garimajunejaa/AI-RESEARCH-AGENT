import { Mail, Phone, Clock, MapPin, Sparkles } from "lucide-react";
import { useState } from "react";

export default function ContactView() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !subject.trim() || !message.trim()) {
      setStatus("error");
      setTimeout(() => setStatus("idle"), 3000);
      return;
    }
    setStatus("sending");
    setTimeout(() => {
      setStatus("success");
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
      setTimeout(() => setStatus("idle"), 3000);
    }, 1200);
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 sm:p-8">
      <div className="mx-auto max-w-5xl space-y-8">
        {/* Header */}
        <section className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600/20 text-indigo-400 mb-4">
              <Sparkles className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Contact</h1>
            <p className="mt-1 text-slate-400">Have questions or need enterprise support? Get in touch.</p>
          </div>
        </section>

        {/* Content Grid */}
        <div className="grid gap-8 lg:grid-cols-2 min-w-0">
          {/* Contact Form */}
          <div className="rounded-2xl border border-slate-800/50 bg-slate-900/60 p-6 sm:p-8 shadow-xl shadow-black/20">
            <h2 className="text-lg font-bold tracking-tight text-white mb-1">Send a Message</h2>
            <p className="text-sm text-slate-400 mb-6">We typically respond within 1-2 business days.</p>

            {status === "success" && (
              <div className="mb-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                <span className="text-sm text-emerald-400">✓ Thank you! Your message has been sent.</span>
              </div>
            )}
            {status === "error" && (
              <div className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4">
                <span className="text-sm text-rose-400">Please fill in all required fields.</span>
              </div>
            )}

            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="name" className="text-xs font-medium text-slate-300">Full Name</label>
                <input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-xl border border-slate-800 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="email" className="text-xs font-medium text-slate-300">Email Address</label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full rounded-xl border border-slate-800 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="subject" className="text-xs font-medium text-slate-300">Subject</label>
                <select
                  id="subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">Select a topic</option>
                  <option value="general">General Inquiry</option>
                  <option value="enterprise">Enterprise / Team Plan</option>
                  <option value="support">Technical Support</option>
                  <option value="partnership">Partnerships</option>
                </select>
              </div>
              <div className="space-y-2">
                <label htmlFor="message" className="text-xs font-medium text-slate-300">Message</label>
                <textarea
                  id="message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={4}
                  placeholder="How can we help you?"
                  className="w-full rounded-xl border border-slate-800 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <button
                type="submit"
                disabled={status === "sending"}
                className={`w-full rounded-xl py-3 text-xs font-bold uppercase tracking-wider transition-all duration-200 ${
                  status === "sending"
                    ? "bg-slate-800 text-slate-400 cursor-not-allowed"
                    : "bg-indigo-600 text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500"
                }`}
              >
                {status === "sending" ? "Sending…" : "Send Message"}
              </button>
            </form>
          </div>

          {/* Contact Info - Personal Details */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-800/50 bg-slate-900/60 p-6 sm:p-8 shadow-xl shadow-black/20">
              <h2 className="text-lg font-bold tracking-tight text-white mb-1">Direct Contact</h2>
              <p className="text-sm text-slate-400 mb-6">Reach out directly for enterprise, partnership, or support inquiries.</p>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600/20 text-indigo-400 mt-0.5">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-white">Garima Juneja</p>
                    <a href="mailto:junejag51@gmail.com" className="text-sm text-slate-400 hover:text-indigo-400 transition">
                      junejag51@gmail.com
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-600/20 text-sky-400 mt-0.5">
                    <Phone className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-white">Technical Support</p>
                    <p className="text-sm text-slate-400">Available via email</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600/20 text-emerald-400 mt-0.5">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-white">Response Time</p>
                    <p className="text-sm text-slate-400">1–2 business days</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-600/20 text-amber-400 mt-0.5">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-white">Location</p>
                    <p className="text-sm text-slate-400">Gurugram, India</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800/50 bg-indigo-600/20 p-6 sm:p-8 shadow-lg shadow-indigo-900/20">
              <h3 className="text-base font-semibold text-white mb-3">Stay Updated</h3>
              <p className="text-sm text-indigo-100 mb-4">Subscribe to receive research platform updates and new capability announcements.</p>
              <div className="flex gap-2">
                <input
                  type="email"
                  placeholder="you@company.com"
                  className="flex-1 rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition focus:border-indigo-400 focus:ring-1 focus:ring-indigo-500"
                />
                <button className="rounded-xl bg-indigo-600 px-5 py-3 text-xs font-bold text-white hover:bg-indigo-500 transition">Subscribe</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
