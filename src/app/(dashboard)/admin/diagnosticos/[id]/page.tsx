import { SITIO_PUBLICO } from '@/lib/sitio'
import React from 'react'
import Link from 'next/link'
import { headers } from 'next/headers'
import { redirect, notFound } from 'next/navigation'
import { EnlaceClienteAdmin } from '@/components/diagnostico/EnlaceClienteAdmin'
import { BotonesAvance } from '@/components/admin/AvanceVenta'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { esEquipoServing } from '@/lib/guardiaEquipo'
import { ResultadoDiagnosticoVista } from '@/components/diagnostico/ResultadoDiagnosticoVista'
import { BUCKET_DOCUMENTOS, ENLACE_FONDO_EMPRENDER, ETIQUETAS, ETIQUETA_PASO, VERSION_CITA, carpetaDocumentos, fechaEnDias, fechaLarga, pasoGuardado, posibleFondo } from '@/lib/diagnosticoCita'
import type { DiagnosticoResultadoV2 } from '@/app/api/diagnostico-v2/route'

export const dynamic = 'force-dynamic'

/** Un diagnóstico completo: datos de quien lo hizo, lo que escribió y lo que le salió. */
export default async function AdminDiagnosticoDetallePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  if (!(await esEquipoServing())) redirect('/dashboard')

  const { id } = await params
  const { data } = await supabaseAdmin.from('diagnosticos').select('*').eq('id', id).maybeSingle()
  if (!data) notFound()

  const resultado = data.resultado_completo as DiagnosticoResultadoV2 | null
  const f = (data.datos_formulario || {}) as Record<string, string>
  const cabeceras = await headers()
  const host = cabeceras.get('x-forwarded-host') || cabeceras.get('host') || ''
  const origen = SITIO_PUBLICO
  // Diagnóstico con cita: no tiene página de resultado; tiene respuestas nuevas y documentos.
  const esCita = f.version === VERSION_CITA
  const documentos: { nombre: string; url: string }[] = []
  if (esCita && data.codigo_acceso) {
    const almacen = supabaseAdmin.storage.from(BUCKET_DOCUMENTOS)
    const carpeta = carpetaDocumentos(data.codigo_acceso)
    const { data: archivos } = await almacen.list(carpeta)
    for (const a of archivos || []) {
      const { data: firmada } = await almacen.createSignedUrl(`${carpeta}/${a.name}`, 60 * 60)
      if (firmada?.signedUrl) documentos.push({ nombre: a.name.replace(/^\d+-/, ''), url: firmada.signedUrl })
    }
  }
  const enlace = data.codigo_acceso && !esCita ? `${origen}/diagnostico/resultado/${data.codigo_acceso}` : ''

  const campos: [string, string | undefined][] = [
    ['Representante', data.nombre],
    ['Empresa / organización', data.empresa],
    ['Correo', data.email],
    ['WhatsApp', data.whatsapp],
    ['Ciudad / país', f.ciudadPais],
    ['Proyecto', data.tipo_proyecto],
    ['Beneficiarios', f.beneficiarios],
    ['Ubicación del proyecto', f.ubicacionProyecto],
    ['Problema', f.problema],
    ['Solución', f.solucion],
    ['Objetivo general', f.objetivoGeneral],
    ['Presupuesto', data.monto_objetivo],
    ['Tiempo de ejecución', f.tiempoEjecucion],
    ['Resultados esperados', f.resultadosEsperados],
    ['Sostenibilidad', f.modeloSostenibilidad],
    ['Escalabilidad', f.estrategiaEscalabilidad],
    ...(esCita ? ETIQUETAS.map(([campo, nombre]): [string, string | undefined] => [nombre, f[campo]]) : []),
    ['Mínimo que se le preguntó', f.minimo],
    ['Siguiente paso', esCita ? [ETIQUETA_PASO[pasoGuardado(f)].titulo, ETIQUETA_PASO[pasoGuardado(f)].motivo].filter(Boolean).join('. ') : undefined],
    ['Fecha para escribirle', f.seguimiento ? `${fechaLarga(f.seguimiento)}${f.seguimientoElegido ? ' (la escogió)' : ''}` : undefined],
    ['Llegó por', f.aliado],
    ['Enlace para contratar, al terminar la cita (con el bono, solo hoy)', esCita ? `${origen}/contratar?cita=${fechaEnDias(0)}` : undefined],
    ['Posible Fondo Emprender, enlace con sus condiciones', esCita && posibleFondo(f) ? `${origen}${ENLACE_FONDO_EMPRENDER}` : undefined],
  ]

  return (
    <div className="space-y-8">
      <Link href="/admin/diagnosticos" className="text-xs font-black uppercase tracking-widest text-color-primary hover:underline">
        ← Volver a diagnósticos
      </Link>

      {enlace ? (
        <EnlaceClienteAdmin enlace={enlace} correo={String(data.email || '')} />
      ) : esCita ? null : (
        <p className="rounded-2xl border border-amber-300 bg-amber-50 text-amber-900 text-xs p-4">
          Este diagnóstico no tiene enlace del cliente (es anterior a la función de enlace personal).
        </p>
      )}

      <section className="rounded-2xl border border-color-base-200 bg-white text-[#0E2B3B] p-6 space-y-3">
        <h2 className="text-sm font-black uppercase tracking-wider">Quién lo hizo y qué escribió</h2>
        <dl className="grid md:grid-cols-2 gap-x-8 gap-y-3 text-sm">
          {campos
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k}>
                <dt className="text-[11px] font-black uppercase text-[#0E2B3B]/60">{k}</dt>
                <dd className="whitespace-pre-line">{v}</dd>
              </div>
            ))}
        </dl>
        {esCita && (
          <div className="space-y-2 pt-2 text-sm">
            <p className="text-[11px] font-black uppercase text-[#0E2B3B]/60">Avance</p>
            <BotonesAvance id={id} datos={f} />
          </div>
        )}
        {esCita && (
          <div className="pt-2 text-sm">
            <p className="text-[11px] font-black uppercase text-[#0E2B3B]/60">Documentos que subió</p>
            {documentos.length === 0 ? <p>Ninguno todavía.</p> : null}
            {documentos.map((d) => (
              <a key={d.url} href={d.url} target="_blank" rel="noopener noreferrer" className="block font-bold text-color-primary hover:underline">
                {d.nombre}
              </a>
            ))}
          </div>
        )}
        {data.codigo_acceso && !esCita && (
          <p className="text-xs text-[#0E2B3B]/70 pt-2 break-all">
            Enlace del cliente (para enviárselo, abre con su correo): {enlace || `/diagnostico/resultado/${data.codigo_acceso}`}
          </p>
        )}
      </section>

      {resultado ? (
        <ResultadoDiagnosticoVista
          resultado={resultado}
          nombreProyecto={data.tipo_proyecto || ''}
          mostrarCierre={false}
        />
      ) : esCita ? null : (
        <p className="text-sm text-color-base-content/70">
          Este diagnóstico es anterior: solo se guardaron los datos de contacto y el puntaje.
        </p>
      )}
    </div>
  )
}
