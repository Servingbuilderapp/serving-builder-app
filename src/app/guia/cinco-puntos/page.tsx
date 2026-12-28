import React from 'react'
import Link from 'next/link'

export const metadata = {
  title: 'Los 5 puntos que debe tener tu proyecto antes de postular | Serving',
}

const PUNTOS = [
  {
    titulo: 'Un problema que se pueda comprobar',
    texto: 'Quien evalúa no conoce tu comunidad ni tu negocio. Di qué pasa, a quién le pasa, dónde y desde cuándo, y apóyalo en un dato que alguien más pueda revisar.',
    flojo: 'Hay mucho desempleo en la zona.',
    fuerte: 'En la vereda, 4 de cada 10 jóvenes entre 18 y 25 años no tienen trabajo, según la encuesta que hizo la Junta de Acción Comunal este año.',
    tarea: 'Escribe tu problema en tres líneas y anota de dónde sale cada dato.',
  },
  {
    titulo: 'Un objetivo que se pueda medir',
    texto: 'Un solo objetivo general, con qué vas a lograr, para cuántas personas y en cuánto tiempo. Si al final no se puede saber si se cumplió, todavía es un deseo.',
    flojo: 'Mejorar la vida de los jóvenes.',
    fuerte: 'Lograr que 50 jóvenes de la vereda terminen su formación en instalación de paneles solares en 12 meses.',
    tarea: 'Revisa que tu objetivo responda qué, para quién, cuántos y cuándo.',
  },
  {
    titulo: 'Beneficiarios con nombre y número',
    texto: 'Separa a quienes reciben el proyecto de forma directa de quienes se benefician después. Explica cómo los vas a escoger.',
    flojo: 'Toda la comunidad.',
    fuerte: '50 jóvenes de forma directa y sus 50 familias de forma indirecta. Se escogen por convocatoria abierta con la Junta.',
    tarea: 'Escribe cuántas personas son directas, cuántas indirectas y cómo llegan al proyecto.',
  },
  {
    titulo: 'Un presupuesto que cuente la misma historia',
    texto: 'Cada gasto debe servir a una actividad, y cada actividad al objetivo. Si un gasto no se puede explicar así, quien evalúa lo va a cuestionar.',
    flojo: 'Equipos y varios: $40.000.000.',
    fuerte: '10 kits de práctica para los talleres, uno por cada 5 estudiantes, con cotización.',
    tarea: 'Pon tus gastos en una tabla de tres columnas: actividad, gasto y valor cotizado.',
  },
  {
    titulo: 'Qué pasa cuando se acaba el dinero',
    texto: 'Los fondos quieren que el resultado siga vivo después de su aporte. Di quién se hace cargo, con qué ingresos y con qué aliados.',
    flojo: 'Buscaremos más recursos.',
    fuerte: 'Los egresados prestan el servicio de instalación, y una parte de cada contrato paga el siguiente grupo de formación.',
    tarea: 'Escribe quién sostiene el proyecto el año siguiente y con qué dinero.',
  },
]

/** Regalo del diagnóstico: guía corta que se lee en pantalla o se guarda en PDF desde el navegador. */
export default function GuiaCincoPuntosPage() {
  return (
    <main className="min-h-screen bg-[#FBF5EE] px-5 py-12 text-[#12394D] md:py-16 print:py-0">
      <article className="mx-auto max-w-2xl">
        <p className="font-semibold text-[#7A5A2E]">Guía de Serving</p>
        <h1 className="mt-2 text-balance text-4xl font-extrabold leading-tight tracking-tight">
          Los 5 puntos que debe tener tu proyecto antes de postular
        </h1>
        <p className="mt-5 text-lg leading-relaxed">
          Revisa tu proyecto punto por punto. En cada uno tienes un ejemplo flojo, uno fuerte y una tarea corta. Los ejemplos son inventados para que veas la diferencia.
        </p>
        {PUNTOS.map((p, i) => (
          <section key={p.titulo} className="mt-10 break-inside-avoid border-t-2 border-[#B08D57] pt-5">
            <h2 className="text-2xl font-extrabold">
              {i + 1}. {p.titulo}
            </h2>
            <p className="mt-2 text-lg leading-relaxed">{p.texto}</p>
            <dl className="mt-4 space-y-3 text-[17px]">
              <div><dt className="font-bold text-[#A3341F]">Flojo</dt><dd>{p.flojo}</dd></div>
              <div><dt className="font-bold text-[#1F6B45]">Fuerte</dt><dd>{p.fuerte}</dd></div>
              <div><dt className="font-bold">Tu tarea</dt><dd>{p.tarea}</dd></div>
            </dl>
          </section>
        ))}
        <p className="mt-12 border-t-2 border-[#B08D57] pt-5 text-lg leading-relaxed">
          Cuando tengas estos cinco puntos, vuelve a hacer tu{' '}
          <Link href="/diagnostico" className="font-bold underline underline-offset-4">diagnóstico</Link>. Aquí te esperamos.
        </p>
      </article>
    </main>
  )
}
