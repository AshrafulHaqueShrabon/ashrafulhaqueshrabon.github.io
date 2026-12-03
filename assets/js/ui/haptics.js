// Haptics: a small vibration ("tick") when a skill tile is tapped on a phone.
//
// Android phones have the Vibration API. iPhones don't, but Safari gives a haptic tick when a
// switch checkbox (<input type="checkbox" switch>) is flipped by a real tap. Since iOS 26.5 a
// switch flipped by code no longer ticks, so on iPhones each tile gets an invisible <label> on
// top, tied to a hidden switch: the visitor's own tap flips it. Computers and other devices give
// a web page no way to vibrate, so nothing happens there.
//
// The tick comes with a completed tap, never when a finger lands on a tile to scroll the page.
// To turn the ticks off, change HAPTICS to false.

const HAPTICS = true;
const TICK_MS = 15; // length of the vibration on Android phones, in milliseconds (15 is a light tick)

const isIOS =
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const canVibrate = typeof navigator.vibrate === 'function';

/** Give an element a light haptic tick whenever it is tapped. Does nothing where that isn't possible. */
export function addTapHaptics(el) {
  if (!HAPTICS || !el) return;

  if (isIOS) {
    if (el.querySelector(':scope > .haptic-tap')) return;
    const label = document.createElement('label');
    label.className = 'haptic-tap';
    label.setAttribute('aria-hidden', 'true');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('switch', '');
    input.tabIndex = -1;
    input.className = 'haptic-switch';
    // The label passes the tap on to the switch as a second click; keep that copy to itself.
    input.addEventListener('click', (e) => e.stopPropagation());
    label.append(input);
    el.append(label);
    return;
  }

  if (!canVibrate) return;
  let byTouch = false;
  el.addEventListener('pointerdown', (e) => (byTouch = e.pointerType === 'touch' || e.pointerType === 'pen'), {
    passive: true,
  });
  el.addEventListener('click', () => {
    if (!byTouch) return; // mouse clicks on a computer: nothing to vibrate
    byTouch = false;
    try {
      navigator.vibrate(TICK_MS);
    } catch {
      /* not allowed here */
    }
  });
}
