# UI.md: pantallas que no parecen hechas por IA

40 reglas sacadas cuadro por cuadro de cuatro videos de @gkurttech, “How to unslop your UI”, partes 1, 2, 4 y 5. La parte 3 no se ha visto.

En cada regla, **Mal** y **Bien** es lo que muestra el video. **Hazlo**, **Revisa** y **Cuidado** son la forma de aplicarlo en código y sus límites: eso no sale del video.

## La idea detrás de todas

1. **Quitar gana a agregar.** Casi todos los arreglos de los videos borran algo. Si una pantalla se ve floja, primero mira qué sobra.
2. **Lo que se ve tiene que ser cierto y servir.** Cifras, puntos en vivo, números de paso, etiquetas y avisos se ganan su lugar con un dato real.
3. **Lo genérico se nota.** Si le cambias el nombre a la marca y la pantalla sirve igual para un dentista y para una mudanza, todavía no está diseñada.

## Quién manda si algo choca

1. Lo que pide la persona en ese momento.
2. Las reglas del proyecto (su CLAUDE.md, su sistema de diseño, su marca).
3. Este archivo.

Lo legal, lo de seguridad y lo de accesibilidad nunca es “texto que sobra”.

---

## A. Lo que se dice

### 1. Borra el texto que sobra (parte 1, #2)
- **Mal:** “Export transactions” con un subtítulo, una ayuda bajo cada campo (cuenta, fechas, formato) y una nota bajo el botón.
- **Bien:** título, etiquetas, campos y botón. La tarjeta se encoge a la mitad.
- **Hazlo:** tapa cada frase con el dedo. Si la pantalla se entiende igual, bórrala.
- **Cuidado:** se queda la ayuda que evita un error real: un formato que nadie adivina, algo que no se puede deshacer, un costo.

### 2. Sin saludo: el título dice qué hay (parte 5, #7)
- **Mal:** “Good morning, Dave! 👋 Here's what's happening today.” ocupa media pantalla y empuja la lista.
- **Bien:** “5 repairs today”. Entran las cinco filas sin bajar.
- **Hazlo:** pon en el título el dato por el que la persona entró: “3 pedidos por revisar”.
- **Revisa:** sin nada pendiente también debe decir algo cierto: “Nada por revisar hoy”.

### 3. Escribe llano (parte 1, #4)
- **Mal:** “Your files, finally free”, “Let's go!”, “Room to breathe”, “Sleep well tonight”, “Better together, not apart”, “Goodbye, clutter!”.
- **Bien:** “Files”, “Upload files”, “Storage”, “Backups”, “Shared folders”, “Deleted files”.
- **Hazlo:** cada título es el nombre de lo que hay debajo. Sin lemas, sin exclamaciones, sin “no es X, es Y”.

### 4. Usa las palabras del cliente (parte 4, #6)
- **Mal:** “Unit-01”, “Umbilical cable: DISCONNECTED”, “Internal battery 04:57”, “A.T. Field: DETECTED”, “Initiate retrieval”.
- **Bien:** “Living room vacuum”, “Charger: Unplugged”, “Battery: 5 minutes left”, “Blocked by: A chair”, “Send home”.
- **Hazlo:** ningún nombre de variable, código interno ni estado en mayúsculas llega a la pantalla. Traduce el dato a lo que la persona haría con él.
- **Cuidado:** el término de oficio que el usuario sí usa a diario (DAM, partida, flete) se queda.

### 5. El botón dice lo que hace (parte 2, #6)
- **Mal:** “Submit”, “OK”, “Confirm”.
- **Bien:** “Send invite”, “Create term”, “Archive class”.
- **Hazlo:** verbo y cosa. En un diálogo para borrar: “Borrar pedido” y “Cancelar”, nunca “Sí” y “No”.
- **Revisa:** lee solo el botón, sin el resto. ¿Se sabe qué va a pasar?

### 6. Di qué falló y cómo seguir (parte 4, #3)
- **Mal:** “Oops! Something went wrong. Please try again later.” con el botón “Try again”.
- **Bien:** “Your card expired in November. Pay with another card.” El dato malo se marca en rojo en su sitio y el botón cambia a “Change card”.
- **Hazlo:** tres cosas: qué pasó, dónde está y un botón que lo arregla. Si reintentar no sirve, no lo ofrezcas.
- **Cuidado:** si de verdad no se sabe la causa, dilo sin inventar: “No pudimos leer el PDF. Tus otros archivos están guardados.”

