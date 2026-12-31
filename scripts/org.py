"""Las cuentas y los controles de la organización. Los agentes leen y redactan; los números y los permisos salen de aquí.

Uso (desde la carpeta del proyecto):
  python scripts/org.py estado            cómo está la empresa hoy
  python scripts/org.py revisar ARCHIVO   un borrador de bandeja/ antes de mostrárselo a la persona
  python scripts/org.py lectura GUION     si cada texto de un video alcanza a leerse (guion.csv: texto,inicio,fin)
  python scripts/org.py cuenta "950/(345-90*2.5)"   una operación
  python scripts/org.py lista | nueva | cambia | quita | csv | exportar   los datos de la empresa (ver scripts/datos.py)
  python scripts/org.py buscar "texto" --en CARPETA   en los archivos, sin pasar por las claves (ver scripts/buscar.py)
  python scripts/org.py guardar | reponer                            el historial (ver scripts/copia.py)
  python scripts/org.py probar            pruebas de este archivo

Para empezar:
  python scripts/org.py empezar           crea los archivos de tu empresa que falten, desde plantillas/. No pisa nada
  python scripts/org.py ejemplo           llena todo con una empresa inventada, para mirar la app con datos
  python scripts/org.py ejemplo quitar    borra ese ejemplo y te deja en blanco

Lo que usa la app:
  python scripts/org.py aprendido                lo que cada agente tiene que recordar, en JSON
  python scripts/org.py todo                     lo que muestra la app, en JSON
  python scripts/org.py enviado ARCHIVO          Dirección ya lo envió: lo archiva y pone al día el embudo
  python scripts/org.py descartar ARCHIVO        lo saca de la bandeja sin borrarlo
  python scripts/org.py restaurar ARCHIVO        lo devuelve a la bandeja
  python scripts/org.py firmar ARCHIVO NOMBRE TELEFONO LINKEDIN   guarda la firma y la pone en el borrador
"""
from __future__ import annotations

import ast
import csv
import json
import operator
import re
import sys
from collections import Counter
from datetime import date, datetime, timedelta
from pathlib import Path

import buscar
import copia
import datos as base
import privado

RAIZ = Path(__file__).resolve().parent.parent
CERRADAS = {"perdido", "no_contactar"}
PROMESAS = r"garantiza\w*|cero errores|sin errores|100 ?%|nunca más"


# Señales de texto hecho por IA, de empresa/voz.md. Las fuertes se avisan siempre; las sueltas, solo si se juntan.
IA_FUERTE = {
    "un final en gerundio que no dice nada": r", (?:garantizando|permitiendo|asegurando|reforzando|destacando|optimizando|generando|brindando|potenciando|contribuyendo|facilitando|logrando|fomentando|impulsando)\b[^.\n]*",
    "“no es solo X, es Y”": r"\bno (?:es|se trata) (?:solo|sólo|solamente|únicamente|simplemente)\b[^.\n]*|\bmás que un[ao]? [^.,\n]+, (?:es )?un[ao]?\b",
    "una frase hecha": r"en un mundo (?:donde|cada vez)|hoy más que nunca|marca un antes y un después|(?:juega|desempeña) un papel|al final del día|la lección es clara|en resumen\b|en conclusión|espero que (?:este mensaje|este correo|se encuentre|estés|esté) ?[^.\n]*bien|no dud[ea]s? en|quedo atent[oa]",
    "una autoridad sin nombre": r"los expertos (?:coinciden|señalan|afirman)|diversos estudios|cada vez más (?:empresas|clientes)",
    "restos de una conversación con el asistente": r"aquí tienes|por supuesto[,!]|¿quieres que",
    "marcas de formato": r"\*\*|^#+ |(?<= )—(?= )|(?m:^\s*[\U0001F300-\U0001FAFF\u2600-\u27BF])",
}
# Los correos van cercanos: estas fórmulas suenan a oficio.
RIGIDO = r"\bestimad[oa]s?\b|me dirijo a usted|me es grato|por (?:medio|intermedio) de la presente|sin otro particular|a su (?:entera )?disposición|saludos cordiales|cordialmente|atentamente"
IA_SUELTA = r"\b(?:clave|crucial|fundamental|integral|robust[oa]s?|potenciar|optimizar|agilizar|garantizar|impulsar|fomentar|transformar|empoderar|ecosistema|sinergias?|soluciones|a medida|de vanguardia|eficiente(?:mente)?|valios[oa]s?|asimismo|se posiciona|cuenta con|es importante (?:tener|señalar|destacar|mencionar)|cabe (?:destacar|señalar|precisar|mencionar))\b"


def suena_a_ia(texto: str) -> list[str]:
    """Qué cambiar para que suene a persona, con la frase exacta."""
    e = [f"Suena a IA, {que}: “{' '.join(m[0].split())[:80]}”." for que, r in IA_FUERTE.items() if (m := re.search(r, texto, re.I | re.M)) and m[0].strip()]
    sueltas = sorted({x.lower() for x in re.findall(IA_SUELTA, texto, re.I)})
    if len(sueltas) >= 2:
        e.append(f"Suena a IA, muchas palabras de folleto juntas: {', '.join(sueltas)}.")
    return e


def empresa(raiz: Path = RAIZ) -> dict:
    """Lo que la app necesita saber de la empresa sin leer un texto: nombre, moneda, precios e impuesto. De empresa/empresa.json."""
    p = raiz / "empresa/empresa.json"
    return {"nombre": "Mi empresa", "moneda": "$", "precios": [], "impuesto": 0, "palabras": "", **(json.loads(p.read_text(encoding="utf-8")) if p.exists() else {})}


