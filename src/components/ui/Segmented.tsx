/** 둘에서 다섯 개 가운데 하나를 고르는 단추 묶음. */
export default function Segmented<T extends string>({ label, options, value, onChange, disabled }: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(option => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          disabled={disabled && value !== option.value}
          onClick={() => { if (value !== option.value) onChange(option.value); }}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
