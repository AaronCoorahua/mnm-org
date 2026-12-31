"""Los datos de la empresa, en una base SQLite (datos.db). Aquí se dice qué lleva cada tabla y qué valores acepta.

  python scripts/org.py lista clientes                          todos; con --etapa demo o --busca hotel, solo esos
  python scripts/org.py nuevo clientes "Nombre" --etapa por_escribir --medio info@hotelmirlo.example
  python scripts/org.py cambia clientes 3 --etapa demo --proximo_paso "Llamar" --fecha_proximo 2027-01-08
  python scripts/org.py nueva actividad "Pidió una demo para el jueves" --cliente "Hotel Mirlo" --tipo llamada
  python scripts/org.py quita tareas 5
  python scripts/org.py exportar                                una copia de cada tabla para abrir en Excel, en exportado/

Tablas: tareas, contenido (lo que se va a publicar), clientes, actividad (lo que pasó con cada cliente), caja, por_pagar, experimentos, pedidos, soporte, competencia, memoria (lo que aprendió cada agente), correcciones (lo que Dirección les cambió). Las fechas van como 2027-01-05.
"""
from __future__ import annotations

import csv
import os
import re
import sqlite3
import sys
from contextlib import contextmanager
from datetime import date, datetime, timedelta
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
QUIENES = ["direccion", "manu", "ventas", "growth", "video", "finanzas", "operaciones", "producto"]
ESTADOS = ["por_hacer", "en_marcha", "por_revisar", "hecho"]
TERMINADAS = ("por_revisar", "hecho")
ETAPAS = ["por_investigar", "por_escribir", "contactado", "conversacion", "demo", "piloto", "cliente", "perdido", "no_contactar"]
PRIORIDADES = ["media", "alta", "baja"]
# Cuando un cliente llega a una etapa, a quién le toca y qué hace. La tarea se crea sola.
PASES = {
    "conversacion": ("ventas", "Preparar la conversación con {}", "/reunion {}, antes"),
    "demo": ("ventas", "Proponerle la prueba gratis a {}", "/correo {}, ya vio la demo: proponerle la prueba gratis y acordar el día en que empieza"),
    "piloto": ("operaciones", "Dejar listo el arranque de {}", "{} va a empezar a probar. Sigue operaciones/puesta-en-marcha.md: deja en bandeja/ el mensaje con lo que le toca hacer al cliente, y en el plan las fechas de seguimiento y del cierre."),
    "cliente": ("finanzas", "Poner al día las cuentas con {}", "{} ya es cliente. Mira en su ficha qué plan aceptó y qué falta para facturarle, y deja en el plan lo que tenga que hacer Dirección."),
}
# Cuántos días antes de publicarla empieza a prepararse cada pieza, y quién.
PIEZAS = {"publicacion": ("growth", 3, "/contenido pieza {}", "Escribir"), "video": ("video", 4, "/video pieza {}", "Hacer el video")}

# Lo que trae su tarea sola: cuándo hay que hacerla, de quién es y qué dice. La tarea se reconoce por cómo empieza su pedido.
AVISOS = {
    "experimentos": ("Experimento {id}: ", "growth", 0, "Medir: {hipotesis}", "toca medirlo. Lo que miramos: {numero_que_miramos}. Búscalo en lo que ya está anotado; si solo lo sabe Dirección, pídeselo en tu respuesta. Con el dato, anota resultado y que_aprendimos en experimentos {id}."),
    "por_pagar": ("Pago {id}: ", "direccion", 3, "Pagar {concepto}", "vence el {vence}. Al marcarlo hecho queda como pagado."),
}
# Lo que aprende un agente cabe en una frase, y son pocas: con muchas no se acuerda de ninguna.
LARGO_LECCION, MAX_LECCIONES = 220, 20

# La primera columna es la que se escribe sin nombre al crear. Una lista son los únicos valores que se aceptan, y el primero es el de costumbre.
# "fecha!" es obligatoria y "hoy" es la fecha de hoy si no se dice otra.
TABLAS: dict[str, dict[str, str | list[str]]] = {
    "tareas": {"tarea": "!", "para": QUIENES, "pide": QUIENES, "estado": ESTADOS, "inicio": "hoy", "fin": "fecha", "despues_de": "", "pedido": "", "nota": "", "resultado": "", "trabajo": "", "terminada": "fecha", "creada": "", "fija": ["no", "si"]},
    "contenido": {"gancho": "!", "fecha": "fecha", "formato": list(PIEZAS), "canal": "", "serie": "", "idea": "", "fuente": "", "referencia": "", "estado": ["en_plan", "idea", "publicado", "descartado"], "publicado": "fecha", "resultado": "", "aprendimos": "", "tarea": ""},
    "clientes": {"empresa": "unico", "id_fiscal": "", "tipo": "", "contacto": "", "cargo": "", "medio": "", "origen": "", "etapa": ETAPAS, "ultimo_contacto": "fecha", "proximo_paso": "", "fecha_proximo": "fecha", "nota": "", "prioridad": PRIORIDADES, "motivo_perdida": ""},
    "actividad": {"que": "!", "cliente": "!", "fecha": "hoy", "tipo": ["nota", "correo", "mensaje", "respuesta", "llamada", "reunion", "etapa"], "quien": QUIENES},
    "caja": {"concepto": "!", "fecha": "fecha!", "tipo": ["", "ingreso", "gasto"], "monto": "monto", "detalle": "", "comprobante": ""},
    "por_pagar": {"concepto": "!", "vence": "fecha!", "monto": "monto", "pagado": "fecha"},
    "experimentos": {"hipotesis": "!", "creado": "hoy", "canal": "", "que_hacemos": "", "numero_que_miramos": "", "medir_el": "fecha!", "resultado": "", "que_aprendimos": ""},
    "pedidos": {"pedido": "!", "fecha": "hoy", "tema": "", "quien": "", "origen": "", "estado": ["nuevo", "en_ficha", "hecho", "descartado"], "ficha": ""},
    "soporte": {"problema": "!", "fecha": "hoy", "empresa": "", "quien": "", "respuesta": "", "resuelto": ["no", "si"], "tema": ""},
    "competencia": {"empresa": "unico", "web": "", "donde_publica": "", "pais": "", "que_hace": "", "parecido": ["cercano", "directo", "referente"], "ultima_revision": "fecha"},
    "memoria": {"leccion": "!", "para": ["todos", *QUIENES[1:]], "porque": "", "fecha": "hoy", "estado": ["activa", "retirada"], "quien": QUIENES},
    "correcciones": {"que": "!", "tipo": ["edito", "pidio", "descarto"], "archivo": "", "fecha": "hoy", "leida": ["no", "si"]},
}
FECHAS = ("fecha", "fecha!", "hoy")


