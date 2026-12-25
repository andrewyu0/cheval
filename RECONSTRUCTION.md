# LE CHEVAL V7 geometry notes
Manual photo-referenced study, not a scan. Original 1914 model; references include different bronze casts. Houston catalogue dimensions are the sole physical scale anchor.

- Studio reverse image: 6 cross-sections describe the broad descending cowl. Each reverseRows row contains upper xyz, lower xyz and cross-sectional bulge. reverseCowlRaw generates the main sweep; reverseCowl switches to a straight loft at s=.81, sharing boundary at the terminal facet.
- crownOutline: 18 interpreted landmarks in xyz; shared outer and concave surfaces. Projected contour is based on reverse photo; depth is estimated.
- castArm, castFrame, pendant, hood, belly, core, cheekSaddle: explicitly editable sectional curves. No image-to-3D or trained reconstruction pipeline.
- All generated positions independently normalized to MFAH catalogue envelope of 1.53035 x 1.4986 x .95885 m. Correct bounding box does not prove internal scale or shape.
- scripts/export-mesh.cjs obtains exact mesh from JS via mocked document; scripts/raster.cpp projects and shades mesh (CPU approximation to WebGL). scripts/viewer.test.cjs checks finite geometry, exact envelope, line buffer layout, and viewer toggles. No calibrated camera poses or silhouette error optimization.
- For public distribution, use the independent geometry/viewer files and source citations. Review copyright/licences before publicly republishing reference photos; private chat excerpts and personal uploads should not be transferred automatically.
