export type View = (root: HTMLElement) => (() => void) | void;

let rerenderFn: () => void = () => {};
export const onRerender = (fn: () => void): void => { rerenderFn = fn; };
/** Draw the current screen again, e.g. for another round or after a language change. */
export const rerender = (): void => rerenderFn();
export const goHome = (): void => { location.hash = '#/'; };
