import { createContext, useContext } from "react";
import { useStore } from "zustand";
import {
  useCoffeeCartStore,
  type CoffeeCartState,
  type LocalCartLine,
  buildSubmitCartPayload,
} from "./useCoffeeCartStore";

export const MenuCart = createContext(useCoffeeCartStore);
export function useMenuCart<T>(selector: (state: CoffeeCartState) => T) {
  return useStore(useContext(MenuCart), selector);
}

const key = "jozo.board.attempt";
type Attempt = { scope: string; requestId: string; cart: { lines: LocalCartLine[] } };

export function readAttempt(scope: string): Attempt | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) || "null");
    if (
      value?.scope === scope &&
      typeof value.requestId === "string" &&
      Array.isArray(value.cart?.lines)
    )
      return value;
  } catch {
    /* Never fall back to a different scope. */
  }
  return null;
}

export function prepareAttempt(scope: string, lines: LocalCartLine[]) {
  const previous = readAttempt(scope);
  const cart = buildSubmitCartPayload(lines);
  if (previous && JSON.stringify(previous.cart) === JSON.stringify(cart)) return previous;
  const attempt = { scope, requestId: crypto.randomUUID(), cart };
  // Persist before sending. If sessionStorage is unavailable do not risk a non-retryable request.
  sessionStorage.setItem(key, JSON.stringify(attempt));
  return attempt;
}

export function forgetAttempt(scope: string, id?: string) {
  const previous = readAttempt(scope);
  if (previous && (!id || previous.requestId === id)) sessionStorage.removeItem(key);
}
