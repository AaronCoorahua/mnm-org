/** Los programas que pueden mover a los agentes. Cada uno usa la cuenta que la persona ya tiene; aquí no se guarda ninguna clave. */
export type MotorId = "claude" | "codex" | "opencode" | "grok";
export type Motor = {
  id: MotorId; nombre: string; /** Con qué cuenta trabaja. */ cuenta: string;
  /** Lo que se escribe en una terminal para tenerlo. */ instalar: string; entrar: string; web: string;
  /** Un modelo como se escribe ahí. */ ejemplo: string;
  /** Lo que conviene saber antes de elegirlo. */ ojo?: string;
};

export const MOTORES: Motor[] = [
  { id: "claude", nombre: "Claude Code", cuenta: "Tu plan de Claude", instalar: "npm install -g @anthropic-ai/claude-code", entrar: "claude", web: "https://claude.com/claude-code", ejemplo: "claude-sonnet-5-6" },
  { id: "codex", nombre: "Codex", cuenta: "Tu plan de ChatGPT", instalar: "npm install -g @openai/codex", entrar: "codex login", web: "https://developers.openai.com/codex", ejemplo: "gpt-6.2-sol", ojo: "Trabaja encerrado y no puede abrir un navegador: deja a Video con otro." },
  { id: "opencode", nombre: "OpenCode", cuenta: "El proveedor que conectes: hay más de 75, y también modelos en tu equipo", instalar: "npm install -g opencode-ai", entrar: "opencode auth login", web: "https://opencode.ai", ejemplo: "openrouter/qwen/qwen3-coder" },
  { id: "grok", nombre: "Grok Build", cuenta: "Tu cuenta de xAI", instalar: "npm install -g @xai-official/grok", entrar: "grok login", web: "https://docs.x.ai/build", ejemplo: "grok-4.6" },
];
export const motor = (id: string) => MOTORES.find((m) => m.id === id) ?? MOTORES[0];
export const esMotor = (id: unknown): id is MotorId => MOTORES.some((m) => m.id === id);
/** Un nombre de modelo que se le puede pasar a un programa: letras, números y . _ : / @ -, sin empezar con guion. */
export const modeloValido = (m: string) => /^[A-Za-z0-9][\w.:/@-]{0,119}$/.test(m);
