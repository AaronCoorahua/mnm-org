"""Looks in the code of a screen for the signs of UI.md that can be seen without opening it.

    python check.py app/page.tsx components/      checks files or folders
    python check.py --test                        tests the checker

It gives hints, not verdicts. A line (or the one above) with the comment “ui: ok reason” is skipped.
"""
import re
import sys
from pathlib import Path

EXT = {".tsx", ".jsx", ".html", ".css", ".scss", ".vue", ".svelte", ".astro"}
SKIP = {"node_modules", ".next", "dist", "build", "out", ".git", "coverage", ".venv", ".data"}
I = re.IGNORECASE

# Only color emoji: the text symbols that are useful (✓ ↗ ©) do not count.
EMOJI = "[\U0001F300-\U0001FAFF\u2728\u2705\u274C\u26A1\u2B50\u2764]"

# (rule of UI.md, pattern within a line, what to do). The patterns know English and Spanish.
LINES = [
    (2, re.compile(r"(?:>|[\"'`])\s*[¡!]?(buenos d[ií]as|buenas tardes|buenas noches|hola,|bienvenid[oa]|welcome back|good (?:morning|afternoon|evening))", I), "greeting: let the title say what is there"),
    (5, re.compile(r">\s*(submit|ok|confirm|confirmar|aceptar|s[ií]|yes|continuar|continue|click here|clic aqu[ií])\s*</", I), "the button does not say what it does: verb and thing"),
    (6, re.compile(r"something went wrong|\boops\b|\bups[,!.]|algo sali[oó] mal|ocurri[oó] un error|ha ocurrido un error|int[eé]ntalo (?:de nuevo )?m[aá]s tarde|try again later", I), "say what failed and how to go on"),
    (7, re.compile(r"\b99[.,]9+ ?%|\b\d{1,3}(?:[.,]\d{3})+ ?\+|\+ ?\d{1,3}(?:[.,]\d{3})+ [a-z]|\b\d+\+ (?:clientes|empresas|usuarios|customers|users)|\b10x\b", I), "is that figure real? If not, out"),
    (8, re.compile(r">[^<>{}=]*(?:\w ?— ?\w|[¶«»])[^<>{}=]*<"), "odd character in the text: use a comma, a period or curly quotes"),
    (9, re.compile(r"(?<!=)>[^<>{}=]*\s[·•|]\s[^<>{}=]*<|\{\s*[\"'`]\s*[·•|]\s*[\"'`]\s*\}|\}\s*[·•]\s*\{|>\s*[·•|]\s*</|join\(\s*[\"'`](?:\s+\||\s*[·•])\s*[\"'`]"), "typed separator: use columns or space"),
    (10, re.compile(r"padStart\(\s*2\b|>\s*0[1-9]\s*</"), "are they steps in order? If not, no number"),
    (19, re.compile(r"^(?!.*\bborder-[tb]-\[?\d).*(?:\bborder-(?:l|s)-(?:[2-8]|\[)|border-(?:left|inline-start)\s*:\s*[2-9]px|inset[ _][2-9]px[ _]0)"), "stripe on the left: mark it with the background"),
    (20, re.compile(r"\bbg-(?:gradient-to|linear|radial|conic)-|\bbg-clip-text\b|(?:linear|radial|conic)-gradient\(|\bblur-[23]xl\b|\bbackdrop-blur|backdrop-filter|\b(?:drop-)?shadow-(?:[a-z]+-\d{3}|primary|brand)"), "gradient, glow or glass: solid color"),
    (22, re.compile(EMOJI), "emoji: use an icon from the project's set"),
    (23, re.compile(r"(?=.*\buppercase\b)(?=.*\btracking-(?:wide|\[))|(?=.*text-transform\s*:\s*uppercase)(?=.*letter-spacing)"), "label in spaced capitals: remove it or write it normally"),
    (24, re.compile(r"[→➔➜]\s*(?:</|[\"'`])|<(?:ArrowRight|MoveRight|ChevronRight)\b[^>]*/>\s*</(?:Button|button)>"), "arrow in a button or link"),
    (25, re.compile(r"\banimate-ping\b|(?=.*\banimate-pulse\b)(?=.*\brounded-full\b)(?=.*\bbg-(?:green|emerald|red|bien|success))"), "pulsing dot: is something really going on?"),
    (27, re.compile(r"\bimport\s*\{[^}]*\b(?:Inter|Geist|Roboto)\b[^}]*\}\s*from\s*[\"']next/font|font-family\s*:\s*[\"']?(?:Inter|Roboto|Geist)\b", I), "default font: is it the brand's?"),
    (28, re.compile(r">\s*(?:ver|ver m[aá]s|ver detalle|view|details|abrir|open)\s*</", I), "if it is in a row, make the whole row tappable"),
    (31, re.compile(r"toast\.success\(|exitosamente|con [eé]xito|successfully", I), "can the result already be seen? Then no notice"),
    (32, re.compile(r"const\s*\[\s*(?:filtros?|busca|b[uú]squeda|query|search|filters?|orden|sort|pesta[nñ]a|tab|p[aá]gina|page)\s*,[^=]*=\s*(?:React\.)?useState", I), "filter or tab in useState: move it to the address"),
    (35, re.compile(r"\bwhileInView\b|data-aos|\buseInView\b|animation-timeline\s*:\s*view"), "appears on scroll: let it be there already"),
]