### 7. No inventes cifras (parte 2, #9)
- **Mal:** “10,000+ happy customers”, “99.9% uptime”, “10x faster”, con contador animado.
- **Bien:** el producto de verdad: “Oat milk, 6 left. Rye bread, 2 left. Eggs, order today.”
- **Hazlo:** si no hay dato real, enseña una pantalla real del producto. Tampoco testimonios ni logos de clientes que no existen.

### 8. Sin caracteres raros (parte 2, #8)
- **Mal:** ¶, § 1, rayas largas entre frases, puntos suspensivos de adorno.
- **Bien:** comas y puntos: “On your card in 3 days, often sooner.”
- **Hazlo:** si una frase necesita una raya larga, casi siempre son dos frases.
- **Cuidado:** el video también quita las comillas curvas. Aquí van siempre arriba (“así”) y nunca las angulares. Una cita se copia tal cual.

### 9. Separa con espacio, no con símbolos (parte 5, #4)
- **Mal:** “2 beds • 64 m² • Floor 3 | $1,450 per month • Free from Feb 1”, que además se parte en dos líneas.
- **Bien:** los mismos datos en columnas que caen en el mismo lugar en todas las filas, con el precio a la derecha.
- **Hazlo:** `grid` con las mismas columnas en cada fila. Si son dos datos sueltos, dos líneas o un `gap-4`.
- **Revisa:** al comparar dos filas, el ojo baja recto.

### 10. Numera solo pasos de verdad (parte 4, #9)
- **Mal:** “01 Careful packing, 02 Free storage, 03 Weekend moves”: son ventajas, no tienen orden.
- **Bien:** las ventajas sin número. “1 Pick a date, 2 Pack your boxes, 3 We carry them” sí lo lleva.
- **Revisa:** ¿se puede cambiar el orden sin que pase nada? Entonces no lleva número.

---

## B. Lo que manda en la pantalla

### 11. Critícala y borra más (parte 1, #5)
- **Mal:** Bookings con saludo, tres cifras (128, 94%, 4.8), cuatro filtros y un tercer dato por fila (“Booked 3 days ago on the website”).
- **Bien:** título, botón, y en cada fila nombre, cabaña y fechas. El video lo hace en dos pasadas: la primera no bastó.
- **Hazlo:** termina, critica, borra, y vuelve a hacerlo. Es la regla que más cuesta y la que más se nota.
- **Revisa:** de cada bloque, ¿qué decisión toma alguien con esto? Sin respuesta, fuera.

### 12. Etiquetas solo para la excepción (parte 1, #6)
- **Mal:** “Delivered”, “On time” y “Delayed” en colores en todas las filas.
- **Bien:** solo “Delayed”. Lo demás ya lo dice la fecha.
- **Hazlo:** lo normal se ve normal. Si más de una de cada tres filas lleva etiqueta, dejó de avisar.

### 13. Una sola cosa fuerte (parte 5, #1)
- **Mal:** “Full moon night”: una página de párrafos parejos donde nada llama.
- **Bien:** la luna enorme arriba, y debajo título, fecha, botón y cuatro datos. Los párrafos quedan más abajo.
- **Hazlo:** elige una: una foto del tema, un número, el documento, el gráfico. Lo demás baja la voz.
- **Cuidado:** el ancla es del tema. En una herramienta de trabajo suele ser la lista o el documento, no una ilustración.
- **Revisa:** entrecierra los ojos. ¿Queda una sola cosa?

### 14. Menos tamaños de letra (parte 2, #7)
- **Mal:** siete tamaños en una tarjeta (65, 47, 26, 41, 22, 34, 61).
- **Bien:** tres (56 el título, 36 lo importante, 30 lo secundario). El resto lo hacen el peso y el color.
- **Hazlo:** tres por pantalla, cuatro como mucho. En una app suele bastar 24, 15 y 13 (los del video son de un lienzo más grande).

### 15. Junta lo que va junto (parte 5, #8)
- **Mal:** formulario con el mismo espacio en todo (32): la etiqueta queda tan lejos de su campo como del anterior.
- **Bien:** 8 entre etiqueta y campo, 24 entre campos, 80 entre grupos.
- **Hazlo:** lo que importa es la proporción, 1 a 3 a 10. En Tailwind, por ejemplo, `gap-1.5`, `gap-5` y `gap-12`.
- **Revisa:** los grupos se distinguen sin líneas ni cajas.

