import React from "react";

const STATUS_STYLE: Record<string, { badge: string; dot: string }> = {
  submitted: {
    badge: "bg-[#F1EAE0] text-[#544135] ring-[#E5DACB]",
    dot: "bg-[#8B5E3C]",
  },
  awaiting_coordinator_review: {
    badge: "bg-[#F6E8D5] text-[#7D4E1D] ring-[#E6CFAF]",
    dot: "bg-[#B5722B]",
  },
  under_review: {
    badge: "bg-[#EAE4DC] text-[#3E2D23] ring-[#D8CBB9]",
    dot: "bg-[#544135]",
  },
  professional_matching: {
    badge: "bg-[#E8ECE6] text-[#3A5334] ring-[#CFDBC9]",
    dot: "bg-[#546B4D]",
  },
  awaiting_professional_acceptance: {
    badge: "bg-[#F6E8D5] text-[#7D4E1D] ring-[#E6CFAF]",
    dot: "bg-[#B5722B]",
  },
  professional_assigned: {
    badge: "bg-[#E2EDE0] text-[#2F5328] ring-[#C5DBBF]",
    dot: "bg-[#3C7333]",
  },
  contact_requested: {
    badge: "bg-[#E5ECF4] text-[#284B6E] ring-[#C7D7E8]",
    dot: "bg-[#3B6B9B]",
  },
  support_in_progress: {
    badge: "bg-[#E2EDE0] text-[#2F5328] ring-[#C5DBBF]",
    dot: "bg-[#3C7333]",
  },
  referral_completed: {
    badge: "bg-[#DDE8DA] text-[#264720] ring-[#BED4B8]",
    dot: "bg-[#2F5C27]",
  },
  closed_by_user: {
    badge: "bg-[#ECE7E2] text-[#6B5B51] ring-[#D8CFC7]",
    dot: "bg-[#8C7B70]",
  },
  unable_to_connect: {
    badge: "bg-[#F5E2DF] text-[#8E352B] ring-[#E8C5BF]",
    dot: "bg-[#9E3E33]",
  },
  escalated: {
    badge: "bg-[#F5D6D2] text-[#8E2A20] ring-[#E4B4AD] font-semibold",
    dot: "bg-[#9E3E33]",
  },
  immediate_danger: {
    badge: "bg-[#9E3E33] text-white ring-[#823228] font-semibold",
    dot: "bg-white",
  },
  urgent: {
    badge: "bg-[#F5D6D2] text-[#8E2A20] ring-[#E4B4AD] font-semibold",
    dot: "bg-[#9E3E33]",
  },
  non_emergency: {
    badge: "bg-[#F1EAE0] text-[#544135] ring-[#E5DACB]",
    dot: "bg-[#8B5E3C]",
  },
  information_only: {
    badge: "bg-[#E8ECE6] text-[#3A5334] ring-[#CFDBC9]",
    dot: "bg-[#546B4D]",
  },
  verified: {
    badge: "bg-[#E2EDE0] text-[#2F5328] ring-[#C5DBBF] font-semibold",
    dot: "bg-[#3C7333]",
  },
  pending: {
    badge: "bg-[#F6E8D5] text-[#7D4E1D] ring-[#E6CFAF]",
    dot: "bg-[#B5722B]",
  },
  accepted: {
    badge: "bg-[#E2EDE0] text-[#2F5328] ring-[#C5DBBF] font-semibold",
    dot: "bg-[#3C7333]",
  },
  declined: {
    badge: "bg-[#F5E2DF] text-[#8E352B] ring-[#E8C5BF]",
    dot: "bg-[#9E3E33]",
  },
  rejected: {
    badge: "bg-[#F5E2DF] text-[#8E352B] ring-[#E8C5BF]",
    dot: "bg-[#9E3E33]",
  },
  suspended: {
    badge: "bg-[#F5D6D2] text-[#8E2A20] ring-[#E4B4AD]",
    dot: "bg-[#9E3E33]",
  },
};

export const StatusBadge: React.FC<{ value: string }> = ({ value }) => {
  const style = STATUS_STYLE[value] || {
    badge: "bg-[#F1EAE0] text-[#544135] ring-[#E5DACB]",
    dot: "bg-[#8B5E3C]",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs capitalize ring-1 ring-inset ${style.badge}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${style.dot}`} aria-hidden="true" />
      {value.replace(/_/g, " ")}
    </span>
  );
};
