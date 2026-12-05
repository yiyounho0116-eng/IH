/** Speech metrics computed in the browser from the recorded audio signal. */
export type SpeechMetrics = {
  duration_sec: number;
  speaking_time_sec: number;
  silence_ratio: number;
  long_pause_count: number;
  longest_pause_sec: number;
};
