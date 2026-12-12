const OPTIONS = [['', 'Semua'], ['pejabat', 'Pejabat'], ['staff', 'Staff biasa']];

export default function GroupFilter({ value, onChange }) {
  return (
    <div className="flex gap-2">
      {OPTIONS.map(([v, label]) => (
        <button
          key={v}
          type="button"
          onClick={() => onChange(v)}
          className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
            value === v ? 'bg-accent border-accent text-white' : 'bg-white border-slate-200 text-slate-600'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