### 16. No aprietes el texto (parte 5, #5)
- **Mal:** ajustes con tres botones largos a la derecha; la explicación queda en una columna de cinco líneas y solo entran tres filas.
- **Bien:** el control pasa a una lista desplegable corta, el texto va en una línea y entran siete.
- **Hazlo:** el texto lleva `flex-1 min-w-0` y el control `shrink-0`. Si el control no cabe, cambia de control, no de texto.
- **Revisa:** con el texto más largo que exista y a 390 px de ancho.

### 17. Alinea los números (parte 4, #4)
- **Mal:** montos pegados a la izquierda, con cifras de distinto ancho.
- **Bien:** a la derecha y con cifras del mismo ancho: los decimales caen uno sobre otro.
- **Hazlo:** `text-right tabular-nums`, los mismos decimales en toda la columna, y el encabezado también a la derecha.
- **Cuidado:** Documentos, teléfonos y códigos no se suman: van a la izquierda.

### 18. Muestra el logo, no el nombre (parte 5, #10)
- **Mal:** nueve filas con “GitHub, Figma, Notion” y nueve botones “Connect”.
- **Bien:** una cuadrícula de nueve logos del mismo tamaño y color. Se toca el logo.
- **Hazlo:** cada uno con su `aria-label` (“Conectar GitHub”) y su ayuda al pasar el cursor.
- **Cuidado:** solo con marcas que todos reconocen. Una marca local necesita su nombre.

---

## C. Adornos que delatan

### 19. Sin raya de color a la izquierda (parte 1, #1)
- **Mal:** cada pedido con su borde azul, naranja, verde, morado o rojo.
- **Bien:** filas con fondo gris suave, sin raya, y el texto se corre a la izquierda.
- **Hazlo:** lo elegido se marca con el fondo (`bg-muted`). También cuenta la raya hecha con `box-shadow: inset`.

### 20. Sin resplandores ni degradados (parte 2, #1)
- **Mal:** título con degradado, tarjeta morada y rosa que brilla, botón con degradado.
- **Bien:** título negro, tarjeta gris plana, botón negro sólido.
- **Hazlo:** un color sólido de la marca. Fuera `bg-clip-text`, sombras de color, `blur-3xl` y vidrio esmerilado.
- **Cuidado:** desvanecer el borde de una lista que sigue es una función, no un adorno.

### 21. Sin fondo de cuadrícula (parte 4, #7)
- **Mal:** “Your taxes, done by Friday” sobre un papel cuadriculado que se desvanece.
- **Bien:** el mismo texto sobre blanco. Tampoco puntitos, ruido ni manchas de color.

### 22. Un emoji no es un ícono (parte 2, #2)
- **Mal:** 💰🚀🔥📈🎉⚙️ en el menú.
- **Bien:** íconos de línea de un solo juego, mismo grosor y color.
- **Hazlo:** todos de la misma librería y con el mismo tamaño y trazo.

### 23. Sin etiquetita sobre el titular (parte 2, #4)
- **Mal:** una pastilla “• POTTERY, REIMAGINED” en mayúsculas espaciadas arriba del título.
- **Bien:** titular, una línea con datos concretos y dos botones.
- **Hazlo:** si la pastilla decía algo útil, va en la línea de abajo. Fuera también las secciones con `uppercase tracking-wider`.

### 24. Sin flechas en los botones (parte 4, #5)
- **Mal:** “Book now →”, “Get a quote →”, “Visit our shop →”.
- **Bien:** “Book now” y “Get a quote” sin flecha. Lo que sale a otro sitio no es botón: es un enlace subrayado con ↗.
- **Cuidado:** la flechita al final de una fila que abre algo se queda (regla 28).

### 25. Sin puntos en vivo falsos (parte 2, #3)
- **Mal:** punto verde que late en “Live” y en todas las llamadas, incluso las de mañana.
- **Bien:** solo en la que está en curso, con el dato: “Started 4 minutes ago” y “Join”.
- **Hazlo:** late solo si hay un proceso real detrás, y se detiene cuando termina.

