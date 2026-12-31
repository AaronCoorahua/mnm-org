import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { modeloValido } from "../lib/motores.ts";
import { configOpenCode, fueraDe, ordenDe, otrosComandos, perfilCodex, type Encierro } from "../lib/servidor/aislar.ts";
import { expandir, partes } from "../lib/servidor/encargo.ts";
import { errorDe, esNuestro, sesionDe, sinConsola, traducir } from "../lib/servidor/eventos.ts";
import { pasosDe, turnosDe } from "../lib/servidor/registro.ts";

const casa = path.resolve("/casa/ana"), ORG = path.join(casa, "mnm-org");
const e: Encierro = { org: ORG, arbol: ORG, proyectos: [path.join(casa, "mi-app")], programas: [], windows: false, empezar: false, id: "x", reglas: "R", pedido: "P", archivo: "a" };

/** Como los compara Grok: * no pasa de una carpeta y ** sí. */
const glob = (p: string) => new RegExp(`^${p.replace(/[.+^${}()|\\]/g, "\\$&").replace(/\\\^/g, "^").replace(/\*\*/g, "\u0000").replace(/\*/g, "[^/]*").replace(/\?/g, "[^/]").replace(/\u0000/g, ".*").replace(/\[!/g, "[^/")}$`);
const niega = (reglas: string[], ruta: string) => reglas.some((r) => glob(r).test(ruta));

test("Grok lee estas carpetas y nada más del equipo", () => {
  for (const [windows, raiz] of [[true, "C:/Users/Ana María"], [false, "/home/ana"]] as const) {
    const reglas = fueraDe([`${raiz}/cosas/mnm-org`, `${raiz}/cosas/mi-app`, `${raiz}/otra`], windows);
    for (const si of ["cosas/mnm-org/ventas/a.md", "cosas/mnm-org", "cosas/mi-app/src/x.ts", "otra/README.md"]) assert.ok(!niega(reglas, `${raiz}/${si}`), si);
    for (const no of [".ssh/id_rsa", ".gitconfig", "cosas", "", "cosas/mnm-org-viejo/a", "cosas/mnm/a", "cosas/m", "cosas/mi-ap", "cosas/mi-app2/x", "cosas/vecino/a.txt", "otras/x", "otr", "Documents/x/y/z.md"]) assert.ok(niega(reglas, `${raiz}/${no}`.replace(/\/$/, "")), no);
    assert.ok(niega(reglas, windows ? "D:/x/y" : "/etc/passwd") && niega(reglas, windows ? "C:/Windows/x" : "/home/beto/x"));
  }
});

test("de la consola, solo los comandos de la empresa", () => {
  const reglas = otrosComandos(["python scripts/org.py lista *", "python scripts/org.py estado", "node scripts/video.mjs *"]).map((r) => new RegExp(`^${r.replace(/[.+^${}()|\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\[!/g, "[^")}$`, "s"));
  const no = (c: string) => reglas.some((r) => r.test(c));
  for (const c of ["python scripts/org.py lista tareas", "python scripts/org.py estado", "node scripts/video.mjs final x"]) assert.ok(!no(c), c);
  for (const c of ["cat .env", "git log", "python -c x", "python scripts/org.py enviado a.md", "python scripts/otro.py", "node -e 1", "python scripts/org.py listar", "Get-Content x"]) assert.ok(no(c), c);
});

test("OpenCode escribe solo en lo suyo, y lo que se niega va después de lo que se permite", () => {
  const p = configOpenCode(e).permission, orden = Object.keys(p.edit);
  assert.equal(p["*"], "deny");
  assert.ok(orden[0] === "*" && p.edit["ventas/*"] === "allow" && p.edit["empresa/negocio.md"] === "allow" && !("empresa/metas.md" in p.edit) && orden.at(-1) === "videos/base/*");
  assert.ok(p.read["../mi-app/*"] === "allow" && p.read["*/.env"] === "deny" && p.read[".env"] === "deny" && p.grep === "deny");
  assert.equal(configOpenCode({ ...e, empezar: true }).permission.edit["empresa/metas.md"], "allow");
  const arriba = configOpenCode({ ...e, arbol: casa }).permission; // MNM Org dentro de otro repositorio: las rutas se cuentan desde ahí.
  assert.ok(arriba.edit["mnm-org/ventas/*"] === "allow" && !("ventas/*" in arriba.edit) && !("*" in arriba.read && arriba.read["*"] === "allow"));
});

