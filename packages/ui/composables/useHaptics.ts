// Micro haptics on phones (20.12.2026, user: «микро вибрации в мобилке когда отправляем чат или нам он отвечает").
// Android / Chrome: the Vibration API. iPhone Safari has no Vibration API; there a hidden native switch
// (<input type="checkbox" switch>, iOS 18+) is toggled — iOS plays its own light tick for it. Elsewhere it's silent.
// Only on touch screens; nothing on desktop.

type Pattern = number | number[];

let sw: HTMLLabelElement | null = null;
function iosTick() {
  if (!sw) {
    const label = document.createElement('label');
    label.setAttribute('aria-hidden', 'true');
    label.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden';
    const input = document.createElement('input');
    input.type = 'checkbox'; input.tabIndex = -1; input.setAttribute('switch', '');
    label.appendChild(input);
    document.body.appendChild(label);
    sw = label;
  }
  sw.click();
}

const touch = () => typeof window !== 'undefined' && matchMedia('(pointer: coarse)').matches;
const isIOS = () => typeof navigator !== 'undefined' && (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

function play(pattern: Pattern) {
  if (!touch()) return;
  if (typeof navigator.vibrate === 'function' && !isIOS()) { try { navigator.vibrate(pattern); } catch { /* blocked: stay silent */ } return; }
  if (!isIOS()) return;
  // iOS: one native tick per pulse (pulses = the odd entries of the pattern)
  const p = Array.isArray(pattern) ? pattern : [pattern];
  let at = 0;
  p.forEach((ms, i) => { if (i % 2 === 0) setTimeout(iosTick, at); at += ms; });
}

export function useHaptics() {
  return {
    /** you sent a question */
    send: () => play(12),
    /** the first words of the answer arrived */
    start: () => play(6),
    /** the answer is complete */
    done: () => play([8, 70, 14]),
    /** stopped, refused or failed — one firmer, lower tap */
    alert: () => play([18, 60, 18]),
  };
}
