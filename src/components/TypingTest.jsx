import { useState, useRef, useEffect } from "react";
import {
  getRandomSentence,
  calculateWpm,
  calculateAccuracy,
} from "../utils/typingHelpers";
import { sentences } from "../data/sentences";
import CharacterDisplay from "./CharacterDisplay";
import ResultCard from "./ResultCard";
import RestartButton from "./RestartButton";

const fallbackWords = sentences.join(" ").split(" ");

function createPrompt(words) {
  return Array.from({ length: 30 }, () => getRandomSentence(words)).join(" ");
}

function TypingText() {
  const [typedText, setTypedText] = useState("");
  const [targetText, setTargetText] = useState("");
  const [duration, setDuration] = useState(30);
  const [deadline, setDeadline] = useState(null);
  const [remaining, setRemaining] = useState(duration);
  const finished = remaining === 0;
  const wpm = finished
    ? calculateWpm(typedText.length, deadline - duration * 1000, deadline)
    : null;
  const inputRef = useRef(null);
  const [totalTyped, setTotalTyped] = useState(0);
  const [totalCorrect, setTotalCorrect] = useState(0);

  const [words, setWords] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    let active = true;

    async function loadWords() {
      try {
        const response = await fetch(
          "https://raw.githubusercontent.com/monkeytypegame/monkeytype/master/frontend/static/languages/english_1k.json",
          { signal: controller.signal },
        );
        if (!response.ok) throw new Error("Word list unavailable");
        const data = await response.json();
        if (!Array.isArray(data.words) || !data.words.length) {
          throw new Error("Empty word list");
        }
        return data.words;
      } catch {
        return fallbackWords;
      } finally {
        clearTimeout(timeout);
      }
    }

    loadWords().then((loadedWords) => {
      if (!active) return;
      setWords(loadedWords);
      setTargetText(createPrompt(loadedWords));
    });

    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  useEffect(() => {
    if (deadline === null || finished) return;
    const interval = setInterval(() => {
      setRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    }, 100);
    return () => clearInterval(interval);
  }, [deadline, finished]);

  const accuracy = finished ? calculateAccuracy(totalCorrect, totalTyped) : null;

  function restart(seconds = duration) {
    setDuration(seconds);
    setRemaining(seconds);
    setDeadline(null);
    if (!targetText) return;
    setTargetText(createPrompt(words));
    setTypedText("");
    setTotalTyped(0);
    setTotalCorrect(0);
    inputRef.current.focus();
  }

  return (
    <div
      className="text-2xl tracking-wide relative min-h-screen p-8 bg-neutral-900 text-white flex flex-col items-center justify-center"
      style={{ fontFamily: "'JetBrains Mono', monospace" }}
      onClick={() => {
        inputRef.current.focus();
      }}
    >
      <h1 className="text-neutral-500 text-sm uppercase tracking-widest mb-2">
        Typing Test
      </h1>
      <div role="group" aria-label="Test duration" className="flex gap-1 mb-3 text-base">
        {[15, 30, 60, 120].map((seconds) => (
          <button
            key={seconds}
            aria-pressed={duration === seconds}
            aria-label={seconds + " seconds"}
            onClick={() => restart(seconds)}
            className="px-3 py-2 text-neutral-400 hover:text-white aria-pressed:text-yellow-400"
          >
            {seconds}
          </button>
        ))}
      </div>
      <div role="timer" aria-label="Seconds remaining" className="mb-6 text-yellow-400 tabular-nums">
        {remaining}
      </div>
      {targetText === "" ? (
        <p>Loading...</p>
      ) : (
        <CharacterDisplay characters={targetText.split("")} typedText={typedText} />
      )}
      <input
        ref={inputRef}
        readOnly={!targetText || wpm !== null}
        maxLength={targetText.length}
        onKeyDown={(event) => {
          if (
            event.key === "Tab" &&
            !event.shiftKey &&
            !event.ctrlKey &&
            !event.altKey &&
            !event.metaKey
          ) {
            event.preventDefault();
            if (!event.repeat) restart();
          }
        }}
        onChange={(e) => {
          if (!targetText || finished) return;
          const now = Date.now();
          if (deadline !== null && now >= deadline) {
            setRemaining(0);
            return;
          }

          const value = e.target.value;
          if (deadline === null) setDeadline(now + duration * 1000);

          if (value.length > typedText.length) {
            let correct = 0;
            for (let index = typedText.length; index < value.length; index++) {
              if (value[index] === targetText[index]) correct++;
            }
            setTotalTyped(totalTyped + value.length - typedText.length);
            setTotalCorrect(totalCorrect + correct);
          }

          if (value.length === targetText.length) {
            setTargetText(targetText + " " + createPrompt(words));
          }
          setTypedText(value);
        }}
        type="text"
        value={typedText}
        className="absolute opacity-0 border border-black"
        autoFocus
      />
      <ResultCard wpm={wpm} accuracy={accuracy} />
      <RestartButton onRestart={() => restart()} />
    </div>
  );
}

export default TypingText;
