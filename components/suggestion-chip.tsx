interface SuggestionChipProps {
  label: string;
  onSelect: (label: string) => void;
}

export function SuggestionChip({ label, onSelect }: SuggestionChipProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(label)}
      className="rounded-full border border-amber-300/50 bg-slate-900/60 px-4 py-2 text-xs font-medium text-amber-200 transition hover:border-amber-200 hover:bg-amber-200/10 hover:text-amber-100"
    >
      {label}
    </button>
  );
}