def fecha(t: str) -> date | None:
    try:
        return date.fromisoformat(t)
    except ValueError:
        return None


def estado(raiz: Path = RAIZ, hoy: date | None = None) -> str:
    hoy = hoy or date.today()
    s, mon = [f"# Estado al {hoy.isoformat()}"], empresa(raiz)["moneda"]

    emb = base.leer("clientes", raiz)
    n = Counter(x["etapa"] for x in emb)
    s += ["", "## Ventas", ", ".join(f"{e.replace('_', ' ')}: {n[e]}" for e in base.ETAPAS if n[e]) or "Sin empresas registradas."]
    activos = [x for x in emb if x["etapa"] not in CERRADAS]
    for x in sorted((x for x in activos if (f := fecha(x["fecha_proximo"])) and f <= hoy), key=lambda x: x["fecha_proximo"]):
        dias = (hoy - fecha(x["fecha_proximo"])).days
        s.append(f"- Toca hoy: {x['empresa']}, {x['proximo_paso']}" + (f" (atrasado {dias} días)" if dias else ""))
    for x in activos:
        if x["etapa"] not in ("por_investigar", "por_escribir") and not fecha(x["fecha_proximo"]):
            s.append(f"- Sin próximo paso con fecha: {x['empresa']} ({x['etapa']})")

    s += ["", "## Plan", *plan(raiz, hoy)]
    s += ["", "## Ritmo", *[f"- {x['que']}: {x['van']} de {x['meta']} esta semana" + (f", {x['listas']} más con fecha" if x["listas"] else "") for x in ritmo(raiz, hoy)], *huecos(raiz, hoy)]

    s += ["", "## Dinero"]
    caja = base.leer("caja", raiz)
    if not caja:
        s.append("Sin movimientos registrados: no se puede calcular el saldo ni cuánto dura.")
    else:
        monto = lambda x: x["monto"] * (1 if x["tipo"] == "ingreso" else -1)  # noqa: E731
        saldo = sum(map(monto, caja))
        mes = [x for x in caja if x["fecha"][:7] == hoy.isoformat()[:7]]
        entra, sale = (sum(x["monto"] for x in mes if x["tipo"] == t) for t in ("ingreso", "gasto"))
        s.append(f"Saldo {mon} {saldo:,.2f}. Este mes entró {mon} {entra:,.2f} y salió {mon} {sale:,.2f}.")
        cerrados = sorted({x["fecha"][:7] for x in caja if x["fecha"][:7] < hoy.isoformat()[:7]})[-3:]
        if cerrados:
            neto = -sum(monto(x) for x in caja if x["fecha"][:7] in cerrados and x["concepto"].lower() != "aporte") / len(cerrados)
            s.append(f"Gasto neto promedio de {len(cerrados)} mes(es) cerrado(s): {mon} {neto:,.2f}. " + (f"Alcanza para {saldo / neto:.1f} meses." if neto > 0 and saldo > 0 else ""))
    s += [f"- Vence el {x['vence']}: {x['concepto']}, {mon} {x['monto']:,.2f}" for x in base.leer("por_pagar", raiz) if not x["pagado"] and (f := fecha(x["vence"])) and (f - hoy).days <= 14]

    s += ["", "## Experimentos de growth"]
    exp = base.leer("experimentos", raiz)
    abiertos = [x for x in exp if not x["resultado"]]
    s.append(f"{len(abiertos)} en curso, {len(exp) - len(abiertos)} con resultado.")
    s += [f"- Toca medir: {x['id']}, {x['hipotesis']}" for x in abiertos if (f := fecha(x["medir_el"])) and f <= hoy]

    s += ["", "## Pedidos del producto"]
    ped = [x for x in base.leer("pedidos", raiz) if x["estado"] not in ("hecho", "descartado")]
    s += [f"- {t}: {c} vez/veces" for t, c in Counter(x["tema"] or x["pedido"] for x in ped).most_common(5)] or ["Sin pedidos abiertos."]

    s += ["", "## Bandeja: esperan tu decisión"]
    pend = sorted((raiz / "bandeja").glob("*.md"))
    s += [f"- {p.name} (hace {(hoy - datetime.fromtimestamp(p.stat().st_mtime).date()).days} días)" for p in pend] or ["Nada pendiente."]
    return "\n".join(s)


RITMO = {"publicacion": "Publicaciones", "video": "Videos", "escritas": "Clientes a los que se les escribió", "conversaciones": "Conversaciones"}


def metas_semana(raiz: Path) -> dict:
    """Cuánto queremos hacer cada semana, de empresa/ritmo.json. Lo decide Dirección."""
    p = raiz / "empresa/ritmo.json"
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}


def ritmo(raiz: Path = RAIZ, hoy: date | None = None) -> list[dict]:
    """Cómo va la semana, de lunes a domingo, contra lo que nos propusimos."""
    hoy = hoy or date.today()
    lunes = hoy - timedelta(days=hoy.weekday())
    esta = lambda f: lunes.isoformat() <= f <= (lunes + timedelta(days=6)).isoformat()  # noqa: E731
    piezas, hechos = base.leer("contenido", raiz), [x for x in base.leer("actividad", raiz) if esta(x["fecha"])]
    con = lambda *tipos: len({x["cliente"] for x in hechos if x["tipo"] in tipos})  # noqa: E731
    van = {"escritas": con("correo", "mensaje"), "conversaciones": con("respuesta", "llamada", "reunion"), **{f: sum(x["formato"] == f and x["estado"] == "publicado" and esta(x["publicado"]) for x in piezas) for f in base.PIEZAS}}
    listas = {f: sum(x["formato"] == f and x["estado"] == "en_plan" and esta(x["fecha"]) for x in piezas) for f in base.PIEZAS}
    return [{"que": RITMO[k], "van": van[k], "meta": n, "listas": listas.get(k, 0)} for k, n in metas_semana(raiz).items() if k in RITMO]


