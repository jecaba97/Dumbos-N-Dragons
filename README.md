# Dumbos N' Dragons — Fichas D&D 5e (2024)

Aplicación web **Mobile-First (PWA)** completamente en español para crear, editar y jugar con fichas de personajes de **Dungeons & Dragons 5e (Reglas revisadas de 2024)**, con estética *Pen & Paper* (papel blanco, tinta negra y rojo intenso), persistencia local (`localStorage` + exportar/importar `.json` con `schemaVersion: 1`) y soporte offline para mesa.

## Características principales

- **Reglas D&D 2024:** Bonificadores de atributo por Trasfondo (`+2/+1` o `+1/+1/+1`), Dotes de Origen en nivel 1, Inspiración Heroica en cabecera, Maestrías de Armas 2024, Descanso Corto y Descanso Largo (recuperación completa de Dados de Golpe).
- **Motor de cálculos automáticos en tiempo real:** Bonificador de competencia, modificadores, 6 salvaciones, 18 habilidades (competencia, pericia y media competencia), Percepción Pasiva, Iniciativa (con soporte para *Alerta*), CA automática o manual, PG dinámicos (*Duro*, *Enano*), CD y ataque de conjuros y espacios de conjuro (lanzadores completos, semilanzadores 2024 y Magia de Pacto).
- **Gestor de personajes (límite de 3 fichas):** Tarjetas con modal de acción (*Jugar*, *Editar*, *Subir de nivel*, *Exportar JSON*, *Eliminar*).
- **Doble creación y subida de nivel:** Asistente guiado de 6 pasos (Array estándar, Compra de puntos 27 pts o Manual), modo Edición Libre y Asistente de Subida de Nivel dedicado.
- **Forja (Homebrew):** Crea, edita y elimina tus propias Clases, Especies, Dotes y Armas, integradas automáticamente en el asistente, la ficha y la exportación JSON.
- **Lanzador de dados flotante:** Ventaja / Normal / Desventaja, dados rápidos (`d4`–`d100`), fórmulas libres (`2d6+4`, `4d6kh3`) e historial con resaltado de críticos (20) y pifias (1).

## Desarrollo y compilación

```bash
npm install
npm run dev
npm run build
```

## Despliegue en GitHub Pages

El proyecto incluye el workflow `.github/workflows/deploy.yml` configurado con `base: '/Dumbos-N-Dragons/'`. En GitHub, activa **Settings → Pages → Source: GitHub Actions**.
