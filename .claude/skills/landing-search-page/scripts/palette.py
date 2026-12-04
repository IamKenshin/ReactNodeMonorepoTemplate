#!/usr/bin/env python3
"""WCAG contrast check and AA-passing shades for a brand color.

Usage: python3 palette.py "#20ad13" [--page "#f3f8f6"]

Prints the contrast of white and of dark ink on the color, then a darker and lighter scale with
contrast against white for each step, marking the first shade that passes AA (4.5:1) for white
text. Use that shade for buttons with white text and colored numbers on white.
"""
import argparse
import colorsys
import sys


def parse_hex(value: str) -> tuple[float, float, float]:
    h = value.strip().lstrip('#')
    if len(h) == 3:
        h = ''.join(c * 2 for c in h)
    if len(h) != 6:
        sys.exit(f'not a hex color: {value}')
    return tuple(int(h[i : i + 2], 16) / 255 for i in (0, 2, 4))  # type: ignore[return-value]


def to_hex(rgb: tuple[float, float, float]) -> str:
    return '#' + ''.join(f'{round(max(0, min(1, c)) * 255):02x}' for c in rgb)


def luminance(rgb: tuple[float, float, float]) -> float:
    def channel(c: float) -> float:
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    r, g, b = (channel(c) for c in rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(a, b) -> float:
    la, lb = sorted((luminance(a), luminance(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def shade(rgb, lightness: float):
    h, _, s = colorsys.rgb_to_hls(*rgb)
    return colorsys.hls_to_rgb(h, lightness, s)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('color')
    parser.add_argument('--page', default='#ffffff', help='page background to check against')
    args = parser.parse_args()

    base = parse_hex(args.color)
    white = (1.0, 1.0, 1.0)
    ink = shade(base, 0.12)
    page = parse_hex(args.page)

    print(f'{to_hex(base)}  white text: {contrast(base, white):.2f}:1  '
          f'dark ink {to_hex(ink)}: {contrast(base, ink):.2f}:1  '
          f'on page {args.page}: {contrast(base, page):.2f}:1')
    print('AA needs 4.5:1 for normal text, 3:1 for large text (24px, or 18.7px bold) and UI parts.\n')

    _, base_l, _ = colorsys.rgb_to_hls(*base)
    print('step  hex       on white  note')
    first_pass = None
    steps = [('100', 0.94), ('200', 0.85), ('300', 0.72)]
    steps += [('500', base_l)]
    steps += [(str(600 + i * 50), base_l * (1 - 0.08 * (i + 1))) for i in range(6)]
    steps += [('900', 0.12)]
    for name, lightness in steps:
        rgb = base if name == '500' else shade(base, lightness)
        c = contrast(rgb, white)
        note = 'base' if name == '500' else ''
        if c >= 4.5 and first_pass is None and lightness <= base_l:
            first_pass = to_hex(rgb)
            note = (note + ' ' if note else '') + '<- first AA shade for white text'
        print(f'{name:>4}  {to_hex(rgb)}  {c:5.2f}:1   {note}')
    if first_pass:
        print(f'\nUse {first_pass} (or darker) for white-text buttons and colored numbers on white.')


if __name__ == '__main__':
    main()