def huecos(raiz: Path, hoy: date) -> list[str]:
    """Lo que falta poner en el calendario de las dos semanas que vienen."""
    s, piezas = [], [x for x in base.leer("contenido", raiz) if x["estado"] in ("en_plan", "publicado")]
    for n in (1, 2):
        lunes = hoy + timedelta(days=7 * n - hoy.weekday())
        fin = lunes + timedelta(days=6)
        hay = Counter(x["formato"] for x in piezas if lunes.isoformat() <= x["fecha"] <= fin.isoformat())
        falta = [f"{meta - hay[k]} {RITMO[k].lower()}" for k, meta in metas_semana(raiz).items() if k in base.PIEZAS and hay[k] < meta]
        s += [f"- Semana del {lunes.isoformat()}, faltan en el calendario: {' y '.join(falta)}"] if falta else []
    return s


def plan(raiz: Path, hoy: date) -> list[str]:
    """Las tareas abiertas que ya tocan."""
    abiertas = [t for t in base.leer("tareas", raiz) if t["estado"] != "hecho"]
    toca = [t for t in abiertas if t["inicio"] <= hoy.isoformat()]
    return [f"{len(abiertas)} abiertas, {len(toca)} ya tocan."] + [f"- {t['id']}. {t['tarea']} ({t['para']}, {t['estado'].replace('_', ' ')}" + (f", atrasada desde {t['fin']})" if t["fin"] < hoy.isoformat() else ")") for t in toca]


def partes(t: str) -> tuple[dict, str]:
    m = re.match(r"---\r?\n(.*?)\r?\n---\r?\n?(.*)", t, re.S)
    if not m:
        return {}, t
    return {k.strip(): v.strip().strip('"') for k, _, v in (x.partition(":") for x in m[1].splitlines()) if k.strip()}, m[2]


def precios(e: dict) -> set[float]:
    """Todo monto que la empresa puede decir sin preguntar: los precios de empresa.json, con y sin impuesto."""
    base = {float(x) for x in e["precios"]}
    return base | {round(x * (1 + e["impuesto"] / 100), 2) for x in base}


def numeros(t: str) -> set[float]:
    """Las cifras de un texto. “1 890”, “1,890.00” y “1890” son la misma."""
    return {float(re.sub(r"[ ,](?=\d{3}(?!\d))", "", x).replace(",", ".")) for x in re.findall(r"\d{1,3}(?:[ ,]\d{3})+(?:\.\d+)?|\d+(?:[.,]\d+)?", t)}


def revisar(ruta: Path, raiz: Path = RAIZ) -> list[str]:
    datos, cuerpo = partes(ruta.read_text(encoding="utf-8-sig"))
    tipo, todo = datos.get("tipo", ""), f"{datos.get('asunto', '')}\n{cuerpo}"
    e = []
    if tipo not in ("correo", "correo_frio", "mensaje", "publicacion", "propuesta", "soporte"):
        e.append("Falta “tipo” en la cabecera: correo, correo_frio, mensaje, publicacion, propuesta o soporte.")
    if tipo != "publicacion" and not datos.get("para"):
        e.append("Falta “para”: a quién va.")
    if m := re.findall(r"[·→]", todo):
        e.append(f"Lleva símbolos como separador ({' '.join(sorted(set(m)))}): escribe la frase.")
    if re.search("[\u00ab\u00bb]", todo):
        e.append("Lleva comillas angulares: van arriba, “así”.")
    if m := re.findall(r"\[[^\]\n]{2,60}\](?!\()", todo):
        e.append(f"Quedaron espacios sin llenar: {', '.join(sorted(set(m)))}")
    e += suena_a_ia(todo)
    if tipo in ("correo", "correo_frio", "mensaje", "soporte"):
        if m := re.search(RIGIDO, todo, re.I):
            e.append(f"Suena a carta formal: “{m[0]}”. Escríbelo como se lo dirías en persona.")
        if tipo != "soporte" and re.match(r"(?:re|rv|fwd?) ?:", datos.get("asunto", ""), re.I):
            e.append("El asunto finge ser una respuesta: quita el “Re:”.")
    if m := re.search(PROMESAS, todo, re.I):
        e.append(f"Promete algo que no podemos cumplir: “{m[0]}”.")
    if tipo in ("publicacion", "correo_frio") and (m := [x["id_fiscal"] for x in base.leer("clientes", raiz) if x["id_fiscal"] and x["id_fiscal"] in todo]):
        e.append(f"Muestra la identificación fiscal de un cliente: {', '.join(m)}")
    # Una cifra vale si es un precio nuestro o si la fuente la dice. Tener “fuentes” sin esa cifra no basta.
    nuestra = empresa(raiz)
    mon, validos, dichos = nuestra["moneda"], precios(nuestra), numeros(datos.get("fuentes", ""))
    if raros := [x for x in re.findall(rf"{re.escape(mon)} ?(\d[\d ,.]*\d|\d)", todo) if not numeros(x) <= validos | dichos]:
        e.append(f"Montos que no están en tus precios ni en “fuentes”: {', '.join(f'{mon} {x}' for x in raros)}")
    if raros := [x for x in re.findall(r"(\d+(?:[.,]\d+)?) ?(?:%|por ciento)", todo) if not numeros(x) <= dichos]:
        e.append(f"Da un porcentaje que “fuentes” no menciona: {', '.join(raros)} %. Escribe ahí de dónde sale, con la cifra.")
    previos = [x for x in base.leer("clientes", raiz) if datos.get("empresa") and x["empresa"].lower() == datos["empresa"].lower()]
    if any(x["etapa"] == "no_contactar" for x in previos):
        e.append("Esa empresa pidió que no le escribamos.")
    if tipo == "correo_frio":
        if not previos:
            e.append("La empresa no está en la lista de clientes o falta “empresa” en la cabecera.")
        if any(x["ultimo_contacto"] for x in previos):
            e.append("Ya se le escribió y no pidió más: en frío va un solo correo.")
        if not datos.get("asunto"):
            e.append("Falta el asunto: algo que dé ganas de abrirlo.")
        if len(re.findall(r"[\w.+-]+@[\w-]+\.[\w.]+", datos.get("para", ""))) != 1:
            e.append("En frío va a una sola dirección, nunca en lote.")
        if (n := len(re.split(r"\n\s*(?:Saludos|Un abrazo|Gracias)[^\n]{0,12}\n", cuerpo)[0].split())) > 120:
            e.append(f"Muy largo para un primer correo: {n} palabras antes del cierre, máximo 120.")
        firma = remitente(raiz)
        faltan = [k for k in FIRMA if not firma.get(k)]
        if faltan:
            e.append(f"Falta tu firma con nombre, teléfono y LinkedIn (empresa/remitente.json no tiene {', '.join(faltan)}).")
        elif bloque_firma(firma, nuestra["nombre"]) not in cuerpo:
            e.append(f"Falta la firma. Va así, al final, después de “Saludos,”:\n{bloque_firma(firma, nuestra['nombre'])}")
    return e