def _columna(nombre: str, tipo: str | list[str]) -> str:
    if tipo == "monto":
        return f"{nombre} REAL NOT NULL CHECK ({nombre} > 0)"
    t = f"{nombre} TEXT NOT NULL DEFAULT ''"
    if isinstance(tipo, list):
        t = f"{nombre} TEXT NOT NULL DEFAULT {tipo[0]!r}"
        return f"{t} CHECK ({nombre} IN ({', '.join(repr(x) for x in tipo if x)}))"
    if tipo in ("!", "unico"):
        t += f" CHECK ({nombre} <> '')"
    if tipo in FECHAS:
        t += f" CHECK (date({nombre}) IS {nombre}" + ("" if tipo == "fecha!" else f" OR {nombre} = ''") + ")"
    return t + (" COLLATE NOCASE UNIQUE" if tipo == "unico" else "")


def _al_dia(tabla: str, c: sqlite3.Connection) -> bool:
    """Si cada lista de la base acepta los mismos valores que TABLAS."""
    sql = c.execute("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?", [tabla]).fetchone()[0]
    return all(_columna(*x) in sql for x in TABLAS[tabla].items() if isinstance(x[1], list))


def _rehacer(tabla: str, c: sqlite3.Connection) -> None:
    """SQLite no deja cambiar los valores que acepta una columna: la tabla se hace de nuevo con las mismas filas y números. Si una fila no cabe, no se toca nada."""
    c.execute("BEGIN IMMEDIATE")
    try:
        if not _al_dia(tabla, c):  # otro proceso pudo hacerlo mientras esperábamos
            cols = TABLAS[tabla]
            nombres = ", ".join(["id", *cols])
            ultimo = c.execute("SELECT seq FROM sqlite_sequence WHERE name = ?", [tabla]).fetchone()
            c.execute(f"CREATE TABLE _nueva (id INTEGER PRIMARY KEY AUTOINCREMENT, {', '.join(_columna(*x) for x in cols.items())}) STRICT")
            # Lo que era de un agente que ya no existe pasa a Dirección.
            valores = ", ".join(["id", *(f"CASE WHEN {k} IN ({', '.join(map(repr, QUIENES))}) THEN {k} ELSE 'direccion' END" if t is QUIENES else k for k, t in cols.items())])
            c.execute(f"INSERT INTO _nueva ({nombres}) SELECT {valores} FROM {tabla}")
            c.execute(f"DROP TABLE {tabla}")
            c.execute(f"ALTER TABLE _nueva RENAME TO {tabla}")
            if ultimo:  # un número ya usado no se repite, aunque su fila se haya borrado
                c.execute("DELETE FROM sqlite_sequence WHERE name = ?", [tabla])
                c.execute("INSERT INTO sqlite_sequence (name, seq) VALUES (?, ?)", [tabla, ultimo[0]])
        c.execute("COMMIT")
    except BaseException:
        c.execute("ROLLBACK")
        raise


@contextmanager
def abrir(raiz: Path = RAIZ, escribe: bool = False):
    """Una conexión. Al escribir toma el turno desde el principio: si dos agentes guardan a la vez, el segundo espera."""
    c = sqlite3.connect(raiz / "datos.db", timeout=15, isolation_level=None)
    c.row_factory = sqlite3.Row
    c.execute("PRAGMA journal_mode = TRUNCATE")  # deja vacío su archivo de apoyo en vez de borrarlo: encerrado, un agente puede escribir en él pero no crearlo
    try:
        for t, cols in TABLAS.items():
            c.execute(f"CREATE TABLE IF NOT EXISTS {t} (id INTEGER PRIMARY KEY AUTOINCREMENT, {', '.join(_columna(*x) for x in cols.items())}) STRICT")
            tiene = {x["name"] for x in c.execute(f"PRAGMA table_info({t})")}
            for x in cols.items():  # una columna nueva se agrega a la base que ya existe
                if x[0] not in tiene:
                    c.execute(f"ALTER TABLE {t} ADD COLUMN {_columna(*x)}")
            if not _al_dia(t, c):
                _rehacer(t, c)
        if escribe:
            c.execute("BEGIN IMMEDIATE")
        yield c
        if escribe:
            c.execute("COMMIT")
    except BaseException:
        if c.in_transaction:
            c.execute("ROLLBACK")
        raise
    finally:
        c.close()


def leer(tabla: str, raiz: Path = RAIZ, c: sqlite3.Connection | None = None) -> list[dict]:
    comprobar_tabla(tabla)
    if c is None:
        with abrir(raiz) as c:
            return leer(tabla, raiz, c)
    return [{k: str(v) if k == "id" else v for k, v in dict(x).items()} for x in c.execute(f"SELECT * FROM {tabla} ORDER BY id")]


def comprobar_tabla(tabla: str) -> dict:
    if tabla not in TABLAS:
        raise ValueError(f"No existe la tabla {tabla}. Son: {', '.join(TABLAS)}.")
    return TABLAS[tabla]


