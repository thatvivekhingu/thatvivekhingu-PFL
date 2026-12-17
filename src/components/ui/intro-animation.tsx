"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { playTapSound } from "@/lib/sound";

const INTRO_LINES = {
  first: "Hey, Stranger",
  second: "You've found something different",
};

export function IntroAnimation() {
  const [shouldShow, setShouldShow] = useState(true);
  const [displayedText, setDisplayedText] = useState("");
  const [currentStep, setCurrentStep] = useState<"first" | "second">("first");
  const [isTypingDone, setIsTypingDone] = useState(false);
  const [isRevealing, setIsRevealing] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const soundPlayedRef = useRef(false);

  // Check sessionStorage on mount so returning from resume doesn't replay intro
  useEffect(() => {
    try {
      if (typeof window !== "undefined") {
        const hasSeen = sessionStorage.getItem("hasSeenIntro");
        if (hasSeen === "true") {
          setShouldShow(false);
          setIsComplete(true);
          window.dispatchEvent(new Event("introComplete"));
          return;
        }
      }
    } catch {}

    setShouldShow(true);
  }, []);

  // Smooth scroll to section if URL has a hash (e.g. from navbar navigation)
  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash) {
      const targetId = window.location.hash.replace("#", "");
      const timer = setTimeout(() => {
        const targetEl = document.getElementById(targetId);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: "smooth" });
        }
      }, 350);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleComplete = useCallback(() => {
    try {
      if (typeof window !== "undefined") {
        sessionStorage.setItem("hasSeenIntro", "true");
        document.documentElement.classList.add("has-seen-intro");
      }
    } catch {}
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("introComplete"));
    }
    setIsComplete(true);
    setShouldShow(false);
  }, []);

  const handleSkip = useCallback(() => {
    playTapSound("pop");
    handleComplete();
  }, [handleComplete]);

  // Keyboard shortcut (ESC or Space to skip) & Click anywhere to skip
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === " ") {
        handleSkip();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleSkip]);

  // Cinematic Relaxed Typing Engine: Line 1 -> Hold (1.2s) -> Line 2 -> Hold (1.4s) -> Red line curtain (1.4s)
  useEffect(() => {
    if (!shouldShow || isComplete) return;

    let holdTimeout: ReturnType<typeof setTimeout> | undefined;

    if (currentStep === "first") {
      let index = 0;
      const target = INTRO_LINES.first;
      const firstInterval = setInterval(() => {
        index++;
        setDisplayedText(target.slice(0, index));

        if (!soundPlayedRef.current) {
          soundPlayedRef.current = true;
          playTapSound("hover");
        }

        if (index >= target.length) {
          clearInterval(firstInterval);
          setIsTypingDone(true);

          holdTimeout = setTimeout(() => {
            setIsTypingDone(false);
            setDisplayedText("");
            setCurrentStep("second");
            playTapSound("hover");
          }, 1200);
        }
      }, 55);

      return () => {
        clearInterval(firstInterval);
        if (holdTimeout) clearTimeout(holdTimeout);
      };
    } else if (currentStep === "second") {
      let index = 0;
      const target = INTRO_LINES.second;
      const secondInterval = setInterval(() => {
        index++;
        setDisplayedText(target.slice(0, index));

        if (index >= target.length) {
          clearInterval(secondInterval);
          setIsTypingDone(true);

          holdTimeout = setTimeout(() => {
            setIsRevealing(true);
            playTapSound("access_granted");
          }, 1400);
        }
      }, 55);

      return () => {
        clearInterval(secondInterval);
        if (holdTimeout) clearTimeout(holdTimeout);
      };
    }
  }, [shouldShow, isComplete, currentStep]);

  if (!shouldShow || isComplete) return null;

  return (
    <AnimatePresence>
      {!isComplete && (
        <motion.div
          initial={{ y: "0%" }}
          animate={
            isRevealing
              ? {
                  y: "-100%",
                  transition: {
                    duration: 1.4,
                    ease: [0.22, 1, 0.36, 1], // Cinematic smooth curtain easing
                  },
                }
              : { y: "0%" }
          }
          onAnimationComplete={() => {
            if (isRevealing) {
              handleComplete();
            }
          }}
          onClick={handleSkip}
          className="intro-animation-screen fixed inset-0 z-[99999] bg-black select-none cursor-pointer overflow-hidden flex flex-col justify-between"
        >
          {/* Left Vertical Thin Red Line stretching downward */}
          <div className="absolute left-6 sm:left-12 md:left-16 top-0 bottom-0 w-[2px] pointer-events-none z-30">
            <motion.div
              initial={{ height: "0%" }}
              animate={
                isRevealing
                  ? {
                      height: "100%",
                      transition: {
                        duration: 1.35,
                        ease: [0.22, 1, 0.36, 1], // Stretches gradually downward
                      },
                    }
                  : { height: "0%" }
              }
              className="w-full bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.9),0_0_24px_rgba(239,68,68,0.5)] origin-top rounded-full"
            />
          </div>

          {/* Text Container positioned in Upper / Center Area */}
          <div className="w-full flex-1 flex items-center justify-center pt-20 sm:pt-28 pb-12 px-8 sm:px-16">
            <div className="max-w-4xl text-center">
              <h1 className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-medium font-sans tracking-tight text-white leading-tight">
                <span>{displayedText}</span>
                {!isTypingDone && (
                  <span className="inline-block w-1 sm:w-1.5 h-6 sm:h-10 bg-red-500 ml-1.5 align-middle animate-pulse shadow-[0_0_8px_#ef4444]" />
                )}
              </h1>
            </div>
          </div>

          {/* Minimalist Bottom Skip Indicator */}
          <div className="w-full pb-8 flex items-center justify-center pointer-events-none">
            <span className="text-[11px] font-mono text-zinc-600 tracking-wider uppercase opacity-60">
              Tap anywhere to skip
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
