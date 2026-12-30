/** Los modelos de Claude entre los que se puede elegir, del más ligero al más capaz. Todos gastan del plan. */
export const MODELOS: { id: string; dice: string }[] = [
  { id: "claude-haiku-5-5", dice: "El más rápido y el que menos gasta. Para tareas cortas." },
  { id: "claude-sonnet-5-6", dice: "Equilibrado. Sirve para casi todo." },
  { id: "claude-opus-5-6", dice: "Piensa más y tarda más. Para trabajo difícil." },
  { id: "claude-fable-5-2", dice: "El más capaz. Es el que más gasta." },
];
