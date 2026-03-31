interface FilterChipsProps {
  options: { value: string; label: string }[];
  selected: string;
  onChange: (value: string) => void;
}

export default function FilterChips({ options, selected, onChange }: FilterChipsProps) {
  return (
    <div className="flex gap-2">
      {options.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 ${
            selected === opt.value
              ? "bg-wb-purple text-white"
              : "bg-transparent text-text-secondary border border-border hover:border-wb-purple-muted hover:text-wb-purple"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