IMG = re.compile(r"<img\b[^>]*>", re.S)
GRID = re.compile(r"1px\s*,\s*transparent\s+1px|1px,transparent_1px")
SIZE = re.compile(r"\btext-(xs|sm|base|lg|xl|[2-9]xl|\[\d[\d.]*(?:px|rem|em)\])(?![\w-])")
MONEY = re.compile(r"toFixed\(2\)|style:\s*[\"']currency[\"']|\bformat(?:ear)?(?:Money|Monto|Soles|Precio)\b")
HEX = re.compile(r"(--[\w-]*(?:bg|background|fondo|papel|paper|surface|crema|cream)[\w-]*\s*:|background(?:-color)?\s*:|\bbg-\[)\s*#([0-9a-f]{6})\b", I)
WINDOW = re.compile(r"<(?:Alert)?(?:Dialog|Sheet|Drawer|Modal)(?=[\s>])")


def is_cream(code):
    """True if the color is a light cream: almost white and leaning yellow.  is_cream("f5ede1") -> True"""
    r, g, b = (int(code[i:i + 2], 16) for i in (0, 2, 4))
    return r >= 235 and g >= 225 and r >= g >= b and 8 <= r - b <= 45 and r - g <= g - b


def without_comments(text):
    """Empties the comments without moving the lines, and says which ones asked to be skipped."""
    excused = set()

    def blank(m):
        if re.search(r"\bui:\s*ok\b", m.group(), I):
            n = text.count("\n", 0, m.end()) + 1
            excused.update({n, n + 1})
        return re.sub(r"[^\n]", " ", m.group())

    clean = re.sub(r"/\*.*?\*/|<!--.*?-->|(?<![:\"'`\w/])//[^\n]*", blank, text, flags=re.S)
    return clean, excused


def check(text):
    """Hints for a file: a list of (line, rule, what to do)."""
    clean, excused = without_comments(text)
    found = []

    def line_at(pos):
        return clean.count("\n", 0, pos) + 1

    for n, line in enumerate(clean.split("\n"), 1):
        grid = GRID.search(line)
        if grid:
            found.append((n, 21, "grid or dotted background: plain background"))
        for rule, pattern, advice in LINES:
            if pattern.search(line) and not (rule == 20 and grid):
                found.append((n, rule, advice))
        for m in HEX.finditer(line):
            if is_cream(m.group(2)):
                found.append((n, 26, f"cream background #{m.group(2)}: does it come from the brand?"))
    for m in IMG.finditer(clean):
        if not re.search(r"\bheight=|\baspect-|\bh-\S|\bsize-\S|aspect-ratio|height:", m.group()):
            found.append((line_at(m.start()), 34, "image without a reserved height: it pushes what is below when it arrives"))
    sizes = sorted({m.group(1) for m in SIZE.finditer(clean)})
    if len(sizes) > 4:
        found.append((1, 14, f"{len(sizes)} font sizes ({', '.join(sizes)}): keep 3 or 4"))
    money = MONEY.search(clean)
    if money and "tabular-nums" not in clean:
        found.append((line_at(money.start()), 17, "amounts without tabular-nums: they do not line up"))
    windows = list(WINDOW.finditer(clean))
    if len(windows) > 1:
        found.append((line_at(windows[1].start()), 30, f"{len(windows)} windows in the file: do not open one over another"))
    return sorted({h for h in found if h[0] not in excused})


