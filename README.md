# VYVU

An interactive body-centred fitness application combining exercise education, body composition visualisation, nutrition tracking and scenario exploration.

## v0.01 — Body Lab

A dependency-free browser prototype exploring the rendering foundation:
- Faceless male/female anatomical-style avatars sharing one articulated 2D rig.
- Smooth pose blending, looping exercise demonstrations and rest.
- Normal and simulated muscle-recruitment heatmap modes.
- Independently selectable muscle regions and temporary pump animation.
- Adjustable muscle and fat contour preview controls (illustrative, not measurements).

## Product architecture

1. Body engine: compatible skeletal rigs, deformable mesh or vector regions, joint constraints, exercise clips, front/rear/side views.
2. Exercise state: per-muscle activation, contraction, fatigue and transient pump; validated exercise datasets.
3. Body state: time-stamped user measurements and provenance (measured, entered, or estimated).
4. Nutrition and recovery: logged inputs and supported educational summaries, not prescriptive diet targets.
5. Projection: clearly labelled, validated scenario ranges over days to decades; no promises of specific physique changes.
6. Storage: private user data and authentication must be separate from this public source repository.

## Scientific boundaries

The first build is a visual engineering prototype. The heatmap depicts illustrative relative recruitment, not actual temperature, calorie use, force or measured EMG. Morph controls do not calculate body fat, muscle density or future gains. Future models require appropriate evidence, validation and uncertainty communication. Do not commit personal health data, credentials or API secrets.

## Run

Open `index.html` in a modern browser. For GitHub Pages, enable Pages from the main branch root in repository settings.

## Roadmap

- v0.02: improve anatomy and rig deformers, joint constraints, multiple exercise views.
- v0.03: muscle metadata, annotation anchors, movement phases and exercise editor.
- v0.04: measured profiles and logged training state.
- Later: secure data storage, nutrition log and evidence-based scenario modelling.
