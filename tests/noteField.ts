// The note field (RichField: an editable box, no longer a <textarea>) in unit tests: type replaces its text and fires
// the input event as the browser does; value reads its text back as the app does.
import { fireEvent } from '@testing-library/react';
import { fromSegs, readDom, renderSegs } from '../src/slate/richNote';

export function typeNote(el: Element, text: string) {
  renderSegs(el as HTMLElement, text ? [text] : []);
  fireEvent.input(el);
}
export const noteValue = (el: Element) => fromSegs(readDom(el as HTMLElement)).text;
