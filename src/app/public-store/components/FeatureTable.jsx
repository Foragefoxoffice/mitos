import { Fragment } from "react";
import { Check, Minus } from "lucide-react";

function Cell({ value }) {
  if (value === "true") {
    return <Check className="w-5 h-5 text-primary mx-auto" />;
  }
  if (value === "false") {
    return <Minus className="w-5 h-5 text-gray-300 mx-auto" />;
  }
  return <span className="text-sm text-ink">{value}</span>;
}

export default function FeatureTable({ features }) {
  if (!Array.isArray(features) || features.length === 0) return null;

  return (
    <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
      <table className="w-full min-w-[480px] border-separate border-spacing-y-1 text-left">
        <thead>
          <tr>
            <th className="text-sm font-semibold text-ink-muted pb-2 w-1/2">What's included</th>
            <th className="text-sm font-semibold text-ink-muted pb-2 text-center">Free</th>
            <th className="text-sm font-semibold text-primary pb-2 text-center">Premium</th>
          </tr>
        </thead>
        <tbody>
          {features.map((group) => (
            <Fragment key={group.category}>
              <tr>
                <td colSpan={3} className="pt-5 pb-1 text-xs font-bold uppercase tracking-wide text-ink-muted">
                  {group.category}
                </td>
              </tr>
              {group.items.map((item) => (
                <tr key={item.name} className="bg-gray-50">
                  <td className="py-3 px-3 rounded-l-xl text-sm text-ink">{item.name}</td>
                  <td className="py-3 px-3 text-center">
                    <Cell value={item.freeValue} />
                  </td>
                  <td className="py-3 px-3 rounded-r-xl text-center bg-primary-soft">
                    <Cell value={item.premValue} />
                  </td>
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
