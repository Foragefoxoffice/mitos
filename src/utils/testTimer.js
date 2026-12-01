// Value the test timer should (re)start from, or null to keep it stopped.
// Once time has run out the clock must never restart — before, a failed
// auto-submit left the test open and the timer effect reset it to full time.
export function timerStartValue({ timeLeft, totalTime, timeUp }) {
  if (timeUp) return null;
  return timeLeft === 0 ? totalTime : timeLeft;
}
