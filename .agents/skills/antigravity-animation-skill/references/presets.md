# Animation Presets & Easing Tokens

Copy-paste CSS patterns tailored for Cooked CV (Interland floating-island backdrop + turn-based boss fight feedback).

## Easing tokens

```css
:root {
  --ease-snappy: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-pop: cubic-bezier(0.34, 1.56, 0.64, 1);
  --ease-ambient: cubic-bezier(0.45, 0.05, 0.55, 0.95);
}
```

## Ambient world motion

```css
@keyframes island-float {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-10px);
  }
}

@keyframes wind-drift {
  0% {
    transform: translateX(-12%);
    opacity: 0;
  }
  15%, 85% {
    opacity: 0.7;
  }
  100% {
    transform: translateX(112%);
    opacity: 0;
  }
}

@keyframes world-enter {
  from {
    opacity: 0;
    transform: translateX(18px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateX(0) scale(1);
  }
}
```

## Origami gold triangle loader (`#FFB800`)

```css
@keyframes origami-tumble {
  0%, 100% {
    transform: translateY(0) rotate(0deg);
  }
  45% {
    transform: translateY(-24px) rotate(120deg);
  }
  75% {
    transform: translateY(0) rotate(240deg);
  }
}

@keyframes shadow-pulse {
  0%, 100% {
    transform: scaleX(1);
    opacity: 0.28;
  }
  45% {
    transform: scaleX(0.55);
    opacity: 0.14;
  }
}
```

## Combat juice

```css
@keyframes lunge-right {
  0%, 100% { transform: translateX(0); }
  45% { transform: translateX(18px); }
}

@keyframes lunge-left {
  0%, 100% { transform: translateX(0); }
  45% { transform: translateX(-18px); }
}

@keyframes hurt-flash {
  0%, 100% { filter: brightness(1); transform: translateX(0); }
  30% { filter: brightness(1.8) saturate(2); transform: translateX(-8px); }
  65% { filter: brightness(0.8); transform: translateX(6px); }
}

@keyframes screen-shake {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-8px); }
  40% { transform: translateX(8px); }
  60% { transform: translateX(-5px); }
  80% { transform: translateX(5px); }
}

@keyframes crit-pop {
  0% { opacity: 0; transform: scale(0.85); }
  30% { opacity: 1; transform: scale(1.04); }
  100% { opacity: 0; transform: scale(1.1); }
}

@keyframes pop-in {
  from { opacity: 0; transform: translateY(6px) scale(0.96); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
```

## Reduced-motion guard

Always disable decorative bounce, shake, and ambient drift for users who prefer reduced motion:

```css
@media (prefers-reduced-motion: reduce) {
  .island-float,
  .wind-drift,
  .origami-tumble,
  .shadow-pulse,
  .do-shake,
  .crit-flash,
  .anim-lunge-right,
  .anim-lunge-left,
  .anim-hurt,
  .meme-card {
    animation: none !important;
  }
}
```
