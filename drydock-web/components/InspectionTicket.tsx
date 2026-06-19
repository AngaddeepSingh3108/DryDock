"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

export default function InspectionTicket() {
  const prefersReduced = useReducedMotion();
  const [step, setStep] = useState(0);

  // States:
  // 0: Empty card
  // 1: Typing messy inputs
  // 2: Flashing issues (red for missing, amber for repairs)
  // 3: Normalizing / Auto-repairing values
  // 4: Stamping "CLEARED"
  // 5: Clean state display
  
  useEffect(() => {
    if (prefersReduced) {
      setStep(5); // Skip straight to static cleared state
      return;
    }

    const interval = setInterval(() => {
      // Loop the animation sequence
      setStep(0);
      
      setTimeout(() => setStep(1), 1000);  // Start typing
      setTimeout(() => setStep(2), 4500);  // Flag issues
      setTimeout(() => setStep(3), 6500);  // Perform repairs
      setTimeout(() => setStep(4), 8500);  // Stamp cleared
      setTimeout(() => setStep(5), 11500); // Complete
    }, 13000);

    // Initial run
    setStep(0);
    const t1 = setTimeout(() => setStep(1), 1000);
    const t2 = setTimeout(() => setStep(2), 4500);
    const t3 = setTimeout(() => setStep(3), 6500);
    const t4 = setTimeout(() => setStep(4), 8500);
    const t5 = setTimeout(() => setStep(5), 11500);

    return () => {
      clearInterval(interval);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      clearTimeout(t5);
    };
  }, [prefersReduced]);

  // Display texts based on phase
  const getOrderId = () => {
    if (step === 0) return "";
    return "ORD-8942";
  };

  const getCustomerId = () => {
    if (step === 0) return "";
    if (step < 2) return "         "; // Empty spaces representing missing field
    if (step < 3) return "[MISSING]";
    return "CUST-3901"; // Auto-filled / mapped ID
  };

  const getDate = () => {
    if (step === 0) return "";
    if (step < 3) return "19/06/2026"; // raw format
    return "2026-06-19"; // repaired ISO format
  };

  const getPhone = () => {
    if (step === 0) return "";
    if (step < 3) return "07911 123456"; // raw UK number
    return "+447911123456"; // repaired format
  };

  const getCountry = () => {
    if (step === 0) return "";
    return "GB";
  };

  return (
    <div className="relative w-full max-w-md mx-auto py-12">
      {/* Background decoration representing a ship's dock blueprints or lines */}
      <div className="absolute inset-0 border border-dashed border-steel/20 pointer-events-none" />
      
      <motion.div
        className="relative bg-[#F9F7F2] border-2 border-hull p-6 shadow-2xl overflow-hidden select-none"
        style={{ originX: 0.5, originY: 0.5 }}
        animate={
          step === 4 && !prefersReduced
            ? {
                rotate: [-2, -3, -1, -2.5, -2],
                scale: [1, 0.98, 1.01, 1],
                y: [0, 4, -2, 0],
              }
            : { rotate: -2 }
        }
        transition={
          step === 4
            ? { ease: "easeInOut", duration: 0.4 }
            : { type: "spring", stiffness: 300, damping: 15 }
        }
      >
        {/* Luggage Tag Style Card Cutouts */}
        <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-hull border-r border-hull" />
        <div className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-hull border-l border-hull" />
        
        {/* Ticket Header */}
        <div className="flex justify-between items-center border-b-2 border-dashed border-steel pb-4 mb-4">
          <div className="flex flex-col">
            <span className="text-xs uppercase tracking-widest text-steel font-display font-bold">manifest tag</span>
            <span className="text-xs font-data text-hull">MANIFEST_ID // 4092-A</span>
          </div>
          <div className="w-4 h-4 rounded-full border-2 border-hull flex items-center justify-center">
            <div className="w-1.5 h-1.5 rounded-full bg-hull" />
          </div>
        </div>

        {/* Data Fields */}
        <div className="space-y-3 font-data text-sm">
          {/* Order ID */}
          <div className="grid grid-cols-3 gap-2 py-1 items-center border-b border-steel/10">
            <span className="text-steel uppercase text-xs">order_id</span>
            <span className="col-span-2 text-hull">{getOrderId()}</span>
          </div>

          {/* Customer ID (Fails - Missing Field) */}
          <div className="grid grid-cols-3 gap-2 py-1 items-center border-b border-steel/10">
            <span className="text-steel uppercase text-xs">customer_id</span>
            <motion.span
              className="col-span-2 px-2 py-0.5"
              animate={
                step === 2
                  ? { backgroundColor: "#C1432A", color: "#EDEAE2" }
                  : step === 3
                  ? { backgroundColor: "#FF8A1E", color: "#13202B" }
                  : step >= 4
                  ? { backgroundColor: "#2E7D5B", color: "#EDEAE2" }
                  : { backgroundColor: "rgba(249, 247, 242, 0)", color: "#13202B" }
              }
              transition={{ duration: 0.3 }}
            >
              {getCustomerId()}
            </motion.span>
          </div>

          {/* Date (Repaired - Formatting) */}
          <div className="grid grid-cols-3 gap-2 py-1 items-center border-b border-steel/10">
            <span className="text-steel uppercase text-xs">order_date</span>
            <motion.span
              className="col-span-2 px-2 py-0.5"
              animate={
                step === 2
                  ? { backgroundColor: "#FF8A1E", color: "#13202B" }
                  : step >= 4
                  ? { backgroundColor: "#2E7D5B", color: "#EDEAE2" }
                  : { backgroundColor: "rgba(249, 247, 242, 0)", color: "#13202B" }
              }
              transition={{ duration: 0.3 }}
            >
              {getDate()}
            </motion.span>
          </div>

          {/* Phone (Repaired - Calling Code / Formatting) */}
          <div className="grid grid-cols-3 gap-2 py-1 items-center border-b border-steel/10">
            <span className="text-steel uppercase text-xs">phone</span>
            <motion.span
              className="col-span-2 px-2 py-0.5"
              animate={
                step === 2
                  ? { backgroundColor: "#FF8A1E", color: "#13202B" }
                  : step >= 4
                  ? { backgroundColor: "#2E7D5B", color: "#EDEAE2" }
                  : { backgroundColor: "rgba(249, 247, 242, 0)", color: "#13202B" }
              }
              transition={{ duration: 0.3 }}
            >
              {getPhone()}
            </motion.span>
          </div>

          {/* Country Hint */}
          <div className="grid grid-cols-3 gap-2 py-1 items-center">
            <span className="text-steel uppercase text-xs">country</span>
            <span className="col-span-2 text-hull">{getCountry()}</span>
          </div>
        </div>

        {/* Perforated separator at bottom */}
        <div className="border-t-2 border-dashed border-steel pt-4 mt-6 flex justify-between items-center text-[10px] text-steel font-data">
          <span>DRYDOCK VALIDATOR V1.0</span>
          <span>GB_MANIFEST_VERIFIED</span>
        </div>

        {/* Rotated CLEARED Stamp */}
        {step >= 4 && (
          <motion.div
            initial={prefersReduced ? { opacity: 1, scale: 1, rotate: -12 } : { opacity: 0, scale: 4, rotate: 30 }}
            animate={{ opacity: 0.85, scale: 1, rotate: -12 }}
            transition={{
              type: "spring",
              stiffness: 180,
              damping: 10,
              duration: 0.5,
            }}
            className="absolute top-[40%] right-[10%] border-4 border-cleared-green text-cleared-green font-display font-extrabold uppercase px-4 py-2 text-2xl tracking-widest pointer-events-none select-none"
            style={{
              boxShadow: "0 0 0 2px #2E7D5B inset",
              textShadow: "1px 1px 0px #EDEAE2",
            }}
          >
            cleared
            <div className="text-[8px] tracking-normal font-sans text-center block leading-none">
              drydock cargo inspection
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
