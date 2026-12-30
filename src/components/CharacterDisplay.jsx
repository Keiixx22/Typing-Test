import { useLayoutEffect, useRef } from "react";
import { getCharClass } from "../utils/typingHelpers";

function CharacterDisplay({ characters, typedText }) {
  const viewport = useRef(null);
  useLayoutEffect(() => {
    const container = viewport.current;
    const cursor = container.querySelector('[aria-current="true"]');
    if (cursor) {
      const lineHeight = parseFloat(getComputedStyle(container).lineHeight);
      container.scrollTop = Math.max(0, cursor.offsetTop - lineHeight);
    }
  }, [typedText]);

  const words = [];
  let currentWord = [];

  characters.forEach((char) => {
    if (char === " ") {
      words.push(currentWord);
      currentWord = [];
    } else {
      currentWord.push(char);
    }
  });
  words.push(currentWord);

  let globalIndex = 0;

  return (
    <div ref={viewport} className="relative w-full max-w-3xl h-[4.875em] overflow-hidden flex flex-wrap content-start leading-relaxed">
      {words.map((word, wordIndex) => {
        const isLastWord = wordIndex === words.length - 1;

        return (
          <span key={wordIndex} className="inline-flex">
            {word.map((x) => {
              const z = globalIndex;
              globalIndex++;
              const isCurrent = z === typedText.length;
              return (
                <span
                  aria-current={isCurrent} key={z}
                  className={`${getCharClass(x, z, typedText)} whitespace-pre ${
                    isCurrent ? "border-l-2 border-yellow-400 animate-pulse" : ""
                  }`}
                >
                  {x}
                </span>
              );
            })}

            {!isLastWord &&
              (() => {
                const z = globalIndex;
                globalIndex++;
                const isCurrent = z === typedText.length;
                return (
                  <span
                    aria-current={isCurrent} key={`space-${wordIndex}`}
                    className={`${getCharClass(" ", z, typedText)} whitespace-pre ${
                      isCurrent ? "border-l-2 border-yellow-400 animate-pulse" : ""
                    }`}
                  >
                    {" "}
                  </span>
                );
              })()}
          </span>
        );
      })}
    </div>
  );
}

export default CharacterDisplay;