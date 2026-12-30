"""Busca en el código de una pantalla las señales de UI.md que se pueden ver sin abrirla.

    python revisar.py app/page.tsx components/      revisa archivos o carpetas
    python revisar.py --probar                      comprueba el revisor

Da pistas, no veredictos. Una línea (o la de arriba) con el comentario “ui: ok motivo” se salta.
"""
import re
import sys
from pathlib import Path

EXT = {".tsx", ".jsx", ".html", ".css", ".scss", ".vue", ".svelte", ".astro"}
SALTA = {"node_modules", ".next", "dist", "build", "out", ".git", "coverage", ".venv", ".datos"}
I = re.IGNORECASE

# Solo emojis de color: los símbolos de texto que sirven (✓ ↗ ©) no cuentan.
EMOJI = "[\U0001F300-\U0001FAFF\u2728\u2705\u274C\u26A1\u2B50\u2764]"

# (regla de UI.md, patrón en una línea, qué hacer)
LINEAS = [
    (2, re.compile(r"(?:>|[\"'`])\s*[¡!]?(buenos d[ií]as|buenas tardes|buenas noches|hola,|bienvenid[oa]|welcome back|good (?:morning|afternoon|evening))", I), "saludo: que el título diga qué hay"),
    (5, re.compile(r">\s*(submit|ok|confirm|confirmar|aceptar|s[ií]|yes|continuar|continue|click here|clic aqu[ií])\s*</", I), "el botón no dice qué hace: verbo y cosa"),
    (6, re.compile(r"something went wrong|\boops\b|\bups[,!.]|algo sali[oó] mal|ocurri[oó] un error|ha ocurrido un error|int[eé]ntalo (?:de nuevo )?m[aá]s tarde|try again later", I), "di qué falló y cómo seguir"),
    (7, re.compile(r"\b99[.,]9+ ?%|\b\d{1,3}(?:[.,]\d{3})+ ?\+|\+ ?\d{1,3}(?:[.,]\d{3})+ [a-z]|\b\d+\+ (?:clientes|empresas|usuarios|customers|users)|\b10x\b", I), "¿esa cifra es real? Si no, fuera"),
    (8, re.compile(r">[^<>{}=]*(?:\w ?— ?\w|[¶«»])[^<>{}=]*<"), "carácter raro en el texto: usa coma, punto o comillas arriba"),
    (9, re.compile(r"(?<!=)>[^<>{}=]*\s[·•|]\s[^<>{}=]*<|\{\s*[\"'`]\s*[·•|]\s*[\"'`]\s*\}|\}\s*[·•]\s*\{|>\s*[·•|]\s*</|join\(\s*[\"'`](?:\s+\||\s*[·•])\s*[\"'`]"), "separador escrito: usa columnas o espacio"),
    (10, re.compile(r"padStart\(\s*2\b|>\s*0[1-9]\s*</"), "¿son pasos con orden? Si no, sin número"),
    (19, re.compile(r"^(?!.*\bborder-[tb]-\[?\d).*(?:\bborder-(?:l|s)-(?:[2-8]|\[)|border-(?:left|inline-start)\s*:\s*[2-9]px|inset[ _][2-9]px[ _]0)"), "raya a la izquierda: marca con el fondo"),
    (20, re.compile(r"\bbg-(?:gradient-to|linear|radial|conic)-|\bbg-clip-text\b|(?:linear|radial|conic)-gradient\(|\bblur-[23]xl\b|\bbackdrop-blur|backdrop-filter|\b(?:drop-)?shadow-(?:[a-z]+-\d{3}|primary|brand)"), "degradado, resplandor o vidrio: color sólido"),
    (22, re.compile(EMOJI), "emoji: usa un ícono del juego del proyecto"),
    (23, re.compile(r"(?=.*\buppercase\b)(?=.*\btracking-(?:wide|\[))|(?=.*text-transform\s*:\s*uppercase)(?=.*letter-spacing)"), "etiqueta en mayúsculas espaciadas: quítala o escríbela normal"),
    (24, re.compile(r"[→➔➜]\s*(?:</|[\"'`])|<(?:ArrowRight|MoveRight|ChevronRight)\b[^>]*/>\s*</(?:Button|button)>"), "flecha en un botón o enlace"),
    (25, re.compile(r"\banimate-ping\b|(?=.*\banimate-pulse\b)(?=.*\brounded-full\b)(?=.*\bbg-(?:green|emerald|red|bien|success))"), "punto que late: ¿hay algo en curso de verdad?"),
    (27, re.compile(r"\bimport\s*\{[^}]*\b(?:Inter|Geist|Roboto)\b[^}]*\}\s*from\s*[\"']next/font|font-family\s*:\s*[\"']?(?:Inter|Roboto|Geist)\b", I), "letra por defecto: ¿es la de la marca?"),
    (28, re.compile(r">\s*(?:ver|ver m[aá]s|ver detalle|view|details|abrir|open)\s*</", I), "si está en una fila, que se toque toda la fila"),
    (31, re.compile(r"toast\.success\(|exitosamente|con [eé]xito|successfully", I), "¿el resultado ya se ve? Entonces sin aviso"),
    (32, re.compile(r"const\s*\[\s*(?:filtros?|busca|b[uú]squeda|query|search|filters?|orden|sort|pesta[nñ]a|tab|p[aá]gina|page)\s*,[^=]*=\s*(?:React\.)?useState", I), "filtro o pestaña en useState: llévalo a la dirección"),
    (35, re.compile(r"\bwhileInView\b|data-aos|\buseInView\b|animation-timeline\s*:\s*view"), "aparece al bajar: que ya esté ahí"),
]