def files(paths):
    """The screen files inside those paths, without what is installed or generated."""
    for r in map(Path, paths):
        if not r.exists():
            sys.exit(f"It does not exist: {r}")
        for a in [r] if r.is_file() else sorted(r.rglob("*")):
            if a.is_file() and (r.is_file() or a.suffix in EXT and not SKIP & set(a.relative_to(r).parts)):
                yield a


def test():
    """Each bad example gives its rule, each good one gives nothing, and every rule exists in UI.md."""
    bad = {
        2: "<h1>Buenos días, Dave</h1>", 5: "<Button>Aceptar</Button>", 6: "<p>Algo salió mal</p>", 7: "<b>99.9%</b>",
        8: "<p>Llega hoy — o mañana</p>", 9: "<p>2 camas • 64 m²</p>", 10: "<b>01</b>", 14: '<i className="text-xs text-sm text-lg text-xl text-3xl" />',
        17: "<td>{n.toFixed(2)}</td>", 19: '<li className="border-l-4 border-red-500">', 20: '<h1 className="bg-clip-text">',
        21: "background-image: linear-gradient(#eee 1px, transparent 1px);", 22: "<span>🚀</span>",
        23: '<p className="uppercase tracking-wider">', 24: "<Button>Reservar →</Button>", 25: '<i className="animate-ping" />',
        26: "--background: #F5EDE1;", 27: 'import { Inter } from "next/font/google";', 28: "<a>Ver</a>",
        30: "<Dialog open>\n<Sheet open>", 31: 'toast.success("Listo")', 32: 'const [filtro, setFiltro] = useState("")',
        34: '<img src="a.jpg">', 35: "<motion.div whileInView={{}}>",
    }
    for rule, code in bad.items():
        assert rule in {h[1] for h in check(code)}, f"missed rule {rule}: {code}"
    good = [
        "<h1>5 reparaciones hoy</h1>", "<Button>Enviar invitación</Button>", "<p>Tu tarjeta venció en noviembre</p>",
        '<img src="a.jpg" width="80" height="60">', '<td className="tabular-nums">{n.toFixed(2)}</td>', "--background: #FFFFFF;",
        "--background: #F4F4F5;", "const a = b || c;", "type A = { x: string } | { y: string };", '<li className="border-b">',
        "/* linear-gradient( */", "{/* ui: ok 28, a loose link */}\n<a>Ver</a>", 'const u = "https://a.pe//x";', "<Dialog><DialogContent /></Dialog>",
        '<p className="text-foreground text-sm text-muted-foreground">', "a || b", "onOk: () => void | Promise<void>;", "[a, b].join('|')", "t = x / 1000 + 0.7", "background: #FEF3F2;", '<i className="border-t-[3px] border-l-[3px]" />', 'if (x === "a" | y)',
    ]
    for code in good:
        assert not check(code), f"extra hint: {code} {check(code)}"
    guide = (Path(__file__).parent / "UI.md").read_text(encoding="utf-8")
    numbers = [int(n) for n in re.findall(r"^### (\d+)\. ", guide, re.M)]
    assert numbers == list(range(1, 41)), "UI.md does not have the 40 rules in a row"
    print("All good.")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    if sys.argv[1:] == ["--test"]:
        test()
        sys.exit()
    if not sys.argv[1:]:
        sys.exit(__doc__)
    total = seen = 0
    for a in files(sys.argv[1:]):
        seen += 1
        for n, rule, advice in check(a.read_text(encoding="utf-8", errors="replace")):
            total += 1
            print(f"{a}:{n}  rule {rule}: {advice}")
    print(f"\n{total} hints in {seen} files. Look at each one: fix it or justify it. The rest is checked by looking at the screen.")