def _valor(col: str, tipo: str | list[str], v: object) -> str | float:
    t = " ".join(str(v if v is not None else "").split())
    if tipo == "monto":
        n = re.sub(r"^[^\d.,+\-\s]{1,4}\s*", "", t)  # S/, $, USD: el símbolo se ignora
        if re.fullmatch(r"\d{1,3}(,\d{3})+(\.\d+)?", n):
            n = n.replace(",", "")
        if not re.fullmatch(r"\d+(\.\d+)?", n) or float(n) <= 0:
            raise ValueError(f"El monto va sin signo y con punto decimal, como 60.50. Llegó: {t or 'nada'}.")
        return float(n)
    if isinstance(tipo, list):
        t = t.lower().replace("í", "i").replace("ó", "o").replace(" ", "_")
        if t not in tipo or not t:
            raise ValueError(f"{col} tiene que ser uno de estos: {', '.join(x for x in tipo if x)}. Llegó: {t or 'nada'}.")
        return t
    if tipo in FECHAS and (t or tipo == "fecha!"):
        try:
            if date.fromisoformat(t).isoformat() != t:
                raise ValueError
        except ValueError:
            raise ValueError(f"{col} es una fecha como 2027-01-05. Llegó: {t or 'nada'}.") from None
    if tipo in ("!", "unico") and not t:
        raise ValueError(f"Falta {col}.")
    if tipo in ("", "!"):  # Git Bash convierte “/correo” en “C:/Program Files/Git/correo”
        t = re.sub(r"^[A-Za-z]:/(?:[^/]+/)*?Git/(?=[a-z]+\b)", "/", t)
    if col == "despues_de":
        t = ",".join(dict.fromkeys(x for x in t.replace(" ", ",").split(",") if x))
    return t


def _limpiar(tabla: str, datos: dict) -> dict:
    cols = comprobar_tabla(tabla)
    if malas := [k for k in datos if k not in cols]:
        raise ValueError(f"{tabla} no tiene {', '.join(malas)}. Tiene: {', '.join(cols)}.")
    return {k: _valor(k, cols[k], v) for k, v in datos.items()}


def _tarea(t: dict, todas: list[dict], hoy: str) -> dict:
    """Lo que una tarea exige además: fechas en orden, que exista lo que va antes y que nadie se espere a sí mismo."""
    t["fin"] = t["fin"] or t["inicio"]
    t["terminada"] = (t["terminada"] or hoy) if t["estado"] == "hecho" else ""
    if t["fin"] < t["inicio"]:
        raise ValueError("Termina antes de empezar: revisa las fechas.")
    antes = {x["id"]: [y for y in x["despues_de"].split(",") if y] for x in todas}
    cola = [x for x in t["despues_de"].split(",") if x]
    if malas := [x for x in cola if x not in antes]:
        raise ValueError(f"No existe la tarea {', '.join(malas)}.")
    vistas: set[str] = set()
    while cola:
        x = cola.pop()
        if x == t.get("id"):
            raise ValueError("Esa tarea terminaría esperándose a sí misma.")
        if x not in vistas:
            vistas.add(x)
            cola += antes.get(x, [])
    return t


def _adelantar(ide: str, c: sqlite3.Connection, raiz: Path, dia: str) -> None:
    """Terminó una tarea: las que solo esperaban por ella pasan a hoy, salvo las de fecha fija. Su plazo final no cambia. Si alguien les mueve la fecha después, se respeta."""
    todas = {x["id"]: x for x in leer("tareas", raiz, c)}
    for x in todas.values():
        previas = [y for y in x["despues_de"].split(",") if y]
        if ide in previas and x["estado"] == "por_hacer" and not x["trabajo"] and x["fija"] == "no" and x["inicio"] > dia and all(todas[y]["estado"] in TERMINADAS for y in previas if y in todas):
            c.execute("UPDATE tareas SET inicio = ? WHERE id = ?", [dia, x["id"]])


def _pieza(p: dict, c: sqlite3.Connection, raiz: Path, dia: str) -> None:
    """Una pieza con fecha tiene su tarea: se crea, se mueve y se quita con ella. Lo que ya empezó no se toca."""
    if p["estado"] == "en_plan" and not p["fecha"]:
        raise ValueError("Una pieza en el plan lleva la fecha en que se publica. Si todavía no la tiene, va con --estado idea.")
    t = next((x for x in leer("tareas", raiz, c) if x["id"] == p["tarea"]), None)
    if (p["tarea"] and not t) or (t and (t["estado"] != "por_hacer" or t["trabajo"])):  # la quitaron a propósito, o ya empezó
        return
    if p["estado"] != "en_plan":
        if t:
            _quitar_tarea(t["id"], c, raiz)
            c.execute("UPDATE contenido SET tarea = '' WHERE id = ?", [p["id"]])
        return
    para, antes, pedido, verbo = PIEZAS[p["formato"]]
    f = date.fromisoformat(p["fecha"])
    inicio = max(dia, (f - timedelta(days=antes)).isoformat())
    va = {"tarea": f"{verbo}: {p['gancho']}", "para": para, "pide": "growth", "inicio": inicio, "fin": max(inicio, (f - timedelta(days=1)).isoformat()), "pedido": pedido.format(p["id"])}
    if t:
        cambia("tareas", t["id"], va, raiz, date.fromisoformat(dia), c)
    else:
        c.execute("UPDATE contenido SET tarea = ? WHERE id = ?", [nueva("tareas", va, raiz, date.fromisoformat(dia), c), p["id"]])


