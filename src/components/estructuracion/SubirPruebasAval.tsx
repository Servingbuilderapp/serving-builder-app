'use client'

import React, { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { CheckCircle2, FileText, Loader2 } from 'lucide-react'
import { CARPETA_PRUEBAS } from '@/lib/pruebasAvalRuta'

interface Props {
  proyectoId: string
  correo: string
  /** Solo viene si la cuenta se acaba de crear; con ella entramos solos. */
  passwordTemporal: string | null
  titulo: string
  /** Qué documentos se aceptan, uno por línea. */
  lista: string[]
}

/**
 * Subida de las pruebas de un plan avalado (Emprendedor o Reconstruir).
 * Los archivos van a `<proyecto>/pruebas/`. Se borran cuando Serving decide.
 */
export function SubirPruebasAval({ proyectoId, correo, passwordTemporal, titulo, lista }: Props) {
  const [sesion, setSesion] = useState<'revisando' | 'lista' | 'sin-sesion'>('revisando')
  const [cargando, setCargando] = useState(false)
  const [subidos, setSubidos] = useState<string[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    let vivo = true
    ;(async () => {
      try {
        const supabase = createClient()
        const { data } = await supabase.auth.getUser()
        if (data.user) {
          if (vivo) setSesion('lista')
          return
        }
        if (passwordTemporal) {
          const { error: errorEntrada } = await supabase.auth.signInWithPassword({ email: correo, password: passwordTemporal })
          if (vivo) setSesion(errorEntrada ? 'sin-sesion' : 'lista')
          return
        }
        if (vivo) setSesion('sin-sesion')
      } catch {
        if (vivo) setSesion('sin-sesion')
      }
    })()
    return () => {
      vivo = false
    }
  }, [correo, passwordTemporal])

  const subir = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0]
    if (!archivo) return
    setCargando(true)
    setError('')
    try {
      const supabase = createClient()
      const nombreSeguro = archivo.name
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^a-zA-Z0-9._-]+/g, '_')
      const ruta = `${proyectoId}/${CARPETA_PRUEBAS}/${Date.now()}-${nombreSeguro}`
      const { error: errorSubida } = await supabase.storage.from('documentos-proyectos').upload(ruta, archivo)
      if (errorSubida) throw errorSubida
      setSubidos((prev) => [...prev, archivo.name])
    } catch (err) {
      const mensaje = (err as { message?: string } | null)?.message || ''
      setError(mensaje || 'No se pudo subir el archivo. Intenta de nuevo.')
    } finally {
      setCargando(false)
      e.target.value = ''
    }
  }

  return (
    <div className="text-left p-6 rounded-2xl bg-white border-2 border-amber-400/60 space-y-4">
      <div className="space-y-1">
        <p className="text-xs font-black uppercase tracking-widest text-amber-700">Para revisar tu solicitud</p>
        <h3 className="text-lg font-black text-[#1f1f1f]">{titulo}</h3>
        <ul className="list-disc pl-5 space-y-1">
          {lista.map((linea) => (
            <li key={linea} className="text-sm text-[#1f1f1f]/80">{linea}</li>
          ))}
        </ul>
        <p className="text-xs text-[#1f1f1f]/60 pt-1">
          Usamos tus documentos solo para decidir esta solicitud. Cuando decidimos, los borramos de nuestros
          archivos y solo guardamos el registro de la decisión.
        </p>
      </div>

      {subidos.map((nombre) => (
        <div key={nombre} className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-300">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          <span className="text-sm font-bold text-emerald-800">Recibimos: {nombre}</span>
        </div>
      ))}

      {sesion === 'sin-sesion' ? (
        <p className="text-sm text-[#1f1f1f]">
          Para subir tus documentos, primero{' '}
          <a href="/login" className="text-color-primary underline font-bold">inicia sesión</a>{' '}
          con tu cuenta y los subes desde tu panel.
        </p>
      ) : (
        <label className="flex items-center gap-3 p-4 rounded-xl border-2 border-dashed border-amber-400/70 bg-amber-50 cursor-pointer hover:bg-amber-100 transition-colors">
          {cargando || sesion === 'revisando' ? (
            <Loader2 className="h-5 w-5 animate-spin text-amber-700" />
          ) : (
            <FileText className="h-5 w-5 text-amber-700" />
          )}
          <span className="text-sm font-bold text-[#1f1f1f]">
            {cargando ? 'Subiendo...' : subidos.length ? 'Subir otro documento (PDF, Word o foto)' : 'Haz clic para subir un documento (PDF, Word o foto)'}
          </span>
          <input
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={subir}
            disabled={cargando || sesion !== 'lista'}
            className="hidden"
          />
        </label>
      )}
      {error && <p className="text-xs text-red-600 font-bold">{error}</p>}
    </div>
  )
}
