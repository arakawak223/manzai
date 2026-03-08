"use client";

import { scenarios, Scenario } from "@/lib/scenarios";

interface TopicSelectorProps {
  onSelect: (scenario: Scenario) => void;
}

export default function TopicSelector({ onSelect }: TopicSelectorProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {scenarios.map((scenario) => (
        <button
          key={scenario.id}
          onClick={() => onSelect(scenario)}
          className="group flex items-start gap-3 rounded-xl border border-gray-200 bg-white p-4 text-left shadow-sm transition-all hover:border-amber-300 hover:shadow-md active:scale-[0.98]"
        >
          <span className="text-3xl transition-transform group-hover:scale-110">
            {scenario.emoji}
          </span>
          <div>
            <h3 className="font-bold text-gray-900">{scenario.title}</h3>
            <p className="mt-1 text-sm text-gray-500">{scenario.description}</p>
          </div>
        </button>
      ))}
    </div>
  );
}
