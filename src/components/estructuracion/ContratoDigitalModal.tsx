'use client'

import React, { useState } from 'react'
import { FileText, CheckCircle2, Lock, Shield, ArrowRight, ArrowLeft } from 'lucide-react'
import { GlowButton } from '@/components/ui/GlowButton'
import { GlassCard } from '@/components/ui/GlassCard'
import { PlanSeleccionado } from './PlanSelector'
import { ResumenContrato } from '@/components/landing/ResumenContrato'
import {
  ESCALA_EXITO_GENERAL,
  TEXTO_CONVERSION_EXITO,
  PLAZO_PAGO_EXITO_DIAS,
} from '@/lib/comisionExito'
import { PARRAFOS_CLAUSULA_REPLICA, TITULO_CLAUSULA_REPLICA } from '@/lib/clausulaReplica'

export interface ContratoFirmado {
  nombreFirmante: string
  documentoIdentidad: string
  emailFirmante: string
  habeasDataAceptado: boolean
  terminosAceptados: boolean
  fechaFirma: string
}

interface ContratoDigitalModalProps {
  plan: PlanSeleccionado
  onContratoFirmado: (contrato: ContratoFirmado) => void
  onBack: () => void
}

export function ContratoDigitalModal({ plan, onContratoFirmado, onBack }: ContratoDigitalModalProps) {
  const [nombreFirmante, setNombreFirmante] = useState('')
  const [documentoIdentidad, setDocumentoIdentidad] = useState('')
  const [emailFirmante, setEmailFirmante] = useState('')
  const [habeasDataAceptado, setHabeasDataAceptado] = useState(false)
  const [terminosAceptados, setTerminosAceptados] = useState(false)
  const [errorText, setErrorText] = useState('')

  const handleFirmar = () => {
    if (!nombreFirmante || !documentoIdentidad || !emailFirmante) {
      setErrorText('Por favor completa todos los campos de identificación para la firma digital.')
      return
    }
    if (!habeasDataAceptado || !terminosAceptados) {
      setErrorText('Debes aceptar la política de Habeas Data y los Términos y Condiciones contractuales.')
      return
    }

    const contrato: ContratoFirmado = {
      nombreFirmante,
      documentoIdentidad,
      emailFirmante,
      habeasDataAceptado,
      terminosAceptados,
      fechaFirma: new Date().toISOString()
    }

    onContratoFirmado(contrato)
  }

  return (
    <div className="w-full max-w-4xl mx-auto my-6 animate-in fade-in zoom-in-95 duration-500">
      <GlassCard className="p-8 md:p-12 border border-color-primary/30 bg-[#1E5A7A]/95 shadow-2xl space-y-8">
        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-color-base-200">
          <div>
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-color-primary bg-color-primary/10 px-3 py-1 rounded-full border border-color-primary/20">
              PASO 2: CONTRATO DIGITAL & ACEPTACIÓN LEGAL
            </span>
            <h2 className="text-2xl md:text-3xl font-black text-color-base-content uppercase italic mt-2">
              Contrato de Servicios de Estructuración Digital
            </h2>
            <p className="text-xs text-color-base-content/70 font-semibold mt-1">
              Plan Seleccionado: <strong className="text-color-primary">{plan.nombre}</strong> ({plan.precioTotalDisplay})
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-bold text-[#F3E7DC]/70 bg-[#153F55] px-3 py-2 rounded-xl">
            <Lock className="h-4 w-4 text-[#9BB18D]" />
            Firma Encriptada con SSL
          </div>
        </div>

        <ResumenContrato />

        {/* Visor de Contrato Legible */}
        <div className="bg-[#153F55] p-6 rounded-2xl border border-color-base-300 h-64 overflow-y-auto space-y-4 text-xs text-color-base-content/85 leading-relaxed font-sans shadow-inner">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-serving.jpg" alt="Serving Proyectos Estratégicos" className="mx-auto h-20 w-20 rounded-xl bg-white object-contain p-1" />
          <h4 className="font-extrabold text-color-base-content text-sm uppercase">
            CONTRATO DE PRESTACIÓN DE SERVICIOS TÉCNICOS Y ESTRUCTURACIÓN DIGITAL DE PROYECTOS
          </h4>

          <p>
            Entre los suscritos a saber: <strong>SERVING PROYECTOS ESTRATÉGICOS S.A.S.</strong>, NIT 901.972.451-7, en adelante EL PRESTADOR, y el usuario identificado en la firma del presente documento, en adelante EL CLIENTE, se celebra el presente contrato sujeto a las siguientes cláusulas:
          </p>

          <h5 className="font-bold text-color-base-content uppercase pt-2">CLÁUSULA PRIMERA - OBJETO:</h5>
          <p>
            EL PRESTADOR se compromete a realizar la estructuración técnica del proyecto del CLIENTE bajo metodologías estandarizadas (Marco Lógico, Ficha MGA o matriz técnica exigida por cooperantes y fondos de financiación), entregando la documentación final en un plazo máximo de <strong>cinco (5) días hábiles</strong> a partir del cumplimiento total del <strong>Day Zero</strong>.
          </p>

          <h5 className="font-bold text-color-base-content uppercase pt-2">CLÁUSULA SEGUNDA - VALOR Y FORMA DE PAGO:</h5>
          <p>
            El valor acordado para el plan seleccionado (<strong>{plan.nombre}</strong>) es de <strong>{plan.precioTotalDisplay}</strong>. El pago se realiza en dos contados iguales de <strong>{plan.pagoInicial}</strong> (IVA incluido): el primero al firmar este contrato, con el cual inicia la estructuración; y el segundo el día de la entrega del proyecto estructurado, con el cual inicia el período de búsqueda de convocatorias, postulación y radicación. Todos los valores están expresados en pesos colombianos e incluyen el IVA a la tarifa vigente, que EL PRESTADOR factura y declara conforme a la ley.
          </p>

          <h5 className="font-bold text-color-base-content uppercase pt-2">CLÁUSULA TERCERA - MESES CONTRATADOS, PRÓRROGA Y CORTESÍA:</h5>
          <p>
            Los meses contratados son un derecho de EL CLIENTE, no una obligación; puede parar cuando quiera. EL PRESTADOR se compromete a conseguirle convocatorias acordes y a ayudarle a postular a la primera; ahí termina el servicio. Solo habrá prórroga o mes de cortesía si no se consiguieron convocatorias acordes, y consiste en un (1) mes adicional de búsqueda (de 2 a 3 meses en la Estructuración Estratégica y de 3 a 4 meses en la Élite). Si se le presentaron convocatorias acordes y EL CLIENTE no quiso postular, no hay prórroga ni cortesía, sin excepciones.
          </p>

          <h5 className="font-bold text-color-base-content uppercase pt-2">CLÁUSULA CUARTA - POLÍTICA DE HABEAS DATA Y PRIVACIDAD (LEY 1581 DE 2012):</h5>
          <p>
            EL CLIENTE autoriza de manera explícita a SERVING PROYECTOS ESTRATÉGICOS S.A.S. para el tratamiento de sus datos personales, información empresarial y documentos técnicos con el único fin de ejecutar el objeto de este contrato y gestionar postulaciones a convocatorias.
          </p>

          <h5 className="font-bold text-color-base-content uppercase pt-2">CLÁUSULA QUINTA - CONDICIÓN SUSPENSIVA (DAY ZERO):</h5>
          <p>
            Las partes declaran expresamente que el término de cinco (5) días hábiles para la entrega del proyecto estructurado comenzará a contarse únicamente a partir del día hábil siguiente en que EL CLIENTE complete los tres (3) requisitos del <strong>Day Zero</strong> (Video Pitch de máx 3 min, Documento Actual del Proyecto y Formulario de 22 Preguntas).
          </p>

          <h5 className="font-bold text-color-base-content uppercase pt-2">CLÁUSULA SEXTA - COMISIÓN DE ÉXITO:</h5>
          <p>
            El valor pactado en la Cláusula Segunda corresponde únicamente al servicio de estructuración, formulación y búsqueda/encaje de convocatorias. En caso de que el proyecto sea aprobado y reciba desembolso de financiación como resultado de una postulación gestionada por EL PRESTADOR, EL CLIENTE reconocerá adicionalmente una <strong>comisión de éxito</strong> sobre el monto efectivamente desembolsado, según la siguiente escala:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            {ESCALA_EXITO_GENERAL.map((escalon) => (
              <li key={escalon.etiqueta}>
                <strong>{escalon.etiqueta}:</strong> {escalon.porcentaje}%
              </li>
            ))}
          </ul>
          <p>{TEXTO_CONVERSION_EXITO}</p>
          <p>
            La comisión será exigible y pagadera dentro de los <strong>{PLAZO_PAGO_EXITO_DIAS} días calendario</strong> siguientes a la fecha en que EL CLIENTE reciba el desembolso, o según el calendario de desembolsos propio de cada convocatoria o fondo, lo que resulte aplicable. Para postulaciones al <strong>Fondo Emprender</strong> aplica una escala distinta, detallada en los Términos y Condiciones del servicio.
          </p>

          <h5 className="font-bold text-color-base-content uppercase pt-2">
            CLÁUSULA SÉPTIMA - {TITULO_CLAUSULA_REPLICA}:
          </h5>
          {PARRAFOS_CLAUSULA_REPLICA.map((parrafo, i) => (
            <p key={i}>{parrafo}</p>
          ))}

          <h5 className="font-bold text-color-base-content uppercase pt-2">CLÁUSULA OCTAVA - NATURALEZA DE LA OBLIGACIÓN (OBLIGACIÓN DE MEDIO):</h5>
          <p>
            Las obligaciones de EL PRESTADOR bajo este contrato son de <strong>medio y no de resultado</strong>. EL PRESTADOR se obliga a estructurar el proyecto con la mayor calidad técnica, a entregarlo en el plazo pactado, a identificar y encajar convocatorias pertinentes y a preparar y radicar las postulaciones durante el período contratado, poniendo en ello toda su diligencia y capacidad profesional.
          </p>
          <p>
            EL PRESTADOR <strong>no garantiza</strong>, y nada en este contrato podrá interpretarse como promesa de, la aprobación del proyecto, su selección, su adjudicación ni el desembolso de recursos. Esas decisiones corresponden de manera exclusiva a las entidades financiadoras, que aplican sus propios criterios, cupos, calendarios y disponibilidad presupuestal, ajenos por completo al control de las partes.
          </p>
          <p>
            Ninguna manifestación verbal, publicitaria, comercial o de cualquier otra naturaleza, anterior o posterior a la firma, podrá entenderse como una promesa de obtención de financiación. La <strong>prórroga o mes de cortesía</strong> de la Cláusula Tercera es una ampliación del tiempo de servicio y no una promesa de resultado ni un derecho a devolución.
          </p>
          <p>
            En consecuencia, el hecho de que el proyecto no resulte financiado <strong>no da lugar a devolución de los honorarios</strong> pagados, por corresponder estos al trabajo efectivamente ejecutado. Los plazos y obligaciones de EL PRESTADOR se suspenderán mientras EL CLIENTE no entregue la información, los documentos o las firmas que le sean requeridos, o mientras incumpla los pagos pactados.
          </p>

          <h5 className="font-bold text-color-base-content uppercase pt-2">CLÁUSULA NOVENA - DOCUMENTOS QUE HACEN PARTE DEL CONTRATO:</h5>
          <p>
            Forman parte integral de este contrato los Términos y Condiciones del servicio publicados en la plataforma <strong>Arquitectura Digital</strong>, incluido el anexo de condiciones específicas para proyectos de Fondo Emprender. EL CLIENTE declara conocerlos y aceptarlos. En caso de discrepancia entre aquellos y el presente documento, prevalecerá lo aquí estipulado.
          </p>
        </div>

        {/* Checkboxes de Aceptación Legal & Habeas Data */}
        <div className="space-y-3 bg-[#153F55] p-5 rounded-2xl border border-color-base-200">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={habeasDataAceptado}
              onChange={e => setHabeasDataAceptado(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-color-base-300 text-color-primary focus:ring-color-primary"
            />
            <span className="text-xs font-medium text-color-base-content/90">
              Acepto explícitamente la <strong className="text-color-base-content">Política de Habeas Data (Tratamiento de Datos Personales)</strong> para la gestión de mi proyecto y búsqueda de financiamiento.
            </span>
          </label>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={terminosAceptados}
              onChange={e => setTerminosAceptados(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-color-base-300 text-color-primary focus:ring-color-primary"
            />
            <span className="text-xs font-medium text-color-base-content/90">
              He leído y acepto los <strong className="text-color-base-content">Términos, Condiciones y Cláusulas Contractuales</strong> descritos en este documento digital.
            </span>
          </label>
        </div>

        {/* Formulario de Firma Digital */}
        <div className="space-y-4">
          <h4 className="text-xs font-black uppercase tracking-wider text-color-base-content flex items-center gap-2">
            <FileText className="h-4 w-4 text-color-primary" />
            Datos del Firmante Representante
          </h4>

          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-color-base-content/80 mb-1">
                Nombre Completo o Razón Social *
              </label>
              <input
                type="text"
                placeholder="Ej: Juan Carlos Perez"
                value={nombreFirmante}
                onChange={e => setNombreFirmante(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-color-base-300 bg-[#0E2B3B] text-color-base-content placeholder:text-color-base-content/40 text-xs font-medium focus:ring-2 focus:ring-color-primary outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-color-base-content/80 mb-1">
                Cédula de Ciudadanía o NIT *
              </label>
              <input
                type="text"
                placeholder="Ej: 1.098.765.432 / 901.234.567-8"
                value={documentoIdentidad}
                onChange={e => setDocumentoIdentidad(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-color-base-300 bg-[#0E2B3B] text-color-base-content placeholder:text-color-base-content/40 text-xs font-medium focus:ring-2 focus:ring-color-primary outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-color-base-content/80 mb-1">
                Correo Electrónico Notificación *
              </label>
              <input
                type="email"
                placeholder="cliente@empresa.com"
                value={emailFirmante}
                onChange={e => setEmailFirmante(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-color-base-300 bg-[#0E2B3B] text-color-base-content placeholder:text-color-base-content/40 text-xs font-medium focus:ring-2 focus:ring-color-primary outline-none"
              />
            </div>
          </div>
        </div>

        {errorText && (
          <p className="text-xs font-bold text-[#E0917E] bg-[#C0604A]/10 p-3 rounded-xl border border-[#C0604A]/40">
            {errorText}
          </p>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-4 border-t border-color-base-200">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2 text-xs font-bold text-color-base-content/60 hover:text-color-base-content transition-colors uppercase tracking-wider"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver a Selección de Plan
          </button>

          <GlowButton
            onClick={handleFirmar}
            className="px-8 py-3 text-xs font-black tracking-widest gap-2 bg-gradient-to-r from-color-primary to-teal-500"
          >
            FIRMAR CONTRATO Y CONTINUAR A DAY ZERO
            <ArrowRight className="h-4 w-4" />
          </GlowButton>
        </div>
      </GlassCard>
    </div>
  )
}