IMG = re.compile(r"<img\b[^>]*>", re.S)
GRILLA = re.compile(r"1px\s*,\s*transparent\s+1px|1px,transparent_1px")
TAMANO = re.compile(r"\btext-(xs|sm|base|lg|xl|[2-9]xl|\[\d[\d.]*(?:px|rem|em)\])(?![\w-])")
DINERO = re.compile(r"toFixed\(2\)|style:\s*[\"']currency[\"']|\bformat(?:ear)?(?:Money|Monto|Soles|Precio)\b")
HEX = re.compile(r"(--[\w-]*(?:bg|background|fondo|papel|paper|surface|crema|cream)[\w-]*\s*:|background(?:-color)?\s*:|\bbg-\[)\s*#([0-9a-f]{6})\b", I)
VENTANA = re.compile(r"<(?:Alert)?(?:Dialog|Sheet|Drawer|Modal)(?=[\s>])")


def crema(hexa):
    """True si el color es un crema claro: casi blanco y tirando a amarillo.  crema("f5ede1") -> True"""
    r, g, b = (int(hexa[i:i + 2], 16) for i in (0, 2, 4))
    return r >= 235 and g >= 225 and r >= g >= b and 8 <= r - b <= 45 and r - g <= g - b


def sin_comentarios(texto):
    """Vacía los comentarios sin mover las líneas, y avisa en cuáles se pidió saltar."""
    perdona = set()

    def vacia(m):
        if re.search(r"\bui:\s*ok\b", m.group(), I):
            n = texto.count("\n", 0, m.end()) + 1
            perdona.update({n, n + 1})
        return re.sub(r"[^\n]", " ", m.group())

    limpio = re.sub(r"/\*.*?\*/|<!--.*?-->|(?<![:\"'`\w/])//[^\n]*", vacia, texto, flags=re.S)
    return limpio, perdona


def revisar(texto):
    """Pistas de un archivo: lista de (línea, regla, qué hacer)."""
    limpio, perdona = sin_comentarios(texto)
    halla = []

    def en(pos):
        return limpio.count("\n", 0, pos) + 1

    for n, linea in enumerate(limpio.split("\n"), 1):
        cuadricula = GRILLA.search(linea)
        if cuadricula:
            halla.append((n, 21, "fondo de cuadrícula o puntos: fondo liso"))
        for regla, patron, consejo in LINEAS:
            if patron.search(linea) and not (regla == 20 and cuadricula):
                halla.append((n, regla, consejo))
        for m in HEX.finditer(linea):
            if crema(m.group(2)):
                halla.append((n, 26, f"fondo crema #{m.group(2)}: ¿sale de la marca?"))
    for m in IMG.finditer(limpio):
        if not re.search(r"\bheight=|\baspect-|\bh-\S|\bsize-\S|aspect-ratio|height:", m.group()):
            halla.append((en(m.start()), 34, "imagen sin alto guardado: empuja lo de abajo al llegar"))
    tamanos = sorted({m.group(1) for m in TAMANO.finditer(limpio)})
    if len(tamanos) > 4:
        halla.append((1, 14, f"{len(tamanos)} tamaños de letra ({', '.join(tamanos)}): quédate con 3 o 4"))
    dinero = DINERO.search(limpio)
    if dinero and "tabular-nums" not in limpio:
        halla.append((en(dinero.start()), 17, "montos sin tabular-nums: no se alinean"))
    ventanas = list(VENTANA.finditer(limpio))
    if len(ventanas) > 1:
        halla.append((en(ventanas[1].start()), 30, f"{len(ventanas)} ventanas en el archivo: que no se abra una sobre otra"))
    return sorted({h for h in halla if h[0] not in perdona})


