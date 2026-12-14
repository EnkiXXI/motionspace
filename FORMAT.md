# Tracking format and checks

The JSON container is `{"schema":1,"fps":30,"frames":[...]}`. Supply at least three frames (one example frame below; repeat or vary it to form a clip). World axes are Y-up; lengths are in meters.

```json
{"joints":{"hips":[0,1,0],"neck":[0,1.5,0],"head":[0,1.65,0],"leftKnee":[0.1,0.5,-0.12],"leftFoot":[0.15,0,-0.12],"rightKnee":[0.1,0.5,0.12],"rightFoot":[0,0,0.12]},"contacts":["leftFoot"],"headForward":[1,0,0]}
```

Joint keys in frame 0 define available channels and must remain finite throughout. Additional joints are ignored by the analysis. Set both feet in contacts when both are planted; use [] in the air; omit contacts when not labeled. Report frames are zero-based. Times are seconds relative to the first frame. Default heuristics:
- Foot slide: at least 0.12 s of contiguous contact, 2.5 cm traveled, and average horizontal speed at least 12 cm/s. Without annotations, motion near the lowest observed Y and with small vertical velocity is treated as contact; jumps, uneven ground and foot pivots can produce misleading results.
- Knee jump: knee flexion changes more than 430°/s. Uses the hips as an approximation of the leg's upper endpoint. Consecutive threshold crossings are grouped.
- Head jitter: at least two direction reversals faster than 70°/s within short neighboring intervals. Prefers forward vectors; the head–neck fallback cannot detect rotation around that axis.

`analyze(data, options)` accepts numeric overrides for `footSpeed`, `footTravel`, `minSlide`, `groundBand`, `maxVertical`, `kneeRate`, `headRate`, and `minHeadReversals`. Keep the original animation for provenance; do not interpret these thresholds as publication standards.
