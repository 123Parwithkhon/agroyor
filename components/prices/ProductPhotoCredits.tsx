import { PRODUCT_PHOTOS } from '@/lib/product-photos';

/** Авторство фото продуктов (CC BY / CC BY-SA требуют указать автора, лицензию и источник). */
export function ProductPhotoCredits({ title }: { title: string }) {
  return (
    <details className="text-xs text-stone-500">
      <summary className="inline-flex min-h-11 cursor-pointer items-center">{title}</summary>
      <ul className="mt-1 space-y-0.5">
        {Object.entries(PRODUCT_PHOTOS).map(([key, p]) => (
          <li key={key}>
            <a href={p.source} className="underline" rel="noopener noreferrer" target="_blank">{p.src.split('/').pop()}</a>
            {' — '}{p.author}, {p.licenseUrl ? <a href={p.licenseUrl} className="underline" rel="noopener noreferrer" target="_blank">{p.license}</a> : p.license}
          </li>
        ))}
      </ul>
    </details>
  );
}
