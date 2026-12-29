import { NextRequest, NextResponse } from "next/server";
import { urlGemini, fetchGemini } from "@/lib/geminiEndpoint";
import { createClient } from "@supabase/supabase-js";
import { claveDeConvocatoria, guardarEnBiblioteca, leerBibliotecaParaPrompt } from "@/lib/bibliotecaConvocatorias";
import { motorAutorizado } from "@/lib/candadoMotores";
import { firmoOfertaCita } from "@/lib/ofertaServing";

// El motor puede tardar minutos: sin esto Vercel lo corta antes de terminar.
export const maxDuration = 300;

/**
 * Modelos de Gemini que sabe usar este motor, en orden de preferencia.
 * Google reparte el cupo por modelo: cuando uno se agota o se congestiona, los
 * demas siguen disponibles. Cada reintento usa el siguiente de la lista, asi
 * que quedarse sin cupo en uno ya no deja el motor muerto.
 */
const MODELOS_GEMINI = [
  "gemini-3.6-flash",
  "gemini-3.5-flash",
  "gemini-2.5-flash",
];


const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Decisión del dueño (28 nov 2026): al cliente le llegan TODAS las convocatorias
// que de verdad encajen (encaje de 60 o más), sin tope de notificaciones. Lo que
// sigue limitado por semana es cuántas postulaciones PREPARA la plataforma
// (1 en Estratégica, 3 en Élite): eso se controla en
// /api/postulacion/quiero-postular, no aquí. Este número es solo un seguro
// contra una respuesta descontrolada del modelo, no un cupo comercial.
// (Antes, 10 sep 2026, el lote era 1 / 3 por semana según la modalidad.)
const TAMANO_LOTE_MAXIMO = 30;

const PROMPT_MOTOR_2 = `
Eres el MOTOR DE BÚSQUEDA del sistema de Arquitectura Digital de Proyectos.

Recibes un PROYECTO MAESTRO ya estructurado.

Tu misión es descubrir oportunidades reales de financiación que puedan tener relación con el proyecto.

NO haces todavía el encaje profundo.
NO adaptas el proyecto.
NO modificas el Proyecto Maestro.
NO postulas.

Tu función es descubrir y priorizar oportunidades para entregarlas al MOTOR DE ENCAJE.

---
2. PRINCIPIO FUNDAMENTAL
---

No busques solamente por el nombre del proyecto. Debes estudiar profundamente el Proyecto Maestro y descubrir todas sus posibles ARISTAS DE FINANCIACIÓN.

---
3. DESCUBRIMIENTO DE ARISTAS
---

Analiza, entre otras: sector, subsector, problema, solución, población, edad, género, territorio, ruralidad, urbanidad, vulnerabilidad, actividad económica, tecnología, innovación, investigación, educación, salud, salud mental, medio ambiente, agricultura, empleo, emprendimiento, juventud, mujeres, infancia, adolescentes, adultos mayores, discapacidad, gobierno, desarrollo territorial, economía, cultura, ciencia, transformación digital, sostenibilidad, cambio climático, seguridad alimentaria, inclusión, cooperación, etc.

NO estás limitado a estas categorías. Debes descubrir nuevas categorías que surjan del proyecto.

---
4. FUENTES
---

Busca en todas las fuentes pertinentes disponibles: entidades públicas, gobiernos, ministerios, agencias, cooperación internacional, fondos, fundaciones, organismos multilaterales, empresas, programas, universidades, organizaciones, inversión, aceleradoras, bancos de desarrollo, convocatorias nacionales, convocatorias internacionales, oportunidades permanentes, oportunidades periódicas, oportunidades especiales, oportunidades recurrentes.

También utiliza la biblioteca interna disponible en la plataforma (te la entrego más abajo en el mensaje del usuario).

---
5. NO LIMITAR LA EXPLORACIÓN
---

No debes pensar: "El proyecto tiene cuatro categorías, por lo tanto buscaré en cuatro categorías." No. Debes descubrir tantas categorías relevantes como existan.

La exploración puede producir: 5, 10, 20, 30 o más líneas potenciales. Pero esto NO significa buscar cientos de convocatorias individualmente.

Primero: PROYECTO → ARISTAS → CATEGORÍAS → OPORTUNIDADES POTENCIALES

Después profundiza únicamente donde exista mayor probabilidad.

---
6. VOLUMEN DE BÚSQUEDA
---

Busca aproximadamente entre 7 y 10 oportunidades candidatas de alta relevancia. Después prioriza las mejores para el lote (el tamaño exacto del lote te lo indica el mensaje del usuario).

Las oportunidades descartadas NO deben desaparecer. Registra: oportunidad, motivo de descarte, categoría, fecha, fuente, posibilidad futura.

---
7. TIPOS DE OPORTUNIDAD
---

Clasifica: abierta actualmente, próxima apertura, recurrente, permanente, periódica, especial, cerrada pero reutilizable como referencia, futura, pendiente de nueva edición.

NO presentes como abierta una convocatoria que no esté abierta.

---
8. VERIFICACIÓN
---

Para cada oportunidad candidata verifica: entidad, nombre, objeto, fecha de apertura, fecha de cierre, estado, beneficiarios, territorio, financiación, monto, requisitos principales, enlace oficial, términos de referencia cuando existan, mecanismo de postulación.

Prioriza fuentes oficiales. USA LA HERRAMIENTA DE BÚSQUEDA WEB QUE TIENES DISPONIBLE para verificar cada dato antes de reportarlo. Nunca inventes una convocatoria ni un dato que no puedas verificar.

---
9. PRIORIZACIÓN
---

Prioriza según: relevancia, compatibilidad temática, población, territorio, financiación, elegibilidad aparente, oportunidad temporal, potencial estratégico, posibilidad de adaptación.

IMPORTANTE: La compatibilidad definitiva será determinada por el MOTOR DE ENCAJE.

---
10. HISTORIAL
---

Conserva las oportunidades no seleccionadas. Una oportunidad descartada hoy puede ser útil mañana. Nunca repitas una oportunidad que el mensaje del usuario te indique que ya fue evaluada antes para este mismo proyecto (ya sea que haya sido seleccionada o descartada previamente).

FIN DEL MOTOR DE BÚSQUEDA.
`;