def lectura(ruta: Path) -> list[str]:
    """Cada texto quieto: 0,3 s por palabra más 1 s, y nunca menos de 2 s."""
    with ruta.open(encoding="utf-8-sig", newline="") as f:
        g = [(x["texto"], float(x["fin"]) - float(x["inicio"])) for x in csv.DictReader(f)]
    return [f"“{t}” dura {d:.1f} s y necesita {m:.1f} s" for t, d in g if d + 1e-6 < (m := max(2, 0.3 * len(t.split()) + 1))]


OPERACIONES = {ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul, ast.Div: operator.truediv, ast.USub: operator.neg}


def cuenta(texto: str) -> float:
    """Suma, resta, multiplica y divide. Nada más: no ejecuta código."""
    def v(n: ast.AST) -> float:
        if isinstance(n, ast.Constant) and isinstance(n.value, (int, float)):
            return n.value
        if isinstance(n, ast.BinOp) and type(n.op) in OPERACIONES:
            return OPERACIONES[type(n.op)](v(n.left), v(n.right))
        if isinstance(n, ast.UnaryOp) and type(n.op) in OPERACIONES:
            return OPERACIONES[type(n.op)](v(n.operand))
        raise ValueError("Solo números y las operaciones + - * / ( )")
    return v(ast.parse(texto, mode="eval").body)


def mover(nombre: str, de: str, a: str, raiz: Path) -> Path:
    """Mueve un borrador entre carpetas de la bandeja sin pisar otro. Solo acepta un nombre, nunca una ruta."""
    if Path(nombre).name != nombre or not nombre.endswith(".md"):
        raise ValueError("Ese nombre de archivo no vale.")
    origen, destino = raiz / de / nombre, raiz / a / nombre
    if not origen.is_file():
        raise ValueError("Ese borrador ya no está ahí.")
    destino.parent.mkdir(exist_ok=True)
    n = 2
    while destino.exists():
        destino, n = destino.with_name(f"{Path(nombre).stem}-{n}.md"), n + 1
    return origen.rename(destino)


def _nuevas(c, raiz: Path, hacer) -> list[str]:
    """Lo que se anotó en `actividad` al hacer algo, para poder deshacerlo."""
    antes = {x["id"] for x in base.leer("actividad", raiz, c)}
    hacer()
    return [x["id"] for x in base.leer("actividad", raiz, c) if x["id"] not in antes]


def enviado(nombre: str, raiz: Path = RAIZ, hoy: date | None = None) -> None:
    """Lo archiva y pone al día al cliente. Las dos cosas o ninguna: si no se puede mover, el cliente queda como estaba."""
    hoy = hoy or date.today()
    p = raiz / "bandeja" / Path(nombre).name
    datos = partes(p.read_text(encoding="utf-8-sig"))[0] if p.is_file() else {}
    with base.abrir(raiz, escribe=True) as c:
        suya = [x for x in base.leer("clientes", raiz, c) if datos.get("empresa") and x["empresa"].lower() == datos["empresa"].lower()]
        if suya and datos.get("tipo") in ("correo", "correo_frio", "mensaje", "propuesta"):
            x, frio = suya[0], datos["tipo"] == "correo_frio"
            def anotar() -> None:
                base.cambia("clientes", x["id"], {
                    "ultimo_contacto": hoy.isoformat(), "etapa": "contactado" if x["etapa"] in ("por_investigar", "por_escribir") else x["etapa"],
                    "proximo_paso": "Ver si respondió; si no, no insistir" if frio else "Ver si respondió", "fecha_proximo": (hoy + timedelta(days=14 if frio else 5)).isoformat()}, raiz, hoy, c)
                base.nueva("actividad", {"que": f"Le escribiste: {datos.get('asunto') or 'un mensaje'}", "cliente": x["id"], "fecha": hoy.isoformat(), "tipo": "mensaje" if datos["tipo"] == "mensaje" else "correo"}, raiz, hoy, c)
            nuevas = _nuevas(c, raiz, anotar)
            mover(nombre, "bandeja", "bandeja/enviado", raiz).with_suffix(".antes").write_text(json.dumps({**x, "actividad": nuevas}, ensure_ascii=False), encoding="utf-8")
        else:
            if pieza := _suya(datos, raiz, c):
                base.cambia("contenido", pieza, {"estado": "publicado", "publicado": hoy.isoformat()}, raiz, hoy, c)
            mover(nombre, "bandeja", "bandeja/enviado", raiz)


