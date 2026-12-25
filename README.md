# LE CHEVAL

An interactive, reference-based 3D study of Raymond Duchamp-Villon’s *Le Cheval* (*The Horse*, 1914). This is a manually constructed, procedural approximation, not a photogrammetric scan, a measured museum surrogate or a manufacturing replica. The final dimensions are normalized to the Houston monumental bronze catalogue envelope (1.53035 × 1.4986 × 0.95885 m in the model’s x/y/z axes).

## Run locally

```sh
python3 -m http.server 8000
```

Open http://localhost:8000/. There are no runtime dependencies and no external assets. The viewer requires WebGL. Drag to orbit; pinch or Ctrl/Command-scroll to zoom at the pointer; two-finger pan or Shift-drag. Buttons provide alternate views, material and mesh options. The mesh is generated procedurally in `le-cheval.mjs`. No private chat, reference screenshots, or other site code is part of this repository.

## Reference evidence

- [Museum of Fine Arts, Houston — The Large Horse](https://emuseum.mfah.org/objects/975/the-large-horse) (catalogue dimensions; monumental bronze cast 1966)
- [Smarthistory — Duchamp-Villon, The Horse](https://www.youtube.com/watch?v=JAe14gwSvIU) (Chicago walkaround, multiple angles)
- [MoMA — The Horse](https://www.moma.org/collection/works/81482) (1930–31 cast)
- [Walker Art Center — Le grand cheval](https://walkerart.org/collections/artworks/le-grand-cheval-the-large-horse)
- [Centre Pompidou — Le Cheval, étude](https://www.centrepompidou.fr/fr/ressources/oeuvre/ce96Ea) (two original plaster elements for casting, 1914)
- [Digital reference archive: Wikimedia photo of Chicago bronze](https://commons.wikimedia.org/wiki/File:Raymond_duchamp-villon,_cavallo,_1914,_01.jpg)

The above links are citations, not bundled images. Different casts and enlargements are not assumed dimensionally interchangeable. The model uses inferred geometry and approximate gallery lighting, not registered camera calibration. Public release should retain this qualification. Image copyrights/licenses are independent of any rights in the original sculpture. No license for this newly authored code or mesh is asserted here; choose one explicitly before public redistribution.

## History

This clean repository replays archived source snapshots from a private iterative study. The commit dates are the dates of the export/commit replay, not the dates of the private original activity. `REVISIONS.md` lists the earlier source-release times and actual changes. The original archived model generator and its controls are retained at each replay commit; the standalone public UI is extracted and sanitized.


## Checks and mesh output

Run `node --test` from the repository root. This exercises the renderer entrypoint using a mocked WebGL interface; it is not a substitute for manual browser QA. Generate the packed triangle stream with `node scripts/export-mesh.cjs` (writes mesh.bin locally); each record is seven little-endian float32 values (x,y,z,nx,ny,nz,tone). It is a derived interpreted mesh, not a measurement. See RECONSTRUCTION.md for the editable primitives and assumptions.
