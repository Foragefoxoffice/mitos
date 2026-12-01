// Shared surface: white, rounded-xl, thin border, soft shadow.
const PADDING = { none: "", sm: "p-3", md: "p-4 md:p-5", lg: "p-5 md:p-7" };

export default function Card({ as: Tag = "div", padding = "md", className = "", children, ...rest }) {
  return (
    <Tag className={`bg-surface rounded-xl border border-line shadow-sm ${PADDING[padding] ?? PADDING.md} ${className}`} {...rest}>
      {children}
    </Tag>
  );
}
