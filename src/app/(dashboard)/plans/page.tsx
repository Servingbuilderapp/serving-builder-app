import { redirect } from 'next/navigation'

/** Los planes se escogen y se firman en /contratar (oferta del 28 dic 2026). */
export default function PlansPage() {
  redirect('/contratar')
}