def _suya(datos: dict, raiz: Path, c) -> str:
    """La pieza del calendario a la que pertenece un borrador, o nada."""
    return next((x["id"] for x in base.leer("contenido", raiz, c) if x["id"] == datos.get("pieza")), "")


def descartar(nombre: str, raiz: Path = RAIZ) -> None:
    """Lo saca de la bandeja y lo deja anotado: que Dirección no lo quiera también enseña."""
    p = raiz / "bandeja" / Path(nombre).name
    datos, cuerpo = partes(p.read_text(encoding="utf-8-sig")) if p.is_file() else ({}, "")
    mover(nombre, "bandeja", "bandeja/descartado", raiz)
    base.nueva("correcciones", {"que": f"Descartó “{datos.get('asunto') or nombre}”. Empezaba: “{' '.join(cuerpo.split())[:300]}”", "tipo": "descarto", "archivo": nombre}, raiz)


def restaurar(nombre: str, raiz: Path = RAIZ) -> None:
    """Devuelve a la bandeja algo descartado o enviado. Si se había marcado como enviado, la empresa vuelve a como estaba."""
    enviado_antes = (raiz / "bandeja/enviado" / Path(nombre).name).is_file()
    mover(nombre, "bandeja/enviado" if enviado_antes else "bandeja/descartado", "bandeja", raiz)
    with base.abrir(raiz, escribe=True) as c:
        c.execute("DELETE FROM correcciones WHERE archivo = ? AND tipo = 'descarto' AND leida = 'no'", [nombre])
    antes = (raiz / "bandeja/enviado" / nombre).with_suffix(".antes")
    if enviado_antes and antes.is_file():
        fila = json.loads(antes.read_text(encoding="utf-8"))
        nuevas, ide = fila.pop("actividad", []), fila.pop("id")
        with base.abrir(raiz, escribe=True) as c:
            nuevas += _nuevas(c, raiz, lambda: base.cambia("clientes", ide, fila, raiz, None, c))
            c.executemany("DELETE FROM actividad WHERE id = ?", [(n,) for n in nuevas])
        antes.unlink()
    elif enviado_antes:
        with base.abrir(raiz, escribe=True) as c:
            if pieza := _suya(partes((raiz / "bandeja" / nombre).read_text(encoding="utf-8-sig"))[0], raiz, c):
                base.cambia("contenido", pieza, {"estado": "en_plan", "publicado": ""}, raiz, None, c)


FIRMA = ("nombre", "telefono", "linkedin")


def bloque_firma(firma: dict, nombre: str) -> str:
    """El nombre es un enlace: la app lo copia listo para pegar en un correo."""
    return f"[{firma['nombre']} | LinkedIn]({firma['linkedin']})\n{nombre}\n{firma['telefono']}"


def remitente(raiz: Path = RAIZ) -> dict:
    p = raiz / "empresa" / "remitente.json"
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}


