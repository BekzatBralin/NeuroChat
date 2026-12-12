// NeuroChat — акцентный градиент под цвет выбранной модели.
// Берёт color_class текущей модели и выставляет CSS-переменные
// на <html>; theme.css собирает из них градиент. Логику чата не трогает.
import { watch } from 'vue';
import { state, MODELS } from '../services/config.js';

const root = document.documentElement;
const VARS = ['--m-a', '--m-b', '--m-rgb', '--m-a-l', '--m-b-l', '--m-rgb-l'];

function hexToHsl(hex) {
    const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex || '').trim());
    if (!m) return null;
    let h = m[1];
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const r = parseInt(h.slice(0, 2), 16) / 255;
    const g = parseInt(h.slice(2, 4), 16) / 255;
    const b = parseInt(h.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const l = (max + min) / 2;
    let hue = 0, s = 0;
    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === r) hue = (g - b) / d + (g < b ? 6 : 0);
        else if (max === g) hue = (b - r) / d + 2;
        else hue = (r - g) / d + 4;
        hue *= 60;
    }
    return { h: hue, s, l };
}

function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x]
        : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return [r, g, b].map(v => Math.round((v + m) * 255));
}

function contrastWithWhite(rgb) {
    const lin = rgb.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    const lum = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
    return 1.05 / (lum + 0.05);
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const css = ([r, g, b]) => `rgb(${r}, ${g}, ${b})`;

function apply(hex) {
    const hsl = hexToHsl(hex);
    // Нет цвета или он почти серый — остаётся фирменный фиолетовый.
    if (!hsl || hsl.s < 0.15) {
        VARS.forEach(v => root.style.removeProperty(v));
        return;
    }
    const { h, s, l } = hsl;
    // Вторая точка градиента: сдвиг оттенка. Тёплые (красный, оранжевый,
    // жёлтый) уводим к красно-розовому, остальные — дальше по кругу.
    const h2 = h <= 75 ? h - 32 : h + 38;
    const sat = clamp(s, 0.5, 0.92);

    // Тёмная тема: цвет модели как есть, если он не слишком тёмный/светлый.
    const lD = clamp(l, 0.6, 0.76);
    const a = hslToRgb(h, sat, lD);
    const b = hslToRgb(h2, sat, lD);

    // Светлая тема: темним, пока белый текст на цвете читается.
    const satL = clamp(s, 0.5, 0.8);
    const darkEnough = (h0) => {
        let lv = 0.55;
        while (lv > 0.25 && contrastWithWhite(hslToRgb(h0, satL, lv)) < 3.6) lv -= 0.02;
        return hslToRgb(h0, satL, lv);
    };
    const aL = darkEnough(h);
    const bL = darkEnough(h2);

    root.style.setProperty('--m-a', css(a));
    root.style.setProperty('--m-b', css(b));
    root.style.setProperty('--m-rgb', a.join(', '));
    root.style.setProperty('--m-a-l', css(aL));
    root.style.setProperty('--m-b-l', css(bL));
    root.style.setProperty('--m-rgb-l', aL.join(', '));
}

watch(() => MODELS[state.model]?.cls, apply, { immediate: true });
