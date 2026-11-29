/** Текст урока: абзацы через пустую строку; строки «- …» — маркированный список; строка, кончающаяся «:», — подзаголовок. */
export function LessonBody({ text }: { text: string }) {
  const blocks = text.replace(/\r\n/g, '\n').split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className="space-y-4 text-lg leading-relaxed text-stone-800">
      {blocks.map((block, i) => {
        const lines = block.split('\n');
        const head = lines[0] && !lines[0].startsWith('- ') && lines[0].endsWith(':') && lines.length > 1 ? lines.shift() : null;
        const items = lines.filter((l) => l.startsWith('- '));
        if (items.length > 0 && items.length === lines.length) {
          return (
            <div key={i}>
              {head && <p className="mb-2 font-bold text-forest-900">{head}</p>}
              <ul className="space-y-2">
                {items.map((l, j) => (
                  <li key={j} className="flex gap-3">
                    <span aria-hidden="true" className="mt-2.5 size-2 shrink-0 rounded-full bg-leaf-600" />
                    <span>{l.slice(2)}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        }
        return (
          <p key={i}>
            {head && <span className="block font-bold text-forest-900">{head}</span>}
            {lines.join(' ')}
          </p>
        );
      })}
    </div>
  );
}