test("Codex va encerrado, sin tu configuración, y sigue la misma conversación", () => {
  const perfil = perfilCodex({ ...e, windows: true }).join(" ");
  assert.match(perfil, /"\."="read"/); assert.match(perfil, /"ventas"="write"/); assert.match(perfil, /"\.env"="deny"/); assert.match(perfil, /sandbox="mxc"/);
  assert.doesNotMatch(perfil, /"empresa\/metas\.md"="write"/);
  const { args, entrada } = ordenDe("codex", { ...e, seguir: "s1", modelo: "gpt-x" });
  assert.deepEqual(args.slice(0, 2), ["exec", "resume"]);
  assert.ok(args.includes("--ignore-user-config") && args.at(-1) === "-" && args.at(-2) === "s1" && args[args.indexOf("-m") + 1] === "gpt-x" && entrada === "P");
  assert.match(ordenDe("codex", e).entrada, /<reglas>\nR\n<\/reglas>\n\nP/);
});

test("un modelo es un nombre y no otra opción del programa", () => {
  assert.ok(["gpt-6.2-sol", "openrouter/qwen/qwen3-coder", "ollama/llama3.3:70b"].every(modeloValido));
  assert.ok(!["--yolo", "a b", "", "x;y", "$(x)"].some(modeloValido));
});

test("un comando se arma como lo haría Claude", () => {
  const skill = "---\nname: x\nagent: ventas\n---\nHola\n!`python scripts/org.py lista tareas`\n!`rm -rf x`\nPide: $ARGUMENTS";
  assert.equal(expandir(skill, "algo $1", (a) => `<${a.join("+")}>\n`), "Hola\n<lista+tareas>\n!`rm -rf x`\nPide: algo $1");
  assert.equal(expandir("---\na: b\n---\nHola", "más", () => ""), "Hola\n\nmás");
  assert.equal(partes("---\r\nmodel: m: 1\r\n---\r\nX").datos.model, "m: 1");
});

const pedido = (motor: string, content = "Hola", timestamp = "2027-01-05T10:00:00.000Z") => JSON.stringify({ type: "pedido", motor, content, cwd: ORG, timestamp });
const registro = (...ls: (object | string)[]) => ls.map((l) => (typeof l === "string" ? l : JSON.stringify(l))).join("\n");
const ver = (t: string) => { const ls = traducir(t), { pasos, final } = pasosDe(ls, "ventas", ORG); return { turnos: turnosDe(ls, ORG), final: final?.texto, pasos: pasos.map((p) => [p.tipo, p.texto, p.ruta, p.fallo].filter(Boolean)) }; };

