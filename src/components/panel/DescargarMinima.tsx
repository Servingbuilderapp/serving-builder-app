'use client'

import { descargarComoWord, guardarComoPdf } from '@/lib/descargarDocumento'

/** El documento de la estructuración mínima: el cliente lo baja y se queda con él. */
export function DescargarMinima({ titulo, documento }: { titulo: string; documento: string }) {
  const archivo = titulo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'mi-proyecto'
  return (
    <div className="flex flex-wrap gap-3 pt-1">
      <button
        type="button"
        onClick={() => descargarComoWord(archivo, titulo, documento)}
        className="min-h-12 rounded-xl bg-[#B08D57] px-5 text-base font-extrabold text-[#0F2F40] hover:opacity-90"
      >
        Descargar en Word
      </button>
      <button
        type="button"
        onClick={() => guardarComoPdf(titulo, documento)}
        className="min-h-12 rounded-xl border border-[#F3E7DC]/50 px-5 text-base font-bold hover:bg-white/10"
      >
        Guardar en PDF
      </button>
    </div>
  )
}
