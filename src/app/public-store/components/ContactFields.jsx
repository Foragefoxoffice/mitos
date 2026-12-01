export default function ContactFields({ phone, setPhone, email, setEmail, readOnly, errors = {} }) {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-ink mb-1.5">
          WhatsApp number <span className="text-red-500">*</span>
        </label>
        <div
          className={`flex items-center rounded-xl border bg-white overflow-hidden ${
            errors.phone ? "border-red-400" : "border-line focus-within:ring-2 focus-within:ring-primary/40"
          } ${readOnly ? "bg-gray-50" : ""}`}
        >
          <span className="px-3 py-3 text-sm text-ink-muted border-r border-line select-none">+91</span>
          <input
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            maxLength={10}
            required
            readOnly={readOnly}
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
            placeholder="98765 43210"
            className="flex-1 px-3 py-3 text-sm outline-none disabled:text-ink-muted"
          />
        </div>
        {errors.phone && <p className="mt-1 text-xs text-red-500">{errors.phone}</p>}
        <p className="mt-1 text-xs text-ink-muted">You'll log in with this number after paying.</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-ink mb-1.5">
          Email <span className="text-ink-muted font-normal">(optional)</span>
        </label>
        <input
          type="email"
          autoComplete="email"
          readOnly={readOnly}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className={`w-full rounded-xl border px-3 py-3 text-sm outline-none ${
            errors.email ? "border-red-400" : "border-line focus:ring-2 focus:ring-primary/40"
          } ${readOnly ? "bg-gray-50" : ""}`}
        />
        {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email}</p>}
      </div>
    </div>
  );
}
