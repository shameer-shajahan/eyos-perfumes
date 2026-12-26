/**
 * Which layout a full-screen scene uses. It depends on the shape of the screen, not only the width.
 * Keep these in step with the `stack` and `flat` variants in styles.css and the @media rules in the component styles.
 */
/** Portrait phones and tablets: everything in one column. */
export const STACK = matchMedia('(max-aspect-ratio: 11/10)');
/** Phones held sideways and small landscape windows: side by side, but compact. */
export const FLAT = matchMedia('(min-aspect-ratio: 11/10) and (max-height: 500px), (min-aspect-ratio: 11/10) and (max-width: 899px)');
