"use client";

import { useSyncExternalStore } from "react";
import { getSpeechRecognition } from "@/features/recording/speech-recognition";

const subscribe = () => () => {};

/** Whether the browser has built-in speech recognition. Assumes yes during server render. */
export function useSpeechSupport(): boolean {
  return useSyncExternalStore(subscribe, () => getSpeechRecognition() !== null, () => true);
}
