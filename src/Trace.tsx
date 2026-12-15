import { useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
export function Trace() {
  const [step, set] = useState(0);
  const [l, r, m] = [
    [0, 8, 4],
    [5, 8, 6],
    [7, 8, 7],
  ][step];
  return (
    <section className="trace" id="trace">
      <div>
        <small>01 / SEARCH</small>
        <h2>Find 42</h2>
        <p aria-live="polite">
          {
            [
              "Start in the middle. 18 is too small.",
              "31 is still too small. Keep the right side.",
              "Found at index 7 in three comparisons.",
            ][step]
          }
        </p>
      </div>
      <div className="numbers">
        {[2, 5, 9, 13, 18, 25, 31, 42, 58].map((n, i) => (
          <b key={i} className={i === m ? "mid" : i < l || i > r ? "gone" : ""}>
            {n}
          </b>
        ))}
      </div>
      <button onClick={() => set((step + 1) % 3)}>
        {step === 2 ? (
          <>
            Replay <RotateCcw />
          </>
        ) : (
          <>
            Next step <ArrowRight />
          </>
        )}
      </button>
    </section>
  );
}