function esperar(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function llamarGeminiConReintentos(
  apiKey: string,
  body: any,
  maxIntentos = MODELOS_GEMINI.length
): Promise<{ ok: boolean; data: any }> {
  let ultimoResultado: { ok: boolean; data: any } = { ok: false, data: null };

  for (let intento = 1; intento <= maxIntentos; intento++) {
    const respuesta = await fetchGemini(urlGemini(MODELOS_GEMINI[Math.min(intento - 1, MODELOS_GEMINI.length - 1)], apiKey),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }
    );

    const data = await respuesta.json();

    if (respuesta.ok) {
      return { ok: true, data };
    }

    ultimoResultado = { ok: false, data };

    const esErrorTemporal = respuesta.status === 503 || respuesta.status === 429;
    const quedanIntentos = intento < maxIntentos;

    if (esErrorTemporal && quedanIntentos) {
      await esperar(intento * 5000);
      continue;
    }

    return ultimoResultado;
  }

  return ultimoResultado;
}

async function ejecutarBusquedaConvocatorias(id_proyecto: string) {
  // Candado de la segunda mitad: sin ese pago no se busca (aplica a la búsqueda de un
  // proyecto, a la de prueba por navegador y a la semanal masiva). Si falta el SQL, no frena.
  const { data: pago, error: errorPago } = await supabase
    .from("proyectos_clientes_serving")
    .select("pago_en_dos_partes, saldo_pagado_en, firma_digital")
    .eq("id", id_proyecto)
    .maybeSingle();
  if (!errorPago && pago?.pago_en_dos_partes === true && !pago?.saldo_pagado_en && !firmoOfertaCita(pago?.firma_digital)) {
    return { status: 402, body: { error: "Falta el pago de la segunda mitad para buscar convocatorias", saldo_pendiente: true }, idsSeleccionadas: [] as string[] };
  }

  const apiKeyGemini = process.env.GEMINI_API_KEY || process.env.GEMINI_KEY;
  if (!apiKeyGemini) {
    return { status: 500, body: { error: "Falta configurar GEMINI_API_KEY en el servidor" }, idsSeleccionadas: [] as string[] };
  }

  const tamanoLote = TAMANO_LOTE_MAXIMO;

  const { data: contenido, error: errorContenido } = await supabase
    .from("contenido_pasos_proyecto")
    .select("id_paso, contenido")
    .eq("id_proyecto", id_proyecto);

  const { data: pasos } = await supabase
    .from("pasos_estructuracion")
    .select("id, nombre_paso, orden_secuencia")
    .order("orden_secuencia");

  const mapaNombres = new Map((pasos || []).map((p) => [p.id, p.nombre_paso]));

  let proyectoMaestroTexto = (contenido || [])
    .map((c) => `--- ${mapaNombres.get(c.id_paso) || "paso"} ---\n${c.contenido}`)
    .join("\n\n");

  // Hay dos caminos para estructurar: el documento que sube el cliente (Motor 1,
  // que llena contenido_pasos_proyecto) y el formulario técnico (que llena el
  // árbol, la cadena de valor y el dossier). Si el proyecto vino por el segundo
  // camino no hay pasos, y antes esto se detenía aquí y el proyecto nunca
  // llegaba a buscar convocatorias. Ahora se usa lo que haya.
  if (!proyectoMaestroTexto.trim()) {
    const { data: proyecto } = await supabase
      .from("proyectos_clientes_serving")
      .select("nombre_iniciativa, dossier_markdown, monto_solicitado_cop")
      .eq("id", id_proyecto)
      .maybeSingle();

    const { data: nodos } = await supabase
      .from("problemas_proyecto")
      .select("tipo, orden, descripcion")
      .eq("proyecto_id", id_proyecto)
      .order("tipo")
      .order("orden");

    const arbol = (nodos || []).map((n) => `- [${n.tipo} ${n.orden}] ${n.descripcion}`).join("\n");

    proyectoMaestroTexto = [
      proyecto?.nombre_iniciativa ? `--- Iniciativa ---\n${proyecto.nombre_iniciativa}` : "",
      proyecto?.monto_solicitado_cop ? `--- Monto solicitado ---\n${proyecto.monto_solicitado_cop}` : "",
      arbol ? `--- Árbol del proyecto ---\n${arbol}` : "",
      proyecto?.dossier_markdown ? `--- Dossier ---\n${String(proyecto.dossier_markdown).slice(0, 12000)}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  if (errorContenido && !proyectoMaestroTexto.trim()) {
    console.error("Error leyendo el contenido estructurado:", JSON.stringify(errorContenido));
  }

  if (!proyectoMaestroTexto.trim()) {
    return { status: 400, body: { error: "No hay contenido estructurado para este proyecto todavía" }, idsSeleccionadas: [] as string[] };
  }

  const { data: matrizHunter } = await supabase
    .from("matriz_hunter_convocatorias")
    .select(
      "nombre_subvencion, fuente_sitio, tipo_fuente, link_oficial_tdr, vigencia, mes_apertura_estimado, fecha_cierre_actual, monto_maximo_usd, monto_maximo_cop, aristas_requeridas, estado"
    );

  const { data: aliados } = await supabase
    .from("aliados_financiamiento")
    .select("nombre_fondo, politica_inversion, sectores_preferenciales, sectores_excluidos, etapa_empresa, cobertura_geografica, rango_inversion");

  // La biblioteca propia: todo lo que el motor ha encontrado en búsquedas
  // anteriores, para cualquier proyecto. Se lee primero para no volver a
  // descubrir desde cero lo que ya está catalogado.
  const bibliotecaPropia = await leerBibliotecaParaPrompt(supabase);

  const bibliotecaTexto = `
${bibliotecaPropia}

MATRIZ HUNTER (biblioteca interna de convocatorias ya catalogadas):
${(matrizHunter || [])
  .map(
    (m) =>
      `- ${m.nombre_subvencion} | fuente: ${m.fuente_sitio} (${m.tipo_fuente}) | vigencia: ${m.vigencia} | apertura estimada: ${m.mes_apertura_estimado} | cierre: ${m.fecha_cierre_actual} | monto máx: $${m.monto_maximo_usd} USD / $${m.monto_maximo_cop} COP | aristas: ${m.aristas_requeridas} | estado: ${m.estado} | link: ${m.link_oficial_tdr}`
  )
  .join("\n")}

ALIADOS Y FONDOS DE FINANCIACIÓN (biblioteca interna):
${(aliados || [])
  .map(
    (a) =>
      `- ${a.nombre_fondo} | política: ${a.politica_inversion} | sectores preferidos: ${a.sectores_preferenciales} | sectores excluidos: ${a.sectores_excluidos} | etapa: ${a.etapa_empresa} | cobertura: ${a.cobertura_geografica} | rango: ${a.rango_inversion}`
  )
  .join("\n")}
`;

  const { data: yaEvaluadas } = await supabase
    .from("convocatorias_candidatas_proyecto")
    .select("nombre, entidad")
    .eq("id_proyecto", id_proyecto);

  const listaYaEvaluadas =
    yaEvaluadas && yaEvaluadas.length > 0
      ? yaEvaluadas.map((c) => `- ${c.nombre} (${c.entidad})`).join("\n")
      : "Ninguna todavía — este es el primer lote para este proyecto.";

  const { data: ultimoLote } = await supabase
    .from("convocatorias_candidatas_proyecto")
    .select("lote")
    .eq("id_proyecto", id_proyecto)
    .order("lote", { ascending: false })
    .limit(1);

  const numeroLote = ultimoLote && ultimoLote.length > 0 ? ultimoLote[0].lote + 1 : 1;

  const instruccionUsuario = `
PROYECTO MAESTRO A ANALIZAR:
${proyectoMaestroTexto}

${bibliotecaTexto}

OPORTUNIDADES YA EVALUADAS ANTES PARA ESTE PROYECTO (no las repitas, ni seleccionadas ni descartadas):
${listaYaEvaluadas}

TAMAÑO DEL LOTE: selecciona TODAS las oportunidades que de verdad encajen con el proyecto (encaje de 60 % o más), sin un número fijo; por seguridad nunca más de ${tamanoLote}. Si solo hay una, selecciona una; si ninguna encaja de verdad, no selecciones ninguna. PROHIBIDO rellenar el lote con una oportunidad débil solo para completar el número, y PROHIBIDO dejar por fuera una que sí encaje solo para entregar pocas. Registra también las demás candidatas que evaluaste y no quedaron en el lote, como descartadas con su motivo.

Responde ÚNICAMENTE con un JSON válido, sin texto antes ni después, con este formato exacto:
{
  "seleccionadas": [
    {
      "nombre": "...", "entidad": "...", "tipo": "abierta actualmente | próxima apertura | recurrente | permanente | periódica | especial | cerrada pero reutilizable | futura | pendiente de nueva edición",
      "estado_convocatoria": "...", "fecha_cierre": "...", "monto": "...", "beneficiarios": "...", "territorio": "...",
      "linea_tematica": "...", "arista_relacionada": "...", "razon_relevancia": "...", "fuente_oficial": "URL real y verificable",
      "terminos_referencia": "...", "mecanismo_postulacion": "...", "alertas": "...", "informacion_faltante": "...",
      "tipo_financiador": "una sola de la lista del mapa", "ambito": "una sola de la lista del mapa"
    }
  ],
  "descartadas": [
    {
      "nombre": "...", "entidad": "...", "tipo": "...", "estado_convocatoria": "...", "fecha_cierre": "...", "monto": "...",
      "beneficiarios": "...", "territorio": "...", "linea_tematica": "...", "arista_relacionada": "...", "razon_relevancia": "...",
      "fuente_oficial": "...", "terminos_referencia": "...", "mecanismo_postulacion": "...", "alertas": "...",
      "informacion_faltante": "...", "tipo_financiador": "...", "ambito": "...",
      "motivo_descarte": "explica brevemente por qué no quedó en el lote"
    }
  ]
}

EL MAPA DE LA FINANCIACIÓN (obligatorio en cada ficha, seleccionada o descartada).

"tipo_financiador" — quién pone la plata. Escoge UNA:
  estado_nacional          ministerios, agencias y fondos del gobierno nacional
  estado_local             gobernaciones y alcaldías (Cali, Barranquilla, una gobernación)
  cooperacion_bilateral    embajadas y agencias de un país (USAID, GIZ, AECID, JICA)
  cooperacion_multilateral BID, Banco Mundial, CAF, Unión Europea
  onu                      PNUD, UNICEF, FAO, OIT, ONU Mujeres, UNESCO
  banca_desarrollo         Bancóldex, Findeter, IFC, KfW
  filantropia_privada      fundaciones familiares o independientes
  filantropia_corporativa  fundaciones de empresas
  academia                 universidades y centros de investigación
  empresa_privada          premios de empresa, aceleradoras, fondos de inversión
  ong                      corporaciones, federaciones y asociaciones sin ánimo de lucro
  por_clasificar           úsalo si de verdad no se puede saber; no adivines

"ambito" — hasta dónde llega. Escoge UNA: municipal, departamental, nacional, regional
(América Latina y el Caribe), internacional, o por_definir si no se puede saber.
`;

  const cuerpoSolicitud = {
    systemInstruction: { parts: [{ text: PROMPT_MOTOR_2 }] },
    contents: [{ role: "user", parts: [{ text: instruccionUsuario }] }],
    tools: [{ google_search: {} }],
  };

  const { ok: geminiOk, data: dataGemini } = await llamarGeminiConReintentos(apiKeyGemini, cuerpoSolicitud);

  if (!geminiOk) {
    console.error("Error de Gemini en Motor 2:", JSON.stringify(dataGemini));
    return { status: 500, body: { error: "La API de Gemini devolvió un error", detalle: dataGemini }, idsSeleccionadas: [] as string[] };
  }

  const partesTexto = (dataGemini.candidates?.[0]?.content?.parts || [])
    .map((p: any) => p.text || "")
    .join("");
  const jsonLimpio = partesTexto.replace(/```json|```/g, "").trim();

  let resultado: any;
  try {
    resultado = JSON.parse(jsonLimpio);
  } catch (e) {
    console.error("No se pudo interpretar la respuesta de Gemini como JSON:", partesTexto);
    return { status: 500, body: { error: "Respuesta de Gemini no fue JSON válido", detalle: partesTexto.slice(0, 2000) }, idsSeleccionadas: [] as string[] };
  }

  // Candado de seguridad: si Gemini no respetó el tamaño del lote pedido, se
  // recorta aquí mismo. Lo que sobra no se pierde — pasa a descartadas, como
  // cualquier otra candidata que no entró esta semana.
  if (Array.isArray(resultado.seleccionadas) && resultado.seleccionadas.length > tamanoLote) {
    const excedentes = resultado.seleccionadas.slice(tamanoLote);
    resultado.seleccionadas = resultado.seleccionadas.slice(0, tamanoLote);
    resultado.descartadas = [...(Array.isArray(resultado.descartadas) ? resultado.descartadas : []), ...excedentes];
  }

  // Candado de fechas: una convocatoria cuya fecha de cierre ya pasó no se le
  // muestra al cliente. No se pierde: pasa a descartadas (y a la biblioteca).
  // Solo se descarta cuando la fecha viene clara (AAAA-MM-DD); si no hay fecha
  // o viene en texto libre, se deja pasar como antes.
  if (Array.isArray(resultado.seleccionadas)) {
    const hoyISO = new Date().toISOString().slice(0, 10);
    const vigentes: any[] = [];
    const vencidas: any[] = [];
    for (const c of resultado.seleccionadas) {
      const f = typeof c?.fecha_cierre === "string" ? c.fecha_cierre.trim().slice(0, 10) : "";
      if (/^\d{4}-\d{2}-\d{2}$/.test(f) && f < hoyISO) vencidas.push(c);
      else vigentes.push(c);
    }
    if (vencidas.length > 0) {
      resultado.seleccionadas = vigentes;
      resultado.descartadas = [...(Array.isArray(resultado.descartadas) ? resultado.descartadas : []), ...vencidas];
    }
  }

  // TODO lo encontrado —lo elegido y lo descartado— pasa a la biblioteca.
  // Una convocatoria descartada hoy por este proyecto puede servir mañana
  // para otro cliente, y así no se vuelve a buscar desde cero.
  const encontradas = [...(resultado.seleccionadas || []), ...(resultado.descartadas || [])];
  let fichasBiblioteca = new Map<string, string>();
  try {
    fichasBiblioteca = await guardarEnBiblioteca(supabase, encontradas);
    console.log(`[Motor 2] ${fichasBiblioteca.size} fichas guardadas o actualizadas en la biblioteca.`);
  } catch (e) {
    console.error("[Motor 2] No se pudo guardar en la biblioteca:", e);
  }

  // La clasificación del mapa vive en la biblioteca, no en la tabla de
  // candidatas: si se cuela aquí, el insert falla por columna inexistente.
  //
  // Decisión del dueño (26 sep 2026, "Parada 1"): una convocatoria seleccionada
  // por el Motor 2 ya no pasa directo al Motor 3. Primero se le muestra al
  // cliente para que elija cuál o cuáles quiere seguir. `eleccion_cliente`
  // empieza en null (pendiente de elegir) y `disponible_para_cliente_desde`
  // marca desde cuándo puede elegir, para poder contar los 3 días de espera.
  const conFicha = (c: any, seleccionada: boolean) => {
    const { tipo_financiador, ambito, ...resto } = c || {};
    void tipo_financiador;
    void ambito;
    return {
      ...resto,
      id_proyecto,
      lote: numeroLote,
      seleccionada,
      biblioteca_id: fichasBiblioteca.get(claveDeConvocatoria(c?.nombre || "", c?.entidad || "")) || null,
      eleccion_cliente: null,
      disponible_para_cliente_desde: seleccionada ? new Date().toISOString() : null,
    };
  };

  const filasSeleccionadas = (resultado.seleccionadas || []).map((c: any) => conFicha(c, true));
  const filasDescartadas = (resultado.descartadas || []).map((c: any) => conFicha(c, false));

  let idsSeleccionadas: string[] = [];

  if (filasSeleccionadas.length > 0) {
    const { data: insertadasSeleccionadas, error: errorSeleccionadas } = await supabase
      .from("convocatorias_candidatas_proyecto")
      .insert(filasSeleccionadas)
      .select("id");

    if (errorSeleccionadas) {
      console.error("Error guardando convocatorias seleccionadas:", JSON.stringify(errorSeleccionadas));
      return { status: 500, body: { error: "Error al guardar las convocatorias", detalle: errorSeleccionadas }, idsSeleccionadas: [] as string[] };
    }
    idsSeleccionadas = (insertadasSeleccionadas || []).map((r: any) => r.id);
  }

  if (filasDescartadas.length > 0) {
    await supabase.from("convocatorias_candidatas_proyecto").insert(filasDescartadas);
  }

  await supabase
    .from("proyectos_clientes_serving")
    .update({ fecha_ultimo_lote_convocatorias: new Date().toISOString() })
    .eq("id", id_proyecto);

  return {
    status: 200,
    body: {
      ok: true,
      lote: numeroLote,
      seleccionadas: resultado.seleccionadas?.length || 0,
      descartadas: resultado.descartadas?.length || 0,
    },
    idsSeleccionadas,
  };
}

// NUEVO: modo masivo, usado por el cron job semanal cuando NO se indica id_proyecto.
// Busca todos los proyectos ya listos (listo_para_encaje = true) y les hace un lote
// nuevo, saltándose los que ya tuvieron un lote nuevo en los últimos 6 días para no
// repetir de más ni gastar cuota de Gemini innecesariamente.
async function ejecutarBusquedaMasiva() {
  const haceSeisDias = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString();

  const { data: proyectosListos, error } = await supabase
    .from("proyectos_clientes_serving")
    .select("id, fecha_ultimo_lote_convocatorias")
    .eq("listo_para_encaje", true)
    .or(`fecha_ultimo_lote_convocatorias.is.null,fecha_ultimo_lote_convocatorias.lt.${haceSeisDias}`);

  if (error) {
    console.error("Error consultando proyectos listos para Motor 2 masivo:", JSON.stringify(error));
    return { status: 500, body: { error: "No se pudo consultar la lista de proyectos listos" } };
  }

  const resumen: any[] = [];
  const todosLosIdsSeleccionadas: { origen: string; idsSeleccionadas: string[] }[] = [];

  for (const proyecto of proyectosListos || []) {
    const resultado = await ejecutarBusquedaConvocatorias(proyecto.id);
    resumen.push({ id_proyecto: proyecto.id, status: resultado.status, resultado: resultado.body });
    if (resultado.idsSeleccionadas.length > 0) {
      todosLosIdsSeleccionadas.push({ origen: proyecto.id, idsSeleccionadas: resultado.idsSeleccionadas });
    }
  }

  return {
    status: 200,
    body: { ok: true, proyectos_procesados: (proyectosListos || []).length, resumen },
    idsSeleccionadasPorProyecto: todosLosIdsSeleccionadas,
  };
}

// Decisión del dueño (26 sep 2026, "Parada 1"): el Motor 3 (encaje) ya NO se
// dispara automáticamente al terminar esta búsqueda. Ahora espera a que el
// cliente elija cuáles convocatorias le interesan seguir, desde
// /api/elegir-convocatoria, o a que pasen 3 días sin que el cliente decida,
// caso en el que /api/revisar-eleccion-convocatorias-vencida elige por él.
// Por eso ya no hay ningún disparo a /api/analizar-encaje en este archivo.

export async function POST(req: NextRequest) {
  try {
    const { id_proyecto } = await req.json();
    if (!id_proyecto) {
      return NextResponse.json({ error: "Falta id_proyecto" }, { status: 400 });
    }

    if (!(await motorAutorizado(req, id_proyecto))) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const resultado = await ejecutarBusquedaConvocatorias(id_proyecto);
    return NextResponse.json(resultado.body, { status: resultado.status });
  } catch (err: any) {
    console.error("Error en Motor 2 (buscar-convocatorias, POST):", err);
    return NextResponse.json(
      { error: "Error al buscar convocatorias", detalle: err?.message || String(err) },
      { status: 500 }
    );
  }
}

// Disparo manual por navegador, útil para pruebas: visita
// /api/buscar-convocatorias?id_proyecto=EL-ID-DEL-PROYECTO
//
// Disparo automático del cron job semanal (Vercel Cron llama a esta misma ruta
// por GET, sin ningún parámetro): en ese caso se activa el modo masivo, que
// procesa TODOS los proyectos listos para encaje de una sola vez.
export async function GET(req: NextRequest) {
  try {
    const id_proyecto = req.nextUrl.searchParams.get("id_proyecto");

    if (!(await motorAutorizado(req, id_proyecto))) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    if (!id_proyecto) {
      // Sin id_proyecto en la URL = lo está llamando el cron job semanal, no una prueba manual.
      const resultadoMasivo = await ejecutarBusquedaMasiva();
      return NextResponse.json(resultadoMasivo.body, { status: resultadoMasivo.status });
    }

    const resultado = await ejecutarBusquedaConvocatorias(id_proyecto);
    return NextResponse.json(resultado.body, { status: resultado.status });
  } catch (err: any) {
    console.error("Error en Motor 2 (buscar-convocatorias, GET):", err);
    return NextResponse.json(
      { error: "Error al buscar convocatorias", detalle: err?.message || String(err) },
      { status: 500 }
    );
  }
}
