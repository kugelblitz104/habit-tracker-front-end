type Rgb = [number, number, number];

const WHITE: Rgb = [255, 255, 255];

const parseHex = (color: string): Rgb | null => {
    const hex = /^#([0-9a-f]{6})$/i.exec(color)?.[1];
    if (!hex) return null;
    const value = parseInt(hex, 16);
    return [value >> 16, (value >> 8) & 255, value & 255];
};

const toHex = (rgb: number[]): string =>
    '#' +
    rgb
        .map((channel) => Math.round(Math.min(Math.max(channel, 0), 255)))
        .map((channel) => channel.toString(16).padStart(2, '0'))
        .join('');

const blend = (a: number[], b: number[], share: number): Rgb =>
    a.map((value, i) => value * share + b[i]! * (1 - share)) as Rgb;

/**
 * CSS `color-mix(in srgb, a share, b)` for React Native, which cannot mix colours itself.
 * `share` is a 0-1 fraction. Returns `a` unchanged when either colour is not `#rrggbb`.
 */
export const mixColors = (a: string, share: number, b: string): string => {
    const [first, second] = [parseHex(a), parseHex(b)];
    return first && second ? toHex(blend(first, second, share)) : a;
};

const toOklab = (rgb: Rgb): Rgb => {
    const [r, g, b] = rgb.map((channel) => {
        const c = channel / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }) as Rgb;
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
        0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
        1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
        0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
    ];
};

const fromOklab = ([lightness, a, b]: Rgb): number[] => {
    const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
    ].map((c) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));
};

/** The web app's `color-mix(in oklab, color 55%, white)`: a stored colour made readable as text. */
export const legibleOnDark = (color: string): string => {
    const rgb = parseHex(color);
    return rgb ? toHex(fromOklab(blend(toOklab(rgb), toOklab(WHITE), 0.55))) : color;
};
