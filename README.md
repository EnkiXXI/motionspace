# MotionSpace

MotionSpace ships the MotionCheck detector. It flags moments worth a second look in humanoid animations: a foot that moves during contact, an abrupt knee-angle change, and rapid alternating head movement. It reports the frame, time, measured value and affected joint. It does not change your animation.

**[Open the demo](https://enkixxi.github.io/motionspace/)** · [Leer en español](README.es.md)

## Run locally

No runtime dependencies. With Python, run `python -m http.server 8000 --bind 127.0.0.1` from this folder, then open `http://127.0.0.1:8000`. The built-in comparison shows two procedurally generated walks. Scrub, play, or select a finding to jump to it. Imported files are processed in your browser; the app has no upload, analytics or external runtime assets.

The same checks also run with Node.js 20+. The Node package is \`@enkixxi/motionspace\`; the downloadable tarball is attached to the [GitHub release](https://github.com/EnkiXXI/motionspace/releases/latest). After installing that tarball, run \`npx --no-install motionspace --demo\`. No npm registry publication is needed for the demo. To run from source:

```sh
node cli.mjs --demo
node cli.mjs path/to/walk.bvh cm
node cli.mjs path/to/tracking.json
node --test
```

## Inputs and limits

- **BVH:** standard hierarchy and declared Euler channel order, Y up and selected units (centimeters by default; choose meters or millimeters if appropriate). Common Hips, Head, LeftLeg/RightLeg, and LeftFoot/RightFoot names are mapped. For custom names call `parseBVH(text, scale, mapping)` from code. Direct VRM or video ingestion is out of scope for this release.
- **Tracking JSON:** schema number 1; specify fps and a frames array. A hip and any available joint coordinates are in world space, Y up, in meters. Optional contacts list which feet are planted in a frame. An omitted list uses a flat-floor heuristic; an empty list means no contact. Optional `headForward` improves rotational checks; otherwise the head–neck axis is used.
- Checks assume mostly upright motion on flat ground. Stairs, intentional slides and stylized movement may need explicitly annotated contacts or different thresholds. Knee angle uses the hips as an approximate proximal point, not medical-grade biomechanics. The demo validates detection on synthetic clips, not motion-capture accuracy or real-world error rates. Partial coverage is reported explicitly. For details see [the data format](FORMAT.md).

Built by **Enki Space Studios** · MIT licensed source · no proprietary avatars or footage in this repository.