### 26. El beige es el nuevo “hecho con IA” (parte 5, #2)
- **Mal:** fondo crema, titular con serifa, botón redondo color ladrillo, segundo botón beige, línea fina y dos cifras. El video pone nueve negocios distintos y se ven iguales.
- **Bien:** cada uno con su color, su letra y un pedazo de lo suyo: la nómina con su lista de sueldos, el tren con sus horarios, la tienda de teclados con teclas, el ajedrez con su tablero.
- **Hazlo:** saca el color y la letra de la marca y del tema. No cambies una plantilla por otra: ayer era el morado, hoy es el crema.
- **Revisa:** quita el logo. ¿Se sabe de qué negocio es?

### 27. Cambia la letra y los íconos por defecto (parte 5, #9)
- **Mal:** Inter con los íconos de Lucide a su grosor de fábrica.
- **Bien:** prueba varias hasta que una suene al producto. La escuela de natación para niños termina con una letra redonda y con íconos más grandes y gruesos que le hacen juego.
- **Hazlo:** prueba tres letras en la pantalla real, no en una muestra. Ajusta el trazo del ícono al peso de la letra.
- **Cuidado:** si el proyecto ya tiene letra de marca, se usa esa. No agregues otra.

---

## D. Cómo se comporta

### 28. Toda la fila se toca (parte 1, #8)
- **Mal:** solo “View”, chiquito, al final.
- **Bien:** la fila entera, con una flechita y un fondo suave al pasar.
- **Hazlo:** la fila es un enlace de verdad, para que funcione el teclado y “abrir en otra pestaña”. Si dentro hay otro botón, el enlace se estira con `after:absolute after:inset-0` y el botón va encima; no se mete un botón dentro de un enlace.
- **Cuidado:** si la fila no abre nada y solo tiene una acción (“Cobrar”), no la hagas tocable entera: basta el botón, a buen tamaño.
- **Revisa:** se llega con Tab, se ve el foco y mide 44 px de alto o más.

### 29. El control va junto a lo que cambia (parte 5, #6)
- **Mal:** caja “Quick actions” arriba con “Change plan”, “Replace card”, “Edit address”, “Add member”, y los datos abajo.
- **Bien:** “Change” al lado del plan, “Replace” al lado de la tarjeta, “Edit”, “Add”. La caja desaparece y los botones se acortan, porque el lugar ya dice de qué son.
- **Hazlo:** ese botón corto lleva `aria-label` completo (“Cambiar plan”).

### 30. Nunca una ventana sobre otra (parte 1, #3)
- **Mal:** New event, encima Add guests, encima Create group, encima “Discard this group?”.
- **Bien:** una sola. Los invitados se eligen en el mismo campo: escribes “Le” y salen Lena Ortiz y Leo Tan como fichas.
- **Hazlo:** lo que pedía otra ventana va en el mismo campo, se abre en su lugar, reemplaza el contenido de la ventana o se vuelve página. Un panel lateral también cuenta como ventana.
- **Cuidado:** en vez de preguntar “¿seguro?”, haz y ofrece “Deshacer”. Se pregunta solo lo que no tiene vuelta atrás.

### 31. Sin aviso por lo obvio (parte 4, #2)
- **Mal:** cada interruptor lanza “Success! Setting updated successfully.” Se apilan tres y tapan los otros interruptores.
- **Bien:** el interruptor cambia y ya.
- **Hazlo:** avisa solo si el resultado no se ve en pantalla, si se puede deshacer o si falló. Si falló, el interruptor vuelve a su lugar y se dice por qué (regla 6).

### 32. Los filtros van en la dirección (parte 5, #3)
- **Mal:** eliges “Dogs allowed” y “Up to 10 km”, recargas y se pierde.
- **Bien:** la dirección pasa a `/hikes?dogs=yes&max=10km`. Recargar, volver atrás y compartir funcionan.
- **Hazlo:** búsqueda, filtros, orden, pestaña y página en `searchParams`, no en `useState`. Al escribir, `replace`, para no llenar el botón de atrás.
- **Cuidado:** nada privado en la dirección.

### 33. Un solo esqueleto (parte 1, #10)
- **Mal:** tres cargas seguidas que no se parecen entre sí ni a lo que llega.
- **Bien:** uno solo, con la forma exacta de las filas: círculo, dos líneas, hora.
- **Hazlo:** el esqueleto sale del mismo componente de la fila, con el mismo alto. Una sola espera para toda la zona.
- **Cuidado:** si carga en menos de unos 300 ms, no muestres nada.

