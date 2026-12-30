---
name: calendario
description: Llena el calendario de contenido de las próximas dos semanas, con gancho, idea, fuente y referencia de cada pieza, y mantiene la estrategia. Corre sola cada viernes.
argument-hint: "[algo que quieras que se note, o nada]"
disable-model-invocation: true
context: fork
agent: growth
---
!`python scripts/org.py estado`

Lo que ya está en el calendario y cómo le fue:
!`python scripts/org.py lista contenido`

Llena el calendario. Pedido: $ARGUMENTS

1. **Mira qué hay:** `growth/estrategia.md` si existe, lo último de `growth/radar/` y `growth/competencia/`, `empresa/voz.md` y `python scripts/org.py lista experimentos`. Lo que ya se midió manda: más de lo que funcionó, menos de lo que no.
2. **Busca referencias,** con hasta doce búsquedas: publicaciones y videos cortos del oficio de nuestros clientes y de oficios parecidos que se vean bien hechos. Abre cada una. Anota qué hace en los dos primeros segundos o en la primera línea. Las reacciones se dicen solo si se ven. Se aprende la forma; el texto y la imagen no se copian.
3. **La estrategia vive en `growth/estrategia.md`,** en una página y media como máximo. Si no existe, escríbela; si existe, cambia solo lo que aprendiste, con la fecha:
   - A quién le hablamos y qué queremos que haga después de leernos.
   - Tres o cuatro series que se repiten cada semana, con el día de cada una. Cada serie se entiende por su nombre.
   - Ganchos: ocho formas de empezar, cada una con un ejemplo nuestro y el enlace de donde la aprendiste.
   - De dónde salen los temas: `empresa/negocio.md`, `growth/radar/`, lo que cambia en el oficio y lo que preguntan los clientes.
   - Referencias: cuentas y piezas que conviene mirar, con enlace y qué hacen bien.
   - Dónde se publica cada cosa, y en qué grupos o foros tiene sentido compartirla, con enlace.
   - Qué número miramos.
4. **Pon las piezas,** hasta que en “Ritmo” no falte ninguna de las dos semanas que vienen. Si esta semana todavía tiene días hábiles libres, también. De lunes a sábado, sin feriados de tu país, una por día y sin repetir serie dos veces seguidas:
   `python scripts/org.py nueva contenido "El gancho, tal como se va a leer" --fecha 2027-01-05 --formato publicacion --canal LinkedIn --serie "Nombre" --idea "Qué cuenta y con qué termina, en dos o tres frases" --fuente "Archivo o enlace de donde sale el hecho" --referencia "Enlace de donde se aprende la forma"`
   - `formato` es `publicacion` o `video`. En un video, el gancho es lo que se lee en los dos primeros segundos: hasta nueve palabras.
   - Video no navega por internet: antes de poner un video, abre tú la fuente y escribe en `--idea` las palabras exactas y si se pudo comprobar. Si falta comprobar algo, va como publicación o como idea.
   - Una pieza sin un hecho y su fuente no entra. Que un video cuente lo mismo que una publicación, otro día, está bien.
   - La tarea para escribirla o hacer el video **se crea sola**: no la crees tú.
   - Lo bueno que no cupo se guarda con `--estado idea`, sin fecha: hasta seis ideas esperando.
5. **Que Dirección también se mueva:** una tarea suya cada semana, de media hora, para que lo conozcan sin publicar: comentar en publicaciones de gente del oficio, entrar a un grupo o a un evento. En `--pedido`, los enlaces y qué podría aportar en cada uno. Mira antes que no exista.

No redactes las piezas completas: eso se hace unos días antes de cada una.

Responde en menos de 150 palabras: la apuesta de estas dos semanas en una frase, los tres ganchos que más te gustan y por qué, y lo que necesitas de Dirección. El calendario ya lo ve en la app: no lo repitas.
