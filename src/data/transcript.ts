export interface TranscriptLine {
  /** Seconds from the start of the recording. */
  at: number;
  speaker: 'Elena Rostova' | 'Sarah Chen' | 'Alex Vance';
  text: string;
}

export const SPEAKER_COLORS: Record<TranscriptLine['speaker'], string> = {
  'Elena Rostova': 'text-secondary',
  'Sarah Chen': 'text-primary',
  'Alex Vance': 'text-tertiary',
};

export const MEETING_DURATION_SEC = 2052;

export const transcript: TranscriptLine[] = [
  { at: 0, speaker: 'Alex Vance', text: 'Thanks for making time, Elena, Sarah. The goal today is to close out architecture questions and confirm commercial scope.' },
  { at: 42, speaker: 'Elena Rostova', text: 'Great. We reviewed the deck. Slide eight on zero-knowledge transit is what our security team keeps coming back to.' },
  { at: 118, speaker: 'Sarah Chen', text: 'Our concern is the vector indexing path. We stream about forty million events a day and need ingestion latency to stay predictable.' },
  { at: 205, speaker: 'Alex Vance', text: 'Continuous indexing is designed for that. Writes are batched per tenant and we publish p99 latency on the status dashboard.' },
  { at: 312, speaker: 'Sarah Chen', text: 'Can you isolate our workloads from other tenants at the compute layer, not just storage?' },
  { at: 389, speaker: 'Alex Vance', text: 'Yes. Enterprise tier gives you dedicated inference nodes; nothing is co-scheduled with other customers.' },
  { at: 494, speaker: 'Elena Rostova', text: "Okay. Then from an architecture standpoint I'm comfortable signing off. Sarah?" },
  { at: 512, speaker: 'Sarah Chen', text: 'Agreed, pending the latency benchmark run, which we can do next week.' },
  { at: 640, speaker: 'Alex Vance', text: "Perfect. Let's talk SLAs. What uptime commitment does your telemetry pipeline require?" },
  { at: 731, speaker: 'Elena Rostova', text: 'Four nines, and a fifteen-minute response on critical incidents. Our board asked for financial credits behind it.' },
  { at: 862, speaker: 'Elena Rostova', text: 'Our telemetry pipeline SLA also requires latency under fifteen milliseconds for the Frankfurt node.' },
  { at: 940, speaker: 'Alex Vance', text: "That's within our published envelope for eu-central-1. I'll put the custom tier in writing." },
  { at: 1075, speaker: 'Sarah Chen', text: 'What happens to embeddings during failover? Do they ever leave the region?' },
  { at: 1192, speaker: 'Elena Rostova', text: 'This is the blocker for us: we cannot execute without a binding commitment that every workload stays in AWS Frankfurt.' },
  { at: 1260, speaker: 'Alex Vance', text: 'Understood. Failover is region-pinned. I can add it as a contractual guarantee under DPA clause 4.2.' },
  { at: 1388, speaker: 'Elena Rostova', text: 'If you can provide written Frankfurt enclave containment before Friday, we will route through procurement without delay.' },
  { at: 1430, speaker: 'Alex Vance', text: "Consider it done. I'll dispatch the addendum alongside the 99.99% enterprise SLA guarantee tonight." },
  { at: 1544, speaker: 'Sarah Chen', text: 'Procurement will also want to align on MSA standard terms and the PO timing for Q3.' },
  { at: 1685, speaker: 'Elena Rostova', text: 'On budget: the Q3 allocation has been cleared with finance for 340k, which covers the continuous indexing expansion.' },
  { at: 1760, speaker: 'Alex Vance', text: "That's great news. I'll update the order form to $340,000 ARR and move us to contract negotiation." },
  { at: 1872, speaker: 'Sarah Chen', text: "I'll set up a fifteen-minute call with our procurement lead tomorrow morning." },
  { at: 1950, speaker: 'Elena Rostova', text: 'Send the SLA breakdown to me directly as well. I want it in legal review before Friday at five.' },
  { at: 2010, speaker: 'Alex Vance', text: 'Will do. Thank you both. Recap and action items will be in your inbox within the hour.' },
];

/** The transcript line being spoken at a given playback position. */
export const lineAt = (seconds: number): TranscriptLine => {
  let current = transcript[0];
  for (const line of transcript) {
    if (line.at <= seconds) current = line;
    else break;
  }
  return current;
};

export const formatTimestamp = (secs: number): string => {
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
};
