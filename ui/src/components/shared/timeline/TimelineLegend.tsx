import { getCategoryColor } from "./theme";

interface TimelineLegendProps {
  categories: string[];
  activeCategories: Set<string>;
  onChange: (active: Set<string>) => void;
}

export function TimelineLegend({
  categories,
  activeCategories,
  onChange,
}: TimelineLegendProps) {
  function toggle(cat: string) {
    const next = new Set(activeCategories);
    if (next.has(cat)) {
      next.delete(cat);
    } else {
      next.add(cat);
    }
    onChange(next);
  }

  return (
    <div className="flex flex-wrap gap-0">
      {categories.map((cat) => {
        const active = activeCategories.has(cat);
        return (
          <button
            key={cat}
            type="button"
            onClick={() => toggle(cat)}
            className="border-none bg-transparent px-2 py-0 text-[12px] leading-[1em] cursor-pointer transition-opacity"
            style={{
              borderLeft: `1em solid ${getCategoryColor(cat)}`,
              opacity: active ? 1 : 0.5,
              marginRight: "1em",
            }}
          >
            <span className="text-[var(--sf-dark-text)] light:text-[var(--sf-gray-700)]">
              {cat.replace(/_/g, " ")}
            </span>
          </button>
        );
      })}
    </div>
  );
}
