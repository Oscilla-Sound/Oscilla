"""Janggu (장구) jangdan patterns (12/8: one bar = 12 eighth notes = 4 beats, one beat = dotted quarter).

Gueum (구음) → note: deong (덩) B1, kung (쿵) C2, gung (궁) C#2, deok (덕) D2, byeonjuk deok (변죽 덕) E2. "gi" (기) is a very light deok.
"deong gideok kung deok": per beat deong · gideok · kung · deok. In gideok, "gi" is on the beat and "deok" on the next eighth (the swaying gutgeori feel).
Each function returns a list of (position in the bar in eighths, note, length in eighths, velocity, articulation).
"""
DEONG, KUNG, GUNG, DEOK, EDGE = "B1", "C2", "C#2", "D2", "E2"
GI = 0.28  # "gi" velocity (about 0.4× deok)


def gutgeori(kind="a", k=1.0):
    """Gutgeori (굿거리). a = deong gideok kung deok, b = kung gideok kung deoreoreoreo, c = deong gideok kung gideok (a little fill)."""
    if kind == "a":
        return [(0, DEONG, 3, 0.85 * k, "accent"), (3, DEOK, 1, GI * k, None), (4, DEOK, 2, 0.7 * k, None),
                (6, KUNG, 3, 0.68 * k, None), (9, DEOK, 3, 0.62 * k, None)]
    if kind == "b":
        return [(0, KUNG, 3, 0.72 * k, None), (3, DEOK, 1, GI * k, None), (4, DEOK, 2, 0.68 * k, None),
                (6, KUNG, 3, 0.66 * k, None), (9, DEOK, 2.8, 0.62 * k, "tremolo")]
    return [(0, DEONG, 3, 0.85 * k, "accent"), (3, DEOK, 1, GI * k, None), (4, DEOK, 2, 0.7 * k, None),
            (6, KUNG, 3, 0.66 * k, None), (9, DEOK, 1, GI * k, None), (10, DEOK, 2, 0.66 * k, None)]


def jajinmori(kind="a", k=1.0):
    """Jajinmori (자진모리): deong . deok | kung . deok | kung . deok | kung . . (b: last beat kung gi deok, leading into the next deong)."""
    out = [(0, DEONG if kind == "a" else KUNG, 2, (0.85 if kind == "a" else 0.7) * k, "accent" if kind == "a" else None),
           (2, DEOK, 1, 0.6 * k, None), (3, KUNG, 2, 0.6 * k, None), (5, DEOK, 1, 0.6 * k, None),
           (6, KUNG, 2, 0.62 * k, None), (8, DEOK, 1, 0.6 * k, None), (9, KUNG, 3 if kind == "a" else 1, 0.62 * k, None)]
    if kind == "b":
        out += [(10, DEOK, 1, GI * k, None), (11, DEOK, 1, 0.66 * k, None)]
    return out


def gutgeori_cycle(i, k=1.0):
    """When playing several jangdan in a row: a b a b … with c every fourth for a little fill."""
    return gutgeori("c" if i % 4 == 3 else ("a" if i % 2 == 0 else "b"), k)


def jajin_cycle(i, k=1.0):
    return jajinmori("b" if i % 2 == 1 else "a", k)
