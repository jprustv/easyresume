interface KPICardProps {
  label: string;
  value: string | number;
  format?: 'number' | 'currency';
}

export default function KPICard({ label, value, format }: KPICardProps) {
  let display: string;
  if (format === 'currency' && typeof value === 'number') {
    display = `$${(value / 100).toFixed(2)}`;
  } else if (typeof value === 'number') {
    display = value.toLocaleString();
  } else {
    display = value;
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
      <p className="text-sm text-gray-500 font-medium">{label}</p>
      <p className="text-2xl font-bold text-gray-900 mt-1">{display}</p>
    </div>
  );
}
