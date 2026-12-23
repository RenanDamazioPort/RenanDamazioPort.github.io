# Avatar 3D

Modelo gerado no TRELLIS a partir das 3 vistas do avatar e montado no Blender por script.

- `trellis-original.glb`: modelo cru do TRELLIS (frente, perfis, boné e camisa).
- `build_avatar.py`: cria os óculos, as pálpebras (`blink_L`, `blink_R`), o sorriso (`smile`) e os ossos (`root`, `neck`, `head`).
- `avatar-rig.blend`: resultado para abrir e ajustar no Blender.
- `render_estados.py` / `render_poster.py`: renders de conferência e a imagem de espera do site.

## Regerar

```bash
pip install bpy                     # Blender como módulo Python (5.x)
python3 src/avatar-3d/build_avatar.py -- src/avatar-3d/trellis-original.glb /tmp/avatar-rig.glb src/avatar-3d/avatar-rig.blend
npx @gltf-transform/cli optimize /tmp/avatar-rig.glb assets/avatar/renan-avatar.glb --compress meshopt --texture-compress webp --texture-size 1024 --simplify false --join false --instance false
```

No site, `src/ts/avatar.ts` (three.js) controla piscar, sorriso, cabeça seguindo o mouse, olhar para baixo na rolagem e giro de 360°.