test("de Codex a los pasos que muestra la app", () => {
  const cmd = (id: string, command: string, exit_code: number | null, type = "item.completed") => ({ type, item: { id, type: "command_execution", command, exit_code, status: exit_code ? "failed" : "completed" } });
  const t = registro(pedido("codex"), { type: "thread.started", thread_id: "t-1" }, { type: "item.completed", item: { id: "i0", type: "error", message: "aviso", severity: "warning" } },
    { type: "item.completed", item: { id: "i1", type: "agent_message", text: "Miro la base." } }, cmd("i2", "bash -lc 'cat empresa/metas.md'", null, "item.started"), cmd("i2", "bash -lc 'cat empresa/metas.md'", 0),
    cmd("i3", `"C:\\\\pwsh.exe" -Command "python scripts/org.py lista clientes"`, 1), { type: "item.completed", item: { id: "i4", type: "file_change", status: "completed", changes: [{ path: path.join(ORG, "ventas", "a.md"), kind: "add" }] } },
    { type: "item.completed", item: { id: "i5", type: "web_search", query: "hoteles en Lima" } }, { type: "item.completed", item: { id: "i6", type: "agent_message", text: "Listo." } });
  assert.deepEqual(ver(t).final, undefined, "mientras no cierre el turno, eso no es la respuesta");
  const v = ver(registro(t, { type: "turn.completed" }));
  assert.equal(v.final, "Listo.");
  assert.deepEqual(v.pasos, [["dijo", "Miro la base."], ["leyo", "Leyó “Metas”", "empresa/metas.md"], ["reviso", "Miró los clientes", true], ["escribio", "Escribió a.md", "ventas/a.md"].map((x) => (x === "Escribió a.md" ? "Escribió “A”" : x)), ["internet", "Buscó “hoteles en Lima”"]]);
  assert.deepEqual(sesionDe(t), { motor: "codex", sesion: "t-1" });
});

test("de OpenCode y Grok a los mismos pasos, y dos pedidos seguidos no se mezclan", () => {
  const p = (type: string, part: object, timestamp: number) => ({ type, timestamp, sessionID: "ses_1", part }), T = Date.parse("2027-01-05T10:00:00Z");
  const oc = registro(pedido("opencode"), p("tool_use", { tool: "read", callID: "c1", state: { status: "completed", input: { filePath: path.join(ORG, "empresa", "voz.md") } } }, T + 5), p("tool_use", { tool: "todowrite", callID: "c2", state: { status: "completed", input: {} } }, T + 6), p("text", { text: "Uno." }, T + 9), p("step_finish", { reason: "stop" }, T + 9),
    pedido("opencode", "Otra", "2027-01-05T11:00:00.000Z"), p("tool_use", { tool: "bash", callID: "c1", state: { status: "error", input: { command: "cat .env" } } }, T + 3_600_005), p("text", { text: "Dos." }, T + 3_600_009), p("step_finish", { reason: "stop" }, T + 3_600_010));
  assert.deepEqual([ver(oc).turnos.map((t) => t.pedido), ver(oc).final, ver(oc).pasos], [["Hola", "Otra"], "Dos.", [["leyo", "Leyó “Cómo hablamos”", "empresa/voz.md"], ["leyo", "Leyó .env", ".env", true]]]);
  const gk = registro(pedido("grok"), { type: "system", session_id: "g-1" }, { type: "assistant", message: { content: [{ type: "text", text: "Voy." }, { type: "tool_use", id: "c1", name: "write", input: { file_path: path.join(ORG, "ventas", "b.md") } }] } }, { type: "user", message: { content: [{ type: "tool_result", tool_use_id: "c1", is_error: true }] } });
  assert.deepEqual(ver(gk).pasos, [["dijo", "Voy."], ["escribio", "Escribió “B”", "ventas/b.md", true]]);
  assert.equal(errorDe(registro(gk, { type: "result", is_error: true, errors: ["cancelled"] })), "Quiso hacer algo que no tiene permitido y se detuvo.");
  assert.equal(errorDe(registro(pedido("codex"), { type: "turn.failed", error: { message: "usage limit" } })), "usage limit");
  assert.equal(errorDe(registro(pedido("opencode"), { type: "error", error: { name: "X", data: { message: "sin cupo" } } }, pedido("opencode"))), undefined, "el error era del pedido anterior");
  assert.ok(esNuestro(oc) && !esNuestro('{"type":"user"}') && traducir(`${oc}\n{"type":"te`).length === traducir(oc).length);
});

test("saca el comando de la consola que lo envuelve", () => {
  assert.deepEqual(["bash -lc 'echo it'\\''s'", '"C:\\x\\pwsh.exe" -Command "a \\"b\\""', "python -c 'x'", "ls"].map(sinConsola), ["echo it's", 'a "b"', "python -c 'x'", "ls"]);
});
