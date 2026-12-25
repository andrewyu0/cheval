# [![Le Cheval — close-up of the bronze surface with a wireframe overlay](.github/le-cheval.png)](https://andrewyu.co/cheval/)

*Hand-built by a very large number of matrix multiplications.*

[Open the interactive study](https://andrewyu.co/cheval/) · [View the history](https://github.com/andrewyu0/cheval/commits/main/)

An interactive, procedural 3D study of Raymond Duchamp-Villon’s *Le Cheval* (*The Horse*, 1914). When the page loads, JavaScript builds the V7 mesh of 273,060 triangles from curves, outlines and cross-sections defined in [le-cheval.mjs](le-cheval.mjs). There are no runtime libraries, remote assets, or build steps.

The reconstruction uses photographs of several casts. The 1966 Houston bronze sets the bounding dimensions of the model at 1.53035 × 1.4986 × 0.95885 m in x/y/z order (width, height, depth). The internal forms, camera angles and lighting are inferred. This independent study uses no museum scan data and does not reproduce any cast exactly. [Reconstruction notes](RECONSTRUCTION.md) describe the individual forms and assumptions.

## Explore

| Action | Controls |
| --- | --- |
| Orbit | Drag, use the arrow keys on the focused canvas, or select Rotate |
| Zoom | Pinch, use the + and − controls or keys, or hold Ctrl or ⌘ and scroll over a detail |
| Pan | Shift-drag or move two fingers together |
| Inspect | Choose a viewpoint, toggle Clay, or combine Surface, Wireframe and Grid |
| See through the mesh | Select XRAY for edges and grid. Select it again to restore the previous layers |
| Start over | Reset restores View A, the bronze surface and the original zoom |

Fullscreen expands the viewer in the page when native fullscreen is unavailable. Study notes includes the controls and reference links.

## Run and check locally

From the repository root, serve the files and open [localhost](http://127.0.0.1:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

The viewer requires JavaScript and WebGL. Run `node --test` with Node.js 18 or newer. The tests check the triangle count, finite vertex data, dimensions, edge layout, camera controls, gesture math, display modes, XRAY restoration and fullscreen state with a mock WebGL context. For a browser check, exercise the controls above on desktop and touch, check all seven views, and verify that the canvas refits when entering and leaving fullscreen.

The optional `node scripts/export-mesh.cjs` writes a local, ignored `mesh.bin` for the CPU rasterizer. Each vertex contains seven float32 values in x, y, z, nx, ny, nz, tone order. The site loads no mesh file.

## Reference evidence

- [Museum of Fine Arts, Houston — The Large Horse](https://emuseum.mfah.org/objects/975/the-large-horse) gives the dimensions of the 1966 monumental bronze.
- [Smarthistory — Duchamp-Villon, Horse](https://www.youtube.com/watch?v=JAe14gwSvIU) shows the Chicago bronze from several angles.
- [MoMA — The Horse](https://www.moma.org/collection/works/81482) documents the cast from about 1930–31.
- [Walker Art Center — Le grand cheval](https://walkerart.org/collections/artworks/le-grand-cheval-the-large-horse) documents a further version.
- [Centre Pompidou — Le Cheval, étude](https://www.centrepompidou.fr/fr/ressources/oeuvre/ce96Ea) identifies two plaster elements used for casting in 1914.
- [Sailko — Chicago bronze, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Raymond_duchamp-villon,_cavallo,_1914,_01.jpg) is a photographic reference under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).

## Rights and provenance

The title image shows this viewer with Surface and Wireframe enabled. The repository links to the reference photographs and videos and contains no third-party model files. The Centre Pompidou identifies its 1914 plaster study as public domain and credits the photographs separately. Each linked photograph, video and catalogue remains subject to its own terms. No additional reuse license is granted here for the code or reconstructed mesh.

The first eight commits come directly from the supplied Git bundle. V1–V7 are archived source snapshots replayed by the exporter, followed by documentation and tests. Their commit timestamps reflect that export. [Revisions](REVISIONS.md) records the approximate original release times. Later commits retain the V7 geometry and add viewer improvements.
