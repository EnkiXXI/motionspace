# MotionSpace · Enki Space Studios

MotionCheck es el detector de MotionSpace. Herramienta local para localizar fallos de animación: un pie se mueve durante el apoyo, una rodilla cambia de ángulo de golpe o la cabeza oscila con rapidez. Señala el tiempo, fotograma, articulación y valor medido. No altera la toma.

Abre la [demo](https://enkixxi.github.io/motionspace/) y compara dos caminatas sintéticas. Pulsa un hallazgo para saltar al punto marcado. Puedes abrir un BVH (elige las unidades) o un JSON de puntos; el archivo no se sube a ningún servidor. También puedes guardar el informe en JSON.

Para usarlo localmente, en la carpeta del proyecto ejecuta `python -m http.server 8000 --bind 127.0.0.1` y abre `http://127.0.0.1:8000`. La versión de consola usa Node.js 20+: `node cli.mjs --demo`, `node cli.mjs toma.bvh cm` y `node --test`. Consulta [el formato y sus límites](FORMAT.md).

No lee VRM ni video directamente. Los apoyos sin anotación se estiman para suelo plano: las escaleras, los giros de puntas y los pasos deliberadamente arrastrados merecen revisión manual. Un informe sin alertas no certifica una toma.
