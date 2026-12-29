import { MARCAS, resumenSemanal } from '@/lib/avanceVenta'
import { fechaLarga } from '@/lib/diagnosticoCita'
import { marcarAvance } from '@/app/(dashboard)/admin/diagnosticos/acciones'

/** «Agendó», «Asistió» y «Compró». Otro clic quita la marca, por si fue un error. */
export function BotonesAvance({ id, datos }: { id: string; datos: Record<string, string> }) {
  return (
    <div className="flex flex-wrap gap-2">
      {MARCAS.map(({ clave, nombre }) => {
        const fecha = datos[clave]
        return (
          <form key={clave} action={marcarAvance}>
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="marca" value={clave} />
            <input type="hidden" name="poner" value={fecha ? 'no' : 'si'} />
            <button
              type="submit"
              aria-pressed={!!fecha}
              title={fecha ? `Marcado el ${fechaLarga(fecha)}. Otro clic lo quita.` : undefined}
              className={`min-h-10 whitespace-nowrap rounded-lg border px-3 text-xs font-bold ${
                fecha ? 'border-[#153F55] bg-[#153F55] text-white' : 'border-[#0E2B3B]/30 bg-white text-[#0E2B3B]'
              }`}
            >
              {fecha ? `✓ ${nombre}` : nombre}
            </button>
          </form>
        )
      })}
    </div>
  )
}

/** Norma del dueño (29 dic 2026): se responden antes de cambiar algo que no está vendiendo. */
const ANTES_DE_CAMBIAR = [
  '¿Lo vieron suficientes personas indicadas?',
  '¿Pagó alguien que no nos conocía?',
  '¿Cambiamos una sola cosa a la vez?',
  '¿El número mejora en cada intento?',
  '¿Podemos pagar otro intento?',
]
const DECISION = [
  ['Insiste', 'si compran desconocidos y el número sube.'],
  ['Ajusta', 'si llega la gente indicada y siempre se va en el mismo paso.'],
  ['Cambia', 'si la vio suficiente gente, ya ajustaste varias veces y nadie pagó.'],
]

/** Los cuatro números: últimos 7 días contra los 7 anteriores. */
export function ResumenSemanal({ filas, hoy }: { filas: Parameters<typeof resumenSemanal>[0]; hoy: string }) {
  const { actual: a, anterior: b } = resumenSemanal(filas, hoy)
  const deCada = (s: typeof a) => (s.asistieron ? `${s.asistentesQueCompraron} de ${s.asistieron}` : '—')

  const grupos: { nombre: string; ajuste: string; numeros: [string, string | number, string | number][] }[] = [
    {
      nombre: '1. Funnel',
      ajuste: 'El canal, el mensaje o la página',
      numeros: [
        ['Terminaron el diagnóstico', a.terminados, b.terminados],
        ['Califican para la cita', a.califican, b.califican],
      ],
    },
    {
      nombre: '2. Venta',
      ajuste: 'La conversación y el seguimiento',
      numeros: [
        ['Agendaron', a.agendaron, b.agendaron],
        ['Asistieron', a.asistieron, b.asistieron],
        ['Seguimientos hechos', a.seguimientos, b.seguimientos],
      ],
    },
    {
      nombre: '3. Oferta',
      ajuste: 'El resultado o la forma de pago',
      numeros: [
        ['Compraron', a.compraron, b.compraron],
        ['De los que asistieron, compraron', deCada(a), deCada(b)],
      ],
    },
    {
      nombre: '4. Producto',
      ajuste: 'Lo que entregamos',
      numeros: [['Lo usan y nos recomiendan', 'Aún no se mide', '']],
    },
  ]

  return (
    <section className="grid gap-6 rounded-2xl border border-color-base-200 bg-white p-5 text-[#0E2B3B] lg:grid-cols-[3fr_2fr]">
      <div>
        <h2 className="text-lg font-black">Los cuatro números</h2>
        <p className="mt-1 text-sm text-[#0E2B3B]/70">Revísalos en este orden. Si los cuatro van bien, es momento de traer más gente.</p>
        <table className="mt-3 w-full text-sm">
          <thead className="text-left text-xs text-[#0E2B3B]/70">
            <tr>
              <th className="py-2 pr-3 font-bold">Qué revisar</th>
              <th className="px-3 py-2 text-right font-bold">Últimos 7 días</th>
              <th className="py-2 pl-3 text-right font-bold">7 días anteriores</th>
            </tr>
          </thead>
          {grupos.map((g) => (
            <tbody key={g.nombre} className="border-t border-[#0E2B3B]/15">
              <tr>
                <th colSpan={3} scope="rowgroup" className="pt-3 text-left font-black">
                  {g.nombre}
                  <span className="block text-xs font-medium text-[#0E2B3B]/70">Si baja, ajusta: {g.ajuste.toLowerCase()}</span>
                </th>
              </tr>
              {g.numeros.map(([nombre, ahora, antes]) => (
                <tr key={nombre}>
                  <td className="py-1.5 pr-3 last:pb-3">{nombre}</td>
                  <td className="px-3 py-1.5 text-right font-black tabular-nums">{ahora}</td>
                  <td className="py-1.5 pl-3 text-right tabular-nums text-[#0E2B3B]/70">{antes}</td>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
      <div className="rounded-xl bg-[#FBF5EE] p-5 text-sm lg:self-start">
        <h3 className="font-black">Antes de cambiar, responde esto</h3>
        <ol className="mt-3 list-decimal space-y-2 pl-5">
          {ANTES_DE_CAMBIAR.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ol>
        <ul className="mt-4 space-y-2 border-t border-[#0E2B3B]/15 pt-4">
          {DECISION.map(([que, cuando]) => (
            <li key={que}>
              <strong>{que}</strong> {cuando}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