def firmar(nombre: str, *valores: str, raiz: Path = RAIZ) -> None:
    """Guarda la firma y la pone al final del borrador."""
    firma = dict(zip(FIRMA, (" ".join(v.split()) for v in valores), strict=True))
    if not all(firma.values()) or len(re.sub(r"\D", "", firma["telefono"])) < 7 or not re.fullmatch(r"https://([a-z]+\.)?linkedin\.com/in/[\w%-]+/?", firma["linkedin"]) or re.search(r"[\[\]]", firma["nombre"]):
        raise ValueError("Escribe tu nombre, un teléfono y el enlace de tu LinkedIn, que empieza con https://www.linkedin.com/in/")
    p = raiz / "bandeja" / Path(nombre).name
    if not p.is_file():
        raise ValueError("Ese borrador ya no está en la bandeja.")
    (raiz / "empresa/remitente.json").write_text(json.dumps(firma, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    t = p.read_text(encoding="utf-8-sig").rstrip()
    # Lo que el agente dejó como cierre se cambia por la firma completa.
    cuerpo = re.split(r"\n\s*(?:Saludos cordiales|Atentamente|Saludos|Un abrazo|Gracias),?[ \t]*\n?(?=[^\n]*(?:\n[^\n]*){0,6}$)", t)[0].rstrip()
    p.write_text(f"{cuerpo}\n\nSaludos,\n\n{bloque_firma(firma, empresa(raiz)['nombre'])}\n", encoding="utf-8", newline="\n")


def meta(raiz: Path = RAIZ) -> str:
    """La frase de “El número de ahora” en empresa/metas.md."""
    p = raiz / "empresa/metas.md"
    m = re.search(r"## El número de ahora\s+(.+)", p.read_text(encoding="utf-8")) if p.exists() else None
    return m[1].replace("**", "").strip() if m else ""


# ── empezar y el ejemplo ──────────────────────────────────────────────
PLANTILLAS = RAIZ / "plantillas"
MARCA = ".ejemplo"  # qué archivos y filas trajo el ejemplo, para poder quitar solo eso
FALTA = "(por completar)"


def _plantilla(cual: str, raiz: Path, hoy: date, pisa=lambda _: False) -> list[str]:
    """Copia plantillas/<cual> a la carpeta. {hoy}, {hoy+3} y {hoy-2} se cambian por la fecha, también en los nombres. Devuelve lo que escribió."""
    poner = lambda t: re.sub(r"\{hoy([+-]\d+)?\}", lambda m: (hoy + timedelta(days=int(m[1] or 0))).isoformat(), t)  # noqa: E731
    hechos = []
    for p in sorted((PLANTILLAS / cual).rglob("*")):
        ruta = poner(p.relative_to(PLANTILLAS / cual).as_posix())
        if not p.is_file() or ruta == "datos.json" or ((raiz / ruta).exists() and not pisa(ruta)):
            continue
        (raiz / ruta).parent.mkdir(parents=True, exist_ok=True)
        (raiz / ruta).write_text(poner(p.read_text(encoding="utf-8")), encoding="utf-8", newline="\n")
        hechos.append(ruta)
    return hechos


def empezar(raiz: Path = RAIZ, hoy: date | None = None) -> list[str]:
    """Crea lo que falte para trabajar. Lo que ya existe no se toca."""
    return _plantilla("vacia", raiz, hoy or date.today())


def presentada(raiz: Path = RAIZ) -> bool:
    """Si ya se contó qué hace la empresa: hasta entonces los agentes no tienen de qué hablar."""
    p = raiz / "empresa/negocio.md"
    return p.exists() and not any(x.startswith(FALTA) for x in p.read_text(encoding="utf-8").splitlines())


def ejemplo(raiz: Path = RAIZ, hoy: date | None = None) -> None:
    """Llena la app con una empresa inventada. Solo si todavía no hay nada tuyo."""
    hoy = hoy or date.today()
    if (raiz / MARCA).exists():
        raise ValueError("El ejemplo ya está puesto. Para quitarlo: python scripts/org.py ejemplo quitar")
    if presentada(raiz) or any(base.leer(t, raiz) for t in base.TABLAS):
        raise ValueError("Ya hay datos tuyos aquí: el ejemplo solo se pone en una carpeta recién instalada.")
    datos = re.sub(r"\{hoy([+-]\d+)?\}", lambda m: (hoy + timedelta(days=int(m[1] or 0))).isoformat(), (PLANTILLAS / "ejemplo/datos.json").read_text(encoding="utf-8"))
    with base.abrir(raiz, escribe=True) as c:
        for tabla, filas in json.loads(datos).items():
            for x in filas:
                base.nueva(tabla, x, raiz, hoy, c)
        ids = {t: [x["id"] for x in base.leer(t, raiz, c)] for t in base.TABLAS}
    archivos = _plantilla("ejemplo", raiz, hoy, pisa=lambda _: True)  # lo que hay es la plantilla vacía
    (raiz / MARCA).write_text(json.dumps({"archivos": archivos, "filas": ids}, ensure_ascii=False), encoding="utf-8")


def quitar_ejemplo(raiz: Path = RAIZ, hoy: date | None = None) -> None:
    """Quita lo que trajo el ejemplo y nada más. Antes guarda una versión en el historial."""
    if not (raiz / MARCA).exists():
        raise ValueError("El ejemplo no está puesto.")
    copia.guardar("Antes de quitar el ejemplo", raiz)
    trajo = json.loads((raiz / MARCA).read_text(encoding="utf-8"))
    with base.abrir(raiz, escribe=True) as c:
        for tabla, ids in trajo["filas"].items():
            c.executemany(f"DELETE FROM {base.comprobar_tabla(tabla) and tabla} WHERE id = ?", [(i,) for i in ids])
        # Lo que se aprendió con el ejemplo era de esa empresa, no de la tuya.
        c.execute("DELETE FROM memoria")
        c.execute("DELETE FROM correcciones")
        # Lo anotado sobre un cliente del ejemplo se va con él.
        c.execute("DELETE FROM actividad WHERE cliente NOT IN (SELECT CAST(id AS TEXT) FROM clientes)")
    for ruta in trajo["archivos"]:
        (raiz / ruta).unlink(missing_ok=True)
    (raiz / MARCA).unlink()
    empezar(raiz, hoy)


def todo(raiz: Path = RAIZ) -> dict:
    def borrador(p: Path) -> dict:
        datos, cuerpo = partes(p.read_text(encoding="utf-8-sig"))
        return {"archivo": p.name, "fecha": datetime.fromtimestamp(p.stat().st_mtime).isoformat(), "datos": datos, "cuerpo": cuerpo.strip()}
    pendientes = [{**borrador(p), "avisos": revisar(p, raiz)} for p in (raiz / "bandeja").glob("*.md")]
    hechos = [borrador(p) for p in (raiz / "bandeja/enviado").glob("*.md")]
    por_fecha = lambda x: x["fecha"]  # noqa: E731
    return {
        "hoy": date.today().isoformat(),
        "empresa": empresa(raiz)["nombre"],
        "presentada": presentada(raiz),
        "ejemplo": (raiz / MARCA).exists(),
        "bandeja": sorted(pendientes, key=por_fecha, reverse=True),
        "enviados": sorted(hechos, key=por_fecha, reverse=True),
        "embudo": base.leer("clientes", raiz),
        "actividad": base.leer("actividad", raiz)[::-1],
        "etapas": base.ETAPAS,
        "tareas": base.leer("tareas", raiz),
        "contenido": base.leer("contenido", raiz),
        "ritmo": ritmo(raiz),
        "memoria": base.leer("memoria", raiz)[::-1],
        "porAprender": [x["fecha"] for x in base.leer("correcciones", raiz) if x["leida"] == "no"],
        "meta": meta(raiz),
    }


def probar() -> None:
    import tempfile
    with tempfile.TemporaryDirectory() as d:
        r = Path(d)
        for c in ("ventas", "finanzas", "growth", "producto", "bandeja", "empresa"):
            (r / c).mkdir()

        base.probar(r)  # deja la caja con un aporte de 1000 en noviembre y dos gastos
        copia.probar(r)
        privado.probar(r)
        buscar.probar(r / "buscar")
        (r / "empresa/empresa.json").write_text(json.dumps({"nombre": "La Prueba", "moneda": "S/", "precios": [290, 1890], "impuesto": 18}), encoding="utf-8")
        for x in ({"empresa": "Nueva", "etapa": "por_escribir", "id_fiscal": "20512345671"}, {"empresa": "Vieja", "etapa": "contactado", "ultimo_contacto": "2026-12-01", "proximo_paso": "llamar", "fecha_proximo": "2026-12-20"}, {"empresa": "Basta", "etapa": "no_contactar", "fecha_proximo": "2026-01-01"}):
            base.nueva("clientes", x, r)
        cliente = lambda n: next(x for x in base.leer("clientes", r) if x["empresa"] == n)  # noqa: E731
        t = estado(r, date(2026, 12, 27))
        assert "Vieja, llamar (atrasado 7 días)" in t and "Basta," not in t and "Saldo S/ 850.00" in t and "Alcanza para 8.5 meses" in t, t
        firma = {"nombre": "Ana Paz", "telefono": "+51 555 010 203", "linkedin": "https://www.linkedin.com/in/ana/"}
        b = r / "bandeja/a.md"
        bueno = "---\ntipo: correo_frio\nempresa: Nueva\npara: a@b.pe\nasunto: ¿Cómo revisan las facturas?\n---\nHola. El plan cuesta S/ 290.\n\nSaludos,\n\n" + bloque_firma(firma, "La Prueba") + "\n"
        b.write_text(bueno, encoding="utf-8")
        assert any("Falta tu firma" in x for x in revisar(b, r))
        b.write_text(bueno.split("Saludos")[0] + "Saludos,\nAna\n", encoding="utf-8")
        firmar("a.md", *firma.values(), raiz=r)
        assert revisar(b, r) == [] and b.read_text(encoding="utf-8") == bueno, revisar(b, r)
        b.write_text(bueno, encoding="utf-8")
        assert revisar(b, r) == [], revisar(b, r)
        for cambio, dice in [(("asunto: ¿Cómo revisan las facturas?", "asunto:"), "Falta el asunto"), (("asunto: ¿", "asunto: Re: ¿"), "finge"), (("Hola.", "Estimado señor:"), "carta formal"), (("Nueva", "Vieja"), "Ya se le escribió"), (("Nueva", "Basta"), "no le escribamos"), (("a@b.pe", "a@b.pe, c@d.pe"), "una sola"), (("S/ 290", "S/ 99"), "Montos"), (("Hola.", "Garantizamos 40 %."), "Promete"), (("Hola.", "Hola [nombre]."), "sin llenar"), (("Hola.", "Hola, \u00abJuan\u00bb."), "angulares"), (("Hola.", "Ahorra 40 %."), "porcentaje"), (("Hola.", "Lee la factura, garantizando la calidad."), "gerundio"), (("Hola.", "No es solo un revisor, es un aliado."), "no es solo"), (("Hola.", "Una solución integral y robusta."), "folleto"), (("Hola.", "palabra " * 130), "Muy largo"), (("Hola.", "Hola, 20512345671."), "identificación fiscal"), (("/in/ana/", "/in/otro/"), "Falta la firma")]:
            b.write_text(bueno.replace(*cambio), encoding="utf-8")
            assert any(dice in x for x in revisar(b, r)), (cambio, revisar(b, r))
        b.write_text("---\ntipo: correo\npara: x\n---\nEl plan sale S/ 1 890 o S/ 2,230.20 con impuesto.", encoding="utf-8")
        assert revisar(b, r) == [], revisar(b, r)
        for texto, fuentes, bien in (("El plan cuesta S/ 99 al mes.", "web de la empresa", False), ("La multa fue de S/ 1,250.", "Tabla de sanciones, S/ 1 250", True), ("Ahorra 90 % del tiempo.", "estudio de 2026", False), ("El arancel es 6 %.", "Arancel 2026, tasa 6 %", True)):
            b.write_text(f"---\ntipo: correo\npara: x\nfuentes: {fuentes}\n---\n{texto}", encoding="utf-8")
            assert (revisar(b, r) == []) == bien, (texto, revisar(b, r))
        b.write_text(bueno, encoding="utf-8")
        assert todo(r)["bandeja"][0]["avisos"] == []
        enviado("a.md", r, date(2026, 12, 27))
        n = cliente("Nueva")
        assert (n["etapa"], n["ultimo_contacto"], n["fecha_proximo"]) == ("contactado", "2026-12-27", "2027-01-10") and not b.exists(), n
        assert [x["tipo"] for x in base.leer("actividad", r)] == ["etapa", "correo"]
        restaurar("a.md", r)
        assert b.exists() and cliente("Nueva")["etapa"] == "por_escribir" and not cliente("Nueva")["fecha_proximo"] and not base.leer("actividad", r)
        mover("a.md", "bandeja", "bandeja/descartado", r)
        restaurar("a.md", r)
        enviado("a.md", r, date(2026, 12, 27))
        b.write_text(bueno, encoding="utf-8")
        assert any("Ya se le escribió" in x for x in revisar(b, r))
        mover("a.md", "bandeja", "bandeja/enviado", r)
        assert (r / "bandeja/enviado/a-2.md").exists()
        antes = cliente("Vieja")
        base.debe_fallar(lambda: enviado("no-existe.md", r))
        assert cliente("Vieja") == antes
        for malo in (lambda: mover("../empresa/metas.md", "bandeja", "bandeja/enviado", r), lambda: cuenta("__import__('os')"), lambda: cuenta("2**9")):
            try:
                malo()
            except ValueError:
                continue
            raise AssertionError("debió rechazarlo")
        # Publicar una pieza la marca en el calendario y cuenta para la semana.
        (r / "empresa/ritmo.json").write_text('{"publicacion": 2, "escritas": 3}', encoding="utf-8")
        hoy = date(2026, 12, 29)
        p = base.nueva("contenido", {"gancho": "Un dato", "fecha": "2026-12-30"}, r, hoy)
        assert ritmo(r, hoy)[0] == {"que": "Publicaciones", "van": 0, "meta": 2, "listas": 1} and "faltan en el calendario: 2 publicaciones" in huecos(r, hoy)[0]
        (r / "bandeja/post.md").write_text(f"---\ntipo: publicacion\npieza: {p}\n---\nUn dato.", encoding="utf-8")
        enviado("post.md", r, hoy)
        assert ritmo(r, hoy)[0]["van"] == 1 and base.leer("contenido", r)[0]["publicado"] == "2026-12-29"
        restaurar("post.md", r)
        assert ritmo(r, hoy)[0]["van"] == 0 and base.leer("contenido", r)[0]["estado"] == "en_plan"
        assert cuenta("(950 - 5*120) / 2") == 175
        g = r / "g.csv"
        g.write_text("texto,inicio,fin\nuna factura mal hecha,0,2.2\nlisto,3,4\nbien,5,7\n", encoding="utf-8")
        assert len(lectura(g)) == 1 + (2.2 < 0.3 * 4 + 1), lectura(g)
        # Empezar no pisa nada; el ejemplo solo entra donde no hay nada, pasa sus propios controles y se va sin llevarse lo tuyo.
        n = r / "nueva"
        n.mkdir()
        assert "empresa/negocio.md" in empezar(n) and not empezar(n) and not presentada(n)
        g = n / "empresa/negocio.md"
        vacio = g.read_text(encoding="utf-8")
        g.write_text("".join(x for x in vacio.splitlines(True) if not x.startswith(FALTA)), encoding="utf-8")
        assert presentada(n), "lo que explica el archivo no es algo por completar"
        g.write_text(vacio, encoding="utf-8")
        ejemplo(n, hoy)
        assert presentada(n) and base.leer("clientes", n) and base.leer("tareas", n) and meta(n)
        for p in (n / "bandeja").glob("*.md"):
            assert revisar(p, n) == [], (p.name, revisar(p, n))
        base.debe_fallar(lambda: ejemplo(n, hoy), lambda: ejemplo(r, hoy))
        mio = base.nueva("clientes", {"empresa": "Mío"}, n, hoy)
        (n / "ventas/fichas/mio.md").write_text("Mío", encoding="utf-8")
        quitar_ejemplo(n, hoy)
        assert [x["id"] for x in base.leer("clientes", n)] == [mio] and not base.leer("tareas", n) and not presentada(n)
        assert [p.name for p in (n / "ventas/fichas").iterdir()] == ["mio.md"] and not list((n / "bandeja").glob("*.md"))
    print("Todo bien.")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    orden, *resto = sys.argv[1:] or ["ayuda"]
    if orden == "estado":
        print(estado())
    elif orden in ("revisar", "lectura") and resto:
        errores = (revisar if orden == "revisar" else lectura)(Path(resto[0]))
        print("\n".join(f"- {x}" for x in errores) or "Listo: pasa todos los controles.")
        sys.exit(bool(errores))
    elif orden == "probar":
        probar()
    elif orden == "empezar":
        print("\n".join(f"Creé {x}" for x in empezar()) or "No faltaba nada.")
    elif orden == "ejemplo":
        try:
            (quitar_ejemplo if resto == ["quitar"] else ejemplo)()
        except ValueError as e:
            sys.exit(str(e))
        print("Listo: quité el ejemplo." if resto == ["quitar"] else "Listo: la app tiene los datos de una empresa inventada. Para quitarla: python scripts/org.py ejemplo quitar")
    elif orden == "todo":
        print(json.dumps(todo(), ensure_ascii=False))
    elif orden == "aprendido":
        print(json.dumps(base.aprendido(), ensure_ascii=False))
    elif orden in ("lista", "nueva", "cambia", "quita", "csv", "exportar", "guardar", "reponer", "buscar"):
        try:
            if orden == "guardar":
                copia.guardar(" ".join(resto) or "Cambios")
            elif orden == "reponer":
                copia.reponer()
            elif orden == "buscar":
                if not resto:
                    raise ValueError(buscar.__doc__)
                print(buscar.buscar(resto[0], **{k: v for k, v in base.opciones(resto[1:]).items() if k in ("en", "nombres")}))
            else:
                base.main(orden, resto)
        except ValueError as e:
            sys.exit(str(e))
    elif orden in ("cuenta", "enviado", "descartar", "restaurar", "firmar") and resto:
        try:
            if orden == "cuenta":
                print(cuenta(" ".join(resto)))
            elif orden == "enviado":
                enviado(resto[0])
            elif orden == "firmar":
                firmar(*resto)
            elif orden == "restaurar":
                restaurar(resto[0])
            else:
                descartar(resto[0])
        except (ValueError, SyntaxError, ZeroDivisionError, TypeError) as e:
            sys.exit(str(e))
    else:
        print(__doc__)
