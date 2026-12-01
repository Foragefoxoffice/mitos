// Shared button — one look for every action on the web app.
// variant: primary (purple) | secondary (outlined) | ghost (text) | danger (red)
// `loading` disables the button (no double submit) and shows a spinner.
const VARIANTS = {
  primary: "bg-primary text-white hover:bg-primary-hover",
  secondary: "bg-surface text-primary border border-line hover:bg-primary-soft",
  ghost: "bg-transparent text-primary hover:bg-primary-soft",
  danger: "bg-red-600 text-white hover:bg-red-700",
};
const SIZES = {
  sm: "text-sm px-3 py-1.5",
  md: "text-sm md:text-base px-4 py-2.5",
  lg: "text-base px-6 py-3",
};

export default function Button({
  variant = "primary",
  size = "md",
  loading = false,
  fullWidth = false,
  type = "button",
  disabled,
  className = "",
  children,
  ...rest
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors
        focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary
        disabled:opacity-60 disabled:cursor-not-allowed
        ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${fullWidth ? "w-full" : ""} ${className}`}
      {...rest}
    >
      {loading && (
        <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" aria-hidden="true" />
      )}
      {children}
    </button>
  );
}
