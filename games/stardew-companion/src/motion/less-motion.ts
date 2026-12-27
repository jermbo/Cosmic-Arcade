const setting = window.matchMedia('(prefers-reduced-motion: reduce)');

/** True when the player asked their phone for less motion. Then everything changes at once. */
export const wantsLessMotion = () => setting.matches;
