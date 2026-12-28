import { redirect } from 'next/navigation'

/**
 * Página del website anterior (servicios, planes, video y fichas). Desde el 28 dic 2026 el website
 * muestra solo la oferta, el mapa general y las preguntas, así que esta dirección lleva a la portada.
 * Para volver a mostrarla: devolver <LandingClient user={user} modo="financiables" />.
 */
export default function FinanciablesPage() {
  redirect('/')
}
