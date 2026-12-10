import Link from 'next/link';

/**
 * Insignias vectoriales de las tarjetas aceptadas (Visa, Mastercard, American Express) y enlace a la política de
 * reembolsos. Marcas simplificadas, sin imágenes externas. Se muestran junto a los botones de suscripción.
 */
export default function InsigniasTarjetas({ className = '' }: { className?: string }) {
  return (
    <div className={`mt-3 ${className}`}>
      <ul className="flex flex-wrap items-center gap-2" aria-label="Tarjetas aceptadas: Visa, Mastercard y American Express">
        <li>
          <svg role="img" aria-label="Visa" width="46" height="30" viewBox="0 0 46 30" className="rounded">
            <rect width="46" height="30" rx="4" fill="#ffffff" stroke="#d4d4d8" />
            <text x="23" y="20.5" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="13" fontWeight="800" fontStyle="italic" fill="#1a1f71">VISA</text>
          </svg>
        </li>
        <li>
          <svg role="img" aria-label="Mastercard" width="46" height="30" viewBox="0 0 46 30" className="rounded">
            <rect width="46" height="30" rx="4" fill="#ffffff" stroke="#d4d4d8" />
            <circle cx="18" cy="15" r="8" fill="#eb001b" />
            <circle cx="28" cy="15" r="8" fill="#f79e1b" fillOpacity="0.9" />
            <path d="M23 8.6a8 8 0 0 1 0 12.8 8 8 0 0 1 0-12.8Z" fill="#ff5f00" />
          </svg>
        </li>
        <li>
          <svg role="img" aria-label="American Express" width="46" height="30" viewBox="0 0 46 30" className="rounded">
            <rect width="46" height="30" rx="4" fill="#006fcf" />
            <text x="23" y="13" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="7" fontWeight="700" fill="#ffffff">AMERICAN</text>
            <text x="23" y="22" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="7" fontWeight="700" fill="#ffffff">EXPRESS</text>
          </svg>
        </li>
      </ul>
      <p className="mt-2 text-xs text-ivory-muted">
        Cobro en USD, renovación mensual automática.{' '}
        <Link href="/reembolsos" className="text-jade-light underline underline-offset-2">
          Política de Reembolsos y Cancelación
        </Link>
      </p>
    </div>
  );
}