def archivos(rutas):
    """Los archivos de pantalla dentro de esas rutas, sin lo instalado ni lo generado."""
    for r in map(Path, rutas):
        if not r.exists():
            sys.exit(f"No existe: {r}")
        for a in [r] if r.is_file() else sorted(r.rglob("*")):
            if a.is_file() and (r.is_file() or a.suffix in EXT and not SALTA & set(a.relative_to(r).parts)):
                yield a


def probar():
    """Cada ejemplo malo da su regla, cada ejemplo bueno no da nada, y toda regla existe en UI.md."""
    malos = {
        2: "<h1>Buenos días, Dave</h1>", 5: "<Button>Aceptar</Button>", 6: "<p>Algo salió mal</p>", 7: "<b>99.9%</b>",
        8: "<p>Llega hoy — o mañana</p>", 9: "<p>2 camas • 64 m²</p>", 10: "<b>01</b>", 14: '<i className="text-xs text-sm text-lg text-xl text-3xl" />',
        17: "<td>{n.toFixed(2)}</td>", 19: '<li className="border-l-4 border-red-500">', 20: '<h1 className="bg-clip-text">',
        21: "background-image: linear-gradient(#eee 1px, transparent 1px);", 22: "<span>🚀</span>",
        23: '<p className="uppercase tracking-wider">', 24: "<Button>Reservar →</Button>", 25: '<i className="animate-ping" />',
        26: "--background: #F5EDE1;", 27: 'import { Inter } from "next/font/google";', 28: "<a>Ver</a>",
        30: "<Dialog open>\n<Sheet open>", 31: 'toast.success("Listo")', 32: 'const [filtro, setFiltro] = useState("")',
        34: '<img src="a.jpg">', 35: "<motion.div whileInView={{}}>",
    }
    for regla, codigo in malos.items():
        assert regla in {h[1] for h in revisar(codigo)}, f"no vio la regla {regla}: {codigo}"
    buenos = [
        "<h1>5 reparaciones hoy</h1>", "<Button>Enviar invitación</Button>", "<p>Tu tarjeta venció en noviembre</p>",
        '<img src="a.jpg" width="80" height="60">', '<td className="tabular-nums">{n.toFixed(2)}</td>', "--background: #FFFFFF;",
        "--background: #F4F4F5;", "const a = b || c;", "type A = { x: string } | { y: string };", '<li className="border-b">',
        "/* linear-gradient( */", "{/* ui: ok 28, enlace suelto */}\n<a>Ver</a>", 'const u = "https://a.pe//x";', "<Dialog><DialogContent /></Dialog>",
        '<p className="text-foreground text-sm text-muted-foreground">', "a || b", "onOk: () => void | Promise<void>;", "[a, b].join('|')", "t = x / 1000 + 0.7", "background: #FEF3F2;", '<i className="border-t-[3px] border-l-[3px]" />', 'if (x === "a" | y)',
    ]
    for codigo in buenos:
        assert not revisar(codigo), f"pista de más: {codigo} {revisar(codigo)}"
    guia = (Path(__file__).parent / "UI.md").read_text(encoding="utf-8")
    numeros = [int(n) for n in re.findall(r"^### (\d+)\. ", guia, re.M)]
    assert numeros == list(range(1, 41)), "UI.md no tiene las 40 reglas seguidas"
    print("Todo bien.")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    if sys.argv[1:] == ["--probar"]:
        probar()
        sys.exit()
    if not sys.argv[1:]:
        sys.exit(__doc__)
    total = vistos = 0
    for a in archivos(sys.argv[1:]):
        vistos += 1
        for n, regla, consejo in revisar(a.read_text(encoding="utf-8", errors="replace")):
            total += 1
            print(f"{a}:{n}  regla {regla}: {consejo}")
    print(f"\n{total} pistas en {vistos} archivos. Mira cada una: corrige o justifica. Lo demás se comprueba viendo la pantalla.")