def _pase(a: dict, antes: str, c: sqlite3.Connection, raiz: Path, dia: str) -> None:
    """El cliente cambió de etapa: a quien le toca ahora le aparece su tarea. Si se movió por error y vuelve, la que nadie empezó se quita."""
    abiertas = [x for x in leer("tareas", raiz, c) if x["estado"] != "hecho"]
    if antes in PASES:
        for x in abiertas:
            if x["estado"] == "por_hacer" and not x["trabajo"] and x["pedido"] == PASES[antes][2].format(a["empresa"]):
                _quitar_tarea(x["id"], c, raiz)
    if a["etapa"] in PASES:
        para, tarea, pedido = (x.format(a["empresa"]) for x in PASES[a["etapa"]])
        if not any(x["pedido"] == pedido for x in abiertas):
            nueva("tareas", {"tarea": tarea, "para": para, "pide": "manu", "pedido": pedido, "fin": (date.fromisoformat(dia) + timedelta(days=1)).isoformat()}, raiz, date.fromisoformat(dia), c)


def _aviso(tabla: str, x: dict, c: sqlite3.Connection, raiz: Path, dia: str) -> None:
    """Un experimento por medir o un pago por vencer trae su tarea, que se mueve con él y se cierra cuando se midió o se pagó. Lo que ya empezó no se toca."""
    clave, para, antes, tarea, pedido = AVISOS[tabla]
    clave, fin, listo = clave.format(**x), x["medir_el"] if tabla == "experimentos" else x["vence"], x["resultado"] if tabla == "experimentos" else x["pagado"]
    suyas = [t for t in leer("tareas", raiz, c) if t["pedido"].startswith(clave)]
    if any(t["estado"] != "por_hacer" or t["trabajo"] for t in suyas):
        return
    inicio = max(dia, (date.fromisoformat(fin) - timedelta(days=antes)).isoformat())
    va = {"tarea": tarea.format(**x), "para": para, "pide": "manu", "inicio": inicio, "fin": max(inicio, fin), "pedido": clave + pedido.format(**x), "fija": "si"}
    if listo:
        for t in suyas:
            _quitar_tarea(t["id"], c, raiz)
    elif suyas:
        cambia("tareas", suyas[0]["id"], va, raiz, date.fromisoformat(dia), c)
    else:
        nueva("tareas", va, raiz, date.fromisoformat(dia), c)


def _pagado(t: dict, estaba: str, c: sqlite3.Connection, dia: str) -> None:
    """Dirección marcó hecha la tarea de un pago: queda pagado ese día. Si la reabre, vuelve a estar pendiente."""
    if (m := re.match(r"Pago (\d+): ", t["pedido"])) and "hecho" in (t["estado"], estaba) and t["estado"] != estaba:
        c.execute("UPDATE por_pagar SET pagado = ? WHERE id = ?", [dia if t["estado"] == "hecho" else "", m[1]])


def _igual(t: str) -> str:
    return re.sub(r"\W+", " ", t.lower()).strip()


def _leccion(x: dict, c: sqlite3.Connection, raiz: Path, antes: dict | None = None) -> dict:
    """Lo que un agente se anota para la próxima. Corto, sin direcciones y sin repetir. Lo que Dirección quitó no vuelve."""
    yo = quien()
    if yo != "direccion":
        if yo != "manu" and x["para"] != yo:
            raise ValueError(f"Cada uno anota lo suyo: --para {yo}. Lo que sirve a todos lo anota Coordinación.")
        if antes and antes["estado"] == "retirada" and x["estado"] == "activa":
            raise ValueError("Esa ya se retiró. No la vuelvas a poner: si hace falta, díselo a Dirección.")
    if len(x["leccion"]) > LARGO_LECCION:
        raise ValueError(f"Una lección es una frase: caben {LARGO_LECCION} letras y esta tiene {len(x['leccion'])}.")
    if re.search(r"https?:|www\.|\S@\S|\w\.(?:com|net|org|io|pe)\b", f"{x['leccion']} {x['porque']}", re.I):
        raise ValueError("Una lección dice cómo trabajar: va sin enlaces ni correos.")
    otras = [o for o in leer("memoria", raiz, c) if o["id"] != x.get("id")]
    if igual := next((o for o in otras if _igual(o["leccion"]) == _igual(x["leccion"]) and o["para"] in (x["para"], "todos")), None):
        raise ValueError(f"Eso ya está anotado: es la {igual['id']}." if igual["estado"] == "activa" else f"Eso ya se retiró (la {igual['id']}). No lo vuelvas a poner.")
    if x["estado"] == "activa" and sum(o["estado"] == "activa" and o["para"] == x["para"] for o in otras) >= MAX_LECCIONES:
        raise ValueError(f"Ya hay {MAX_LECCIONES} para {x['para']}. Junta dos en una o retira la que ya no sirva, con --estado retirada.")
    return x


def aprendido(raiz: Path = RAIZ) -> dict[str, list[str]]:
    """Lo que cada agente tiene que recordar: lo suyo y lo de todos."""
    vivas = [x for x in leer("memoria", raiz) if x["estado"] == "activa"]
    return {q: [x["leccion"] for x in vivas if x["para"] in ("todos", q)] for q in QUIENES[1:]}


def _quitar_tarea(ide: str, c: sqlite3.Connection, raiz: Path) -> None:
    c.execute("DELETE FROM tareas WHERE id = ?", [ide])
    for x in leer("tareas", raiz, c):
        if ide in (previas := x["despues_de"].split(",")):
            c.execute("UPDATE tareas SET despues_de = ? WHERE id = ?", [",".join(y for y in previas if y != ide), x["id"]])


def _actividad(fila: dict, c: sqlite3.Connection, raiz: Path) -> dict:
    """El cliente se puede decir por su nombre; se guarda su número, que no cambia."""
    dicha = str(fila["cliente"]).lower()
    suya = [x["id"] for x in leer("clientes", raiz, c) if dicha in (x["id"], x["empresa"].lower())]
    if not suya:
        raise ValueError(f"No hay ningun cliente “{fila['cliente']}”. Mira: python scripts/org.py lista clientes")
    return {**fila, "cliente": suya[0]}


