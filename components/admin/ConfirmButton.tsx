'use client';

/** Кнопка отправки формы с подтверждением «Вы уверены?» — для необратимых действий админа. */
export function ConfirmButton({ label, confirm, danger = false }: { label: string; confirm: string; danger?: boolean }) {
  return (
    <button
      type="submit"
      onClick={(e) => {
        if (!window.confirm(confirm)) e.preventDefault();
      }}
      className={`min-h-11 rounded-lg border px-3 text-sm font-semibold ${
        danger ? 'border-anor-600 text-anor-700 hover:bg-anor-50' : 'border-stone-300 hover:bg-sand-50'
      }`}
    >
      {label}
    </button>
  );
}