### 34. Nada se mueve solo (parte 1, #7)
- **Mal:** llega la imagen y empuja “Book room” justo cuando ibas a tocarlo.
- **Bien:** su lugar está guardado en gris desde el principio.
- **Hazlo:** `width` y `height` o `aspect-ratio` en cada imagen; alto fijo para lo que llega tarde (avisos, errores, cifras).
- **Revisa:** recarga con la red lenta mirando el botón principal.

### 35. No hagas aparecer todo con fundido (parte 4, #8)
- **Mal:** bajas y ves una pantalla vacía; las filas van llegando una por una.
- **Bien:** ya están ahí.
- **Hazlo:** fuera `whileInView` y compañía. Se anima lo que responde a la persona: abrir, mover, borrar. Corto (unos 150 a 250 ms) y apagado con `prefers-reduced-motion`.

### 36. Arregla la barra de desplazamiento (parte 2, #5)
- **Mal:** la barra gruesa del sistema aparece, tapa los precios y empuja el contenido.
- **Bien:** delgada, redonda, sin flechas ni canal, sobre el margen, sin mover nada.
- **Hazlo:** `scrollbar-gutter: stable` y un estilo global, una sola vez.
- **Cuidado:** no la escondas si es la única señal de que hay más. En claro y en oscuro se tiene que ver.

---

## E. Que sea una sola cosa

### 37. Que se sienta como una app (parte 4, #1)
- **Mal:** tres pantallas con el título a distinta altura y tamaño (uno centrado), “18:00” en una y “6:00 PM” en otra, “My Profile” junto a “Bookings”, “Book Class” junto a “Add booking”, y botones con distinto radio, alto y margen.
- **Bien:** mismas líneas en las tres: título, filas y botón caen a la misma altura; un formato de hora; una forma de escribir (“Book class”, “Add booking”, “Edit profile”).
- **Hazlo:** abre la pantalla nueva al lado de dos que ya existen y compara título, márgenes, alto de fila, fechas, mayúsculas y botón.

### 38. Usa el mismo componente (parte 2, #10)
- **Mal:** cuatro avisos que se prenden con un interruptor, una casilla, una lista “Yes” y un botón “On/Off”.
- **Bien:** el mismo interruptor en las cuatro filas.
- **Hazlo:** antes de crear, busca en el proyecto. Una misma pregunta siempre se contesta con el mismo control.

### 39. Que las esquinas encajen (parte 4, #10)
- **Mal:** tarjeta muy redonda con una foto de esquinas rectas, un botón casi recto y otro casi ovalado.
- **Bien:** foto y botones siguen la curva de la tarjeta, y los dos botones son iguales.
- **Hazlo:** radio de adentro = radio de afuera menos el margen. Con 24 y 12 de margen, adentro va 12: `rounded-[calc(var(--radio)-var(--margen))]`.
- **Cuidado:** si el margen es mayor que el radio, usa el radio normal del proyecto.

### 40. Mira apps reales antes de decidir (parte 1, #9)
- **Mal:** Checkout con el total perdido arriba.
- **Bien:** tres apps reales lo ponen junto al botón, así que “Total $64.00” queda encima de “Place order”.
- **Hazlo:** ante una duda de lugar o de orden, busca cómo lo resuelven dos o tres productos que la gente ya usa. Copia el porqué, no el aspecto.

---

## Lo que enseñan las portadas

- **Un solo borde izquierdo.** Todo lo que se lee empieza en la misma línea (parte 1).
- **Centrado de verdad.** El texto va al medio de su caja; se mide, no se calcula a ojo (parte 2).
- **El color se gana.** La palabra morada pasa a negro como el resto (parte 4).
- **Mismo nivel, mismo tamaño.** Lo que pesa igual se escribe igual de grande (parte 5).

## Reglas que parecen chocar

| Duda | Respuesta |
|---|---|
| ¿Sin flechas (24) o con flechita (28)? | En el botón no. Al final de una fila que abre algo, sí. |
| ¿Quito los filtros (11) o los pongo en la dirección (32)? | Primero pregunta si se usan. Los que quedan, a la dirección. |
| ¿Borro texto (1) o explico el error (6)? | Lo normal se calla. Lo que falló se explica. |
| ¿Menos adorno (20, 21) o un ancla fuerte (13)? | El ancla es contenido real. Un degradado no es un ancla. |
| ¿Mismo componente (38) o letra propia (27)? | Propio frente a otras marcas; igual dentro de la app. |
| ¿Sin etiquetas (12) y sin color? | La excepción sí lleva color, y siempre con palabra. |