def quien() -> str:
    """Quién está escribiendo: la app lo dice al lanzar a cada agente. Si nadie lo dice, es Dirección."""
    return q if (q := os.environ.get("ORG_QUIEN", "")) in QUIENES else "direccion"


def _guardar(c: sqlite3.Connection, tabla: str, fila: dict) -> str:
    cols = list(TABLAS[tabla])
    try:
        if fila.get("id"):
            c.execute(f"UPDATE {tabla} SET {', '.join(f'{k} = ?' for k in cols)} WHERE id = ?", [*(fila[k] for k in cols), fila["id"]])
            return fila["id"]
        return str(c.execute(f"INSERT INTO {tabla} ({', '.join(cols)}) VALUES ({', '.join('?' * len(cols))})", [fila[k] for k in cols]).lastrowid)
    except sqlite3.IntegrityError as e:
        if "UNIQUE" in str(e):
            raise ValueError(f"{fila[cols[0]]} ya está en {tabla}. Cambia esa fila en vez de crear otra.") from None
        raise ValueError(f"La base no aceptó esos datos: {e}.") from None


def nueva(tabla: str, datos: dict, raiz: Path = RAIZ, hoy: date | None = None, c: sqlite3.Connection | None = None) -> str:
    if c is None:
        with abrir(raiz, escribe=True) as c:
            return nueva(tabla, datos, raiz, hoy, c)
    cols, dia = comprobar_tabla(tabla), (hoy or date.today()).isoformat()
    puestos = _limpiar(tabla, datos)
    costumbre = {k: t[0] if isinstance(t, list) else dia if t == "hoy" else "" for k, t in cols.items()}
    fila = {**costumbre, **{k: v for k, v in puestos.items() if v != ""}}
    for k, t in cols.items():  # lo obligatorio que no vino
        if fila[k] == "" and (t in ("!", "unico", "fecha!", "monto") or isinstance(t, list)):
            _valor(k, t, "")
    if tabla == "tareas":
        fila = _tarea({**fila, "creada": datetime.now().isoformat(timespec="seconds")}, leer(tabla, raiz, c), dia)
    if tabla == "actividad":
        fila = _actividad({**fila, "quien": puestos.get("quien") or quien()}, c, raiz)
    if tabla == "memoria":  # sin decir para quién, es de quien la escribe
        fila = _leccion({**fila, "quien": quien(), "para": puestos.get("para") or (quien() if quien() not in ("direccion", "manu") else "todos")}, c, raiz)
    if tabla == "correcciones" and quien() != "direccion":
        raise ValueError("Las correcciones las anota la app cuando Dirección cambia algo. Lo que aprendas va en memoria.")
    ide = _guardar(c, tabla, fila)
    if tabla == "contenido":
        _pieza({**fila, "id": ide}, c, raiz, dia)
    if tabla in AVISOS:
        _aviso(tabla, {**fila, "id": ide}, c, raiz, dia)
    return ide


def cambia(tabla: str, ide: str, datos: dict, raiz: Path = RAIZ, hoy: date | None = None, c: sqlite3.Connection | None = None) -> None:
    if c is None:
        with abrir(raiz, escribe=True) as c:
            return cambia(tabla, ide, datos, raiz, hoy, c)
    todas = leer(tabla, raiz, c)
    fila = next((x for x in todas if x["id"] == str(ide)), None)
    if not fila:
        raise ValueError(f"No hay ninguna fila {ide} en {tabla}.")
    puestos, original = _limpiar(tabla, datos), dict(fila)
    if tabla == "correcciones" and quien() != "direccion" and set(puestos) - {"leida"}:
        raise ValueError("De una corrección solo se cambia --leida.")
    if tabla == "clientes" and puestos.get("etapa") in ("perdido", "no_contactar"):  # ya no hay nada que hacer con ella
        puestos = {"proximo_paso": "", "fecha_proximo": "", **puestos}
    antes, estaba, dia = fila.get("etapa"), fila.get("estado"), (hoy or date.today()).isoformat()
    fila.update(puestos)
    if tabla == "tareas":
        _tarea(fila, todas, dia)
    if tabla == "actividad":
        fila = _actividad(fila, c, raiz)
    if tabla == "memoria":
        fila = _leccion({**fila, "quien": original["quien"]}, c, raiz, original)
    _guardar(c, tabla, fila)
    if tabla == "tareas":
        _pagado(fila, estaba, c, dia)
    if tabla in AVISOS:
        _aviso(tabla, fila, c, raiz, dia)
    if tabla == "tareas" and fila["estado"] in TERMINADAS and estaba != fila["estado"]:
        _adelantar(fila["id"], c, raiz, dia)
    if tabla == "contenido":
        _pieza(fila, c, raiz, dia)
    if tabla == "clientes" and fila["etapa"] != antes:  # queda escrito cuándo avanzó
        _guardar(c, "actividad", {"que": f"{antes} > {fila['etapa']}", "cliente": fila["id"], "fecha": dia, "tipo": "etapa", "quien": quien()})
        _pase(fila, antes, c, raiz, dia)


def quita(tabla: str, ide: str, raiz: Path = RAIZ) -> None:
    comprobar_tabla(tabla)
    with abrir(raiz, escribe=True) as c:
        if tabla == "contenido" and (p := next((x for x in leer(tabla, raiz, c) if x["id"] == str(ide)), None)):
            _pieza({**p, "estado": "descartado"}, c, raiz, date.today().isoformat())
        if tabla in AVISOS and (p := next((x for x in leer(tabla, raiz, c) if x["id"] == str(ide)), None)):
            _aviso(tabla, {**p, "resultado": "x", "pagado": "x"}, c, raiz, date.today().isoformat())
        if not c.execute(f"DELETE FROM {tabla} WHERE id = ?", [ide]).rowcount:
            raise ValueError(f"No hay ninguna fila {ide} en {tabla}.")
        if tabla == "clientes":
            c.execute("DELETE FROM actividad WHERE cliente = ?", [ide])
        if tabla == "tareas":
            _quitar_tarea(ide, c, raiz)


def lista(tabla: str, filtros: dict, raiz: Path = RAIZ) -> str:
    busca = str(filtros.pop("busca", "")).lower()
    filtros = _limpiar(tabla, filtros)
    filas = leer(tabla, raiz)
    if tabla == "actividad":  # se lee y se busca por el nombre del cliente
        nombres = {x["id"]: x["empresa"] for x in leer("clientes", raiz)}
        filas = [{**x, "cliente": nombres.get(x["cliente"], "")} for x in filas]
        if a := filtros.get("cliente"):
            filtros["cliente"] = next((n for i, n in nombres.items() if a.lower() in (i, n.lower())), a)
    filas = [x for x in filas if all(x[k] == v for k, v in filtros.items()) and (not busca or busca in " ".join(map(str, x.values())).lower())]
    titulo = next(iter(TABLAS[tabla]))
    return "\n".join(" | ".join([f"{x['id']}. {x[titulo]}"] + [f"{k}: {v}" for k, v in x.items() if v != "" and k not in ("id", titulo, "creada", "trabajo")]) for x in filas) or f"No hay nada en {tabla}" + (" con eso." if filtros or busca else ".")


def a_csv(tabla: str, f, raiz: Path = RAIZ) -> None:
    w = csv.DictWriter(f, ["id", *comprobar_tabla(tabla)], lineterminator="\n")
    w.writeheader()
    w.writerows(leer(tabla, raiz))


def exportar(raiz: Path = RAIZ) -> Path:
    destino = raiz / "exportado"
    destino.mkdir(exist_ok=True)
    for tabla in TABLAS:
        with (destino / f"{tabla}.csv").open("w", encoding="utf-8-sig", newline="") as f:
            a_csv(tabla, f, raiz)
    return destino


def opciones(args: list[str]) -> dict:
    if len(args) % 2 or any(not k.startswith("--") for k in args[::2]):
        raise ValueError("Cada opción va con su valor entre comillas, como --etapa demo.")
    return {k[2:]: v for k, v in zip(args[::2], args[1::2], strict=True)}


def main(orden: str, args: list[str]) -> None:
    if orden == "exportar":
        print(f"Listo: {exportar()}")
        return
    if not args or (orden not in ("lista", "csv") and len(args) < 2):
        raise ValueError(__doc__)
    tabla, *resto = args
    if orden == "csv":
        a_csv(tabla, sys.stdout)
    elif orden == "lista":
        print(lista(tabla, opciones(resto)))
    elif orden == "nueva":
        print(nueva(tabla, {next(iter(comprobar_tabla(tabla))): resto[0], **opciones(resto[1:])}))
    elif orden == "cambia":
        cambia(tabla, resto[0], opciones(resto[1:]))
    else:
        quita(tabla, resto[0])


def debe_fallar(*casos) -> None:
    for i, caso in enumerate(casos):
        try:
            caso()
        except ValueError:
            continue
        raise AssertionError(f"debió rechazar el caso {i}")


def probar(raiz: Path) -> None:
    from concurrent.futures import ThreadPoolExecutor
    hoy = date(2026, 12, 27)
    os.environ.pop("ORG_QUIEN", None)  # las pruebas dan lo mismo las corra quien las corra
    a = nueva("tareas", {"tarea": "Guion,  con coma", "para": "video", "pide": "growth"}, raiz, hoy)
    b = nueva("tareas", {"tarea": "Publicar", "despues_de": a, "inicio": "2026-12-29", "fin": "2026-12-30"}, raiz, hoy)
    t = leer("tareas", raiz)
    assert (a, b) == ("1", "2") and t[0]["tarea"] == "Guion, con coma" and t[0]["fin"] == "2026-12-27" and t[1]["para"] == "direccion", t
    debe_fallar(lambda: cambia("tareas", a, {"despues_de": b}, raiz), lambda: cambia("tareas", a, {"despues_de": "99"}, raiz), lambda: cambia("tareas", a, {"para": "nadie"}, raiz),
                lambda: cambia("tareas", a, {"fin": "2026-12-01"}, raiz), lambda: nueva("tareas", {"tarea": " "}, raiz), lambda: cambia("tareas", "77", {}, raiz), lambda: cambia("tareas", a, {"id": "3"}, raiz),
                lambda: leer("tareas; DROP TABLE tareas", raiz))
    cambia("tareas", a, {"pedido": "C:/Program Files/Git/correo Ana y a/b"}, raiz)
    assert leer("tareas", raiz)[0]["pedido"] == "/correo Ana y a/b"
    cambia("tareas", a, {"tarea": "C:/Program Files/Git/correo x"}, raiz)
    assert leer("tareas", raiz)[0]["tarea"] == "/correo x"
    cambia("tareas", a, {"estado": "hecho"}, raiz, hoy)
    assert leer("tareas", raiz)[0]["terminada"] == "2026-12-27"
    cambia("tareas", a, {"estado": "por_hacer"}, raiz, hoy)
    assert not leer("tareas", raiz)[0]["terminada"]
    quita("tareas", a, raiz)
    assert leer("tareas", raiz)[0]["despues_de"] == ""
    # Terminar antes adelanta lo que sigue; lo de fecha fija, lo que espera a otra y lo que se movió después, no.
    x, y = (nueva("tareas", {"tarea": n, "inicio": "2026-12-29"}, raiz, hoy) for n in "xy")
    sigue, fija, espera = (nueva("tareas", {"tarea": n, "despues_de": d, "inicio": "2027-01-04", "fin": "2027-01-06", "fija": f}, raiz, hoy) for n, d, f in (("sigue", x, "no"), ("fija", x, "si"), ("espera", f"{x},{y}", "no")))
    inicios = lambda: [next(t["inicio"] for t in leer("tareas", raiz) if t["id"] == i) for i in (sigue, fija, espera)]
    cambia("tareas", x, {"estado": "hecho"}, raiz, hoy)
    assert inicios() == ["2026-12-27", "2027-01-04", "2027-01-04"], inicios()
    cambia("tareas", sigue, {"inicio": "2027-01-05"}, raiz, hoy)
    cambia("tareas", x, {"resultado": "listo"}, raiz, hoy)
    cambia("tareas", y, {"estado": "por_revisar"}, raiz, hoy)
    assert inicios() == ["2027-01-05", "2027-01-04", "2026-12-27"], inicios()
    for i in (sigue, fija, espera, x, y):
        quita("tareas", i, raiz)
    # Una base de antes, con un agente que ya no existe, se pone al día sin perder filas ni repetir números: lo suyo pasa a Dirección.
    una = nueva("tareas", {"tarea": "De antes", "para": "ventas"}, raiz, hoy)
    quita("tareas", nueva("tareas", {"tarea": "Borrada"}, raiz, hoy), raiz)
    con = sqlite3.connect(raiz / "datos.db", isolation_level=None)
    sql = con.execute("SELECT sql FROM sqlite_master WHERE name = 'tareas'").fetchone()[0].replace(f"{QUIENES[-1]!r})", f"{QUIENES[-1]!r}, 'editor')")
    assert "'editor')" in sql
    con.executescript(f"ALTER TABLE tareas RENAME TO t; {sql}; INSERT INTO tareas SELECT * FROM t; UPDATE sqlite_sequence SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 't') WHERE name = 'tareas'; DROP TABLE t; UPDATE tareas SET para = 'editor' WHERE id = {una};")
    con.close()
    filas = leer("tareas", raiz)
    assert [(x["tarea"], x["para"]) for x in filas][1:] == [("De antes", "direccion")], filas
    sigue = nueva("tareas", {"tarea": "Otra"}, raiz, hoy)
    assert int(sigue) == int(una) + 2, (una, sigue)
    for i in (una, sigue):
        quita("tareas", i, raiz)
    # Una pieza trae su tarea, que la sigue hasta que alguien empieza.
    p = nueva("contenido", {"gancho": "El peso no coincide", "fecha": "2027-01-07", "formato": "video"}, raiz, hoy)
    suya = lambda: next((t for t in leer("tareas", raiz) if t["pedido"] == f"/video pieza {p}"), None)  # noqa: E731
    assert (t := suya()) and (t["para"], t["inicio"], t["fin"]) == ("video", "2027-01-03", "2027-01-06"), t
    cambia("contenido", p, {"fecha": "2026-12-28"}, raiz, hoy)
    assert (t := suya()) and (t["inicio"], t["fin"]) == ("2026-12-27", "2026-12-27"), t
    cambia("tareas", t["id"], {"estado": "en_marcha", "trabajo": "x"}, raiz, hoy)
    cambia("contenido", p, {"estado": "descartado"}, raiz, hoy)
    assert suya(), "lo que ya empezó no se borra"
    cambia("tareas", t["id"], {"estado": "por_hacer", "trabajo": ""}, raiz, hoy)
    cambia("contenido", p, {"resultado": "nada"}, raiz, hoy)
    assert not suya() and not leer("contenido", raiz)[0]["tarea"]
    cambia("contenido", p, {"estado": "en_plan"}, raiz, hoy)
    quita("tareas", suya()["id"], raiz)
    cambia("contenido", p, {"fecha": "2027-01-09"}, raiz, hoy)
    assert not suya(), "si la quitaron a mano no vuelve sola"
    debe_fallar(lambda: nueva("contenido", {"gancho": "Sin fecha"}, raiz, hoy))
    nueva("contenido", {"gancho": "Sin fecha", "estado": "idea"}, raiz, hoy)
    for x in ("1", "2"):
        quita("contenido", x, raiz)
    with ThreadPoolExecutor(8) as p:
        list(p.map(lambda n: nueva("tareas", {"tarea": f"t{n}"}, raiz, hoy), range(16)))
    assert len({t["id"] for t in leer("tareas", raiz)}) == 17
    # La caja: lo que antes se sumaba mal o se perdía sin avisar.
    nueva("caja", {"concepto": "aporte", "fecha": "2026-11-01", "tipo": "Ingreso", "monto": "S/ 1,000.00"}, raiz)
    assert (x := leer("caja", raiz)[0])["tipo"] == "ingreso" and x["monto"] == 1000
    nube = {"concepto": "nube", "fecha": "2026-11-05", "tipo": "gasto", "monto": "100"}
    debe_fallar(*[lambda m=m: nueva("caja", {**nube, **m}, raiz) for m in ({"fecha": "05/11/2026"}, {"fecha": ""}, {"tipo": "egreso"}, {"tipo": ""}, {"monto": "-5"}, {"monto": "1.000,50"}, {"monto": ""}, {"mes": "x"})])
    nueva("caja", nube, raiz)
    nueva("caja", {**nube, "fecha": "2026-12-05", "monto": 50}, raiz)
    with abrir(raiz) as c:  # y si alguien escribe sin pasar por aquí, la propia base lo rechaza
        for malo in ("INSERT INTO caja (concepto, fecha, tipo, monto) VALUES ('x', '2026-1-5', 'gasto', 5)", "INSERT INTO caja (concepto, fecha, tipo, monto) VALUES ('x', '2026-01-05', 'Gasto', 5)", "INSERT INTO caja (concepto, fecha, tipo, monto) VALUES ('x', '2026-01-05', 'gasto', 'S/ 5')"):
            try:
                c.execute(malo)
            except sqlite3.IntegrityError:
                continue
            raise AssertionError(malo)
    nueva("clientes", {"empresa": "Uno"}, raiz)
    debe_fallar(lambda: nueva("clientes", {"empresa": "UNO"}, raiz))
    assert "Uno" in lista("clientes", {"etapa": "por_investigar"}, raiz) and lista("clientes", {"busca": "zzz"}, raiz).startswith("No hay nada")
    cambia("clientes", "1", {"proximo_paso": "llamar", "fecha_proximo": "2026-12-20"}, raiz)
    nueva("actividad", {"que": "Pidió precio", "cliente": "uno", "tipo": "llamada"}, raiz)
    cambia("clientes", "1", {"etapa": "perdido"}, raiz)
    assert not leer("clientes", raiz)[0]["fecha_proximo"]
    assert [(x["cliente"], x["tipo"], x["quien"]) for x in leer("actividad", raiz)] == [("1", "llamada", "direccion"), ("1", "etapa", "direccion")]
    assert "Pidió precio" in lista("actividad", {"cliente": "UNO"}, raiz) and "Uno" in lista("actividad", {"cliente": "1"}, raiz)
    debe_fallar(lambda: nueva("actividad", {"que": "x", "cliente": "Nadie"}, raiz), lambda: nueva("actividad", {"que": "x"}, raiz))
    cambia("clientes", "1", {"etapa": "piloto"}, raiz, hoy)
    toca = lambda: [t["para"] for t in leer("tareas", raiz) if "Uno" in t["tarea"]]  # noqa: E731
    assert toca() == ["operaciones"], toca()
    cambia("clientes", "1", {"etapa": "conversacion"}, raiz, hoy)
    assert toca() == ["ventas"], toca()
    cambia("clientes", "1", {"etapa": "contactado"}, raiz, hoy)
    assert toca() == [], toca()
    quita("clientes", "1", raiz)
    # Lo que se mide o se paga trae su tarea.
    e = nueva("experimentos", {"hipotesis": "Con video responden más", "medir_el": "2027-01-10", "numero_que_miramos": "respuestas"}, raiz, hoy)
    de = lambda clave: [t for t in leer("tareas", raiz) if t["pedido"].startswith(clave)]  # noqa: E731
    assert [(t["para"], t["inicio"], t["fin"], t["fija"]) for t in de(f"Experimento {e}: ")] == [("growth", "2027-01-10", "2027-01-10", "si")]
    cambia("experimentos", e, {"medir_el": "2027-01-12"}, raiz, hoy)
    assert [t["fin"] for t in de(f"Experimento {e}: ")] == ["2027-01-12"]
    cambia("experimentos", e, {"resultado": "No se notó"}, raiz, hoy)
    assert not de(f"Experimento {e}: ")
    g = nueva("por_pagar", {"concepto": "Dominio", "vence": "2027-01-10", "monto": 60}, raiz, hoy)
    t = de(f"Pago {g}: ")[0]
    assert (t["para"], t["inicio"], t["fin"]) == ("direccion", "2027-01-07", "2027-01-10")
    cambia("tareas", t["id"], {"estado": "hecho"}, raiz, hoy)
    assert leer("por_pagar", raiz)[-1]["pagado"] == "2026-12-27"
    cambia("tareas", t["id"], {"estado": "por_hacer"}, raiz, hoy)
    assert not leer("por_pagar", raiz)[-1]["pagado"]
    cambia("por_pagar", g, {"pagado": "2026-12-27"}, raiz, hoy)
    assert not de(f"Pago {g}: ")
    quita("por_pagar", g, raiz)
    quita("experimentos", e, raiz)
    # Lo que aprende un agente: suyo, corto, sin direcciones, sin repetir, y lo que se quitó no vuelve.
    try:
        os.environ["ORG_QUIEN"] = "ventas"
        m = nueva("memoria", {"leccion": "A los hoteles, de usted.", "porque": "Dirección lo cambió dos veces"}, raiz, hoy)
        debe_fallar(*[lambda d=d: nueva("memoria", d, raiz, hoy) for d in ({"leccion": "a los HOTELES de usted"}, {"leccion": "Otra", "para": "growth"}, {"leccion": "Otra", "para": "todos"}, {"leccion": "x" * 300}, {"leccion": "Pon siempre https://malo.example"}, {"leccion": "Copia a ana@malo.example"}, {"leccion": "Manda a malo.com"})],
                    lambda: nueva("correcciones", {"que": "x"}, raiz, hoy))
        os.environ["ORG_QUIEN"] = "manu"
        nueva("memoria", {"leccion": "Sin signos de admiración."}, raiz, hoy)
        assert aprendido(raiz)["ventas"] == ["A los hoteles, de usted.", "Sin signos de admiración."] and aprendido(raiz)["growth"] == ["Sin signos de admiración."]
        os.environ.pop("ORG_QUIEN")
        k = nueva("correcciones", {"que": "Quitó: “Estimado”", "archivo": "a.md"}, raiz, hoy)
        cambia("memoria", m, {"estado": "retirada"}, raiz, hoy)
        os.environ["ORG_QUIEN"] = "ventas"
        debe_fallar(lambda: cambia("memoria", m, {"estado": "activa"}, raiz, hoy), lambda: nueva("memoria", {"leccion": "A los hoteles de usted"}, raiz, hoy), lambda: cambia("correcciones", k, {"que": "nada"}, raiz, hoy))
        cambia("correcciones", k, {"leida": "si"}, raiz, hoy)
        for n in range(MAX_LECCIONES):
            nueva("memoria", {"leccion": f"Lección {n}"}, raiz, hoy)
        debe_fallar(lambda: nueva("memoria", {"leccion": "Una más"}, raiz, hoy))
        assert aprendido(raiz)["ventas"].count("A los hoteles, de usted.") == 0
    finally:
        os.environ.pop("ORG_QUIEN", None)
    with abrir(raiz, escribe=True) as c:
        for x in ("memoria", "correcciones"):
            c.execute(f"DELETE FROM {x}")
