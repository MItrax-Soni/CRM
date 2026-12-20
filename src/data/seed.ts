import type { Deal, CrmFieldUpdate, ActionItem, TelemetrySignal, NotificationItem, PlatformSettings, CopilotMessage } from '../types';

export const initialDeals: Deal[] = [
  {
    id: 'stripe-enterprise',
    name: 'Stripe Enterprise',
    company: 'Stripe Enterprise',
    sector: 'Global Fintech Infrastructure',
    champion: 'Sarah Lin',
    championRole: 'VP Engineering',
    dealValue: 1200000,
    dealValueFormatted: '$1,200,000',
    winProbability: 91,
    healthScore: 96,
    stage: 'Contract Sent',
    velocity: '2.8x speed',
    cycleTime: '12d',
    prescribedAction: 'Stage Master Service Agreement',
    signalSnippet: 'CEO viewed InfoSec sheet 4x',
    category: 'closing_this_month',
    statusType: 'accelerating',
    initials: 'SE',
    colorClass: 'secondary'
  },
  {
    id: 'horizon-cloud-labs',
    name: 'Horizon Cloud Labs',
    company: 'Horizon Cloud Labs',
    sector: 'Multi-Cloud Infrastructure · Series C',
    champion: 'Dr. Marcus Chen & Elena Rostova',
    championRole: 'Chief Technology Officer / VP Eng',
    championAvatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCFAHInUzaix7-unCz6w4nrze5RU5tbJ2IXql0rwpuhStX45SI4H6ABjsUa3lCAK-qiAhgFUMP6MarKIStxV4oAkkzXy5nufvkUjh3ovXqrBHyA6DMKjA3UsnwgX0IyFdaGIBnuBX2lVSBtHEok_v_Hf_y4XBORY_SGDgzloJy577exL6uEZqZj1bZvsq6Ay59AN0ZADYMjID1fcqWoYv_vaEbUsYFYXTFAml_4ufo',
    dealValue: 340000,
    dealValueFormatted: '$340,000 ARR',
    winProbability: 96,
    healthScore: 94,
    stage: 'Contract Sent',
    velocity: '2.4x speed',
    cycleTime: '6d fast track',
    prescribedAction: 'Send Egress Addendum Draft',
    signalSnippet: 'CEO & VP Sec reviewed security doc 4x today',
    category: 'contract_sent',
    statusType: 'accelerating',
    initials: 'HL',
    colorClass: 'tertiary',
    stakeholders: [
      { name: 'Dr. Marcus Chen', role: 'Chief Technology Officer (Economic Buyer)', status: 'High Intent', intent: 'high', touchpoints: 8, initials: 'MC' },
      { name: 'Elena Rostova', role: 'VP of Engineering (Primary Decision Maker)', status: 'Signed Off', intent: 'signed', touchpoints: 12, initials: 'ER' },
      { name: 'Sarah Lin', role: 'VP Security (SOC2 Compliance Signoff)', status: 'Approved', intent: 'signed', touchpoints: 5, initials: 'SL' },
      { name: 'David Vance', role: 'Procurement Lead (Contract Redlines)', status: 'In Review', intent: 'review', touchpoints: 3, initials: 'DV' }
    ],
    warmConnections: [
      { name: 'Elena Rostova (Board Member)', title: 'Co-invested with Marcus Chen in 2022', strength: 94, description: 'Offered to send closing endorsement via Signal' },
      { name: 'Peer Referral: Datadog Ex-SVP', title: 'Advisory Circle', strength: 88, description: 'Validated Cognitive CRM deployment speed during breakfast roundtable' }
    ],
    copilotRecommendation: {
      title: 'Competitor (Palantir Foundry) proposed lower upfront tier',
      description: 'Trigger pre-baked Executive SLA & Zero-Egress Addendum. Marcus Chen reviewed cloud data egress clause 3x; offering 0% egress markup seals signature before Friday 5 PM.',
      actionLabel: 'Send Egress Addendum Draft'
    }
  },
  {
    id: 'acme-corp',
    name: 'Acme Corp',
    company: 'Acme Corp',
    sector: 'Global Logistics & Retail Infrastructure',
    champion: 'Mark Rodriguez',
    championRole: 'Chief Technology Officer',
    dealValue: 850000,
    dealValueFormatted: '$850,000',
    winProbability: 64,
    healthScore: 58,
    stage: 'At Risk',
    velocity: 'Stalled',
    cycleTime: '28d',
    prescribedAction: 'Dispatch Competitor Counter-Brief',
    signalSnippet: 'Competitor battlecard alert flagged',
    category: 'at_risk',
    statusType: 'risk',
    initials: 'AC',
    colorClass: 'error'
  },
  {
    id: 'vektor-ai',
    name: 'Vektor AI Systems',
    company: 'Vektor AI Systems',
    sector: 'Autonomous Logistics · Enterprise',
    champion: 'Claire Beaumont',
    championRole: 'VP Operations & Supply Chain',
    championAvatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAzEKO_7C430DO7VfUQ7xq2Yhd9MOgvhd3jE847OlPInn1ubbTP-1h13cqgoJiXfTPF_nzIRHo86ub2mVk05_SyI4wN4Wlp0zqbh4Rm7MFlMy7_R_KveLygzGbxGlJRiftA1XdWpVURc5T7DDYTDJnZqq1K4peUs65xMshfrd0LtAUozwNjomOVtB4uTY-1VxhA6p-tgdUBKe0wvsmisL1F9fw26c5uiBkCnwacRVI',
    dealValue: 245000,
    dealValueFormatted: '$245,000',
    winProbability: 84,
    healthScore: 88,
    stage: 'Proposal',
    velocity: 'On Track (14d)',
    cycleTime: '14d',
    prescribedAction: 'Draft Confirmation Schedule',
    signalSnippet: 'Budget approved; procurement sync scheduled tomorrow',
    category: 'high_intent',
    statusType: 'accelerating',
    initials: 'VA',
    colorClass: 'tertiary'
  },
  {
    id: 'sovereign-financial',
    name: 'Sovereign Financial Group',
    company: 'Sovereign Financial Group',
    sector: 'Asset Management · Tier 1 FinTech',
    champion: 'Julian Sterling',
    championRole: 'Managing Director, Risk',
    championAvatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDG6qdk9eoQw1YSMPVsziH6Myy-GrhF4i36lzt4fEWmcXfVleAjjK-bkyedwux_v96MlVqlQIQl8jDbgVneMbpWsaaxuBrLpBTfdPTczT3tzdwc_Gc9poLIIQvFTLZZE4QcqszLNmO9pue-fa60lHkjhoNs_zPVLW5URKvxZPkTAPyh83o9Vsx4lj93dpDQ5flfWqmdvpY_KRRLQrFG15yk-JCu4l0JsOisLtLHOuM',
    dealValue: 510000,
    dealValueFormatted: '$510,000',
    winProbability: 41,
    healthScore: 42,
    stage: 'At Risk',
    velocity: '+19d delay',
    cycleTime: '45d',
    prescribedAction: 'Emergency Executive Call / Re-engagement',
    signalSnippet: '14 days without interaction; Julian out-of-office missed',
    category: 'at_risk',
    statusType: 'risk',
    initials: 'SF',
    colorClass: 'error'
  },
  {
    id: 'aether-biotech',
    name: 'Aether BioTech Discovery',
    company: 'Aether BioTech Discovery',
    sector: 'Genomic Analytics · Public Health',
    champion: 'Dr. Aris Thorne',
    championRole: 'Head of Computational Biology',
    championAvatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBh2C4a3Styf5rMuwUH-P9WHQuaMSlHwFuwaXzpJOeQ6vzRRuBE5YL540T9novMXoZ9d-Y27PXMkIw7Jj4o-jwusEPaR5Sq_L6wEcyzHJiNxAK9re2D0fdjoBlbUwNS2rBmtLzKh0D2iHdnOcJmG10nqxZbmJ7XEQB_ZqWFvbzOT8V9U5UNL03guwnY5TzJ_mWuLpxE1jZmFdVkt7oqDwY_u_37YZguzer3ZbahdeA',
    dealValue: 185000,
    dealValueFormatted: '$185,000',
    winProbability: 91,
    healthScore: 92,
    stage: 'Contract Sent',
    velocity: 'Closes in 4d',
    cycleTime: '8d',
    prescribedAction: 'Draft Sign-off reminder',
    signalSnippet: 'Security annex ratified; legal sent finalized MS Word doc',
    category: 'closing_this_month',
    statusType: 'accelerating',
    initials: 'AB',
    colorClass: 'secondary'
  },
  {
    id: 'nexar-security',
    name: 'Nexar Cyber Shield',
    company: 'Nexar Cyber Shield',
    sector: 'Zero Trust Security · Scaleup',
    champion: 'Kareem Al-Mansoor',
    championRole: 'Chief Information Security Officer',
    championAvatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBQxd-eKz_ZW3Ce36gZA9XiFKmB-12rk8KF7adNqvz5C1hCIggnnFJ9p5lx2PKUTU0t_kcEHu2WS8udfozfouivoWD-TonelhWtHn2bZH2QjV3wMt7aYwZ4pjwT-wd-NnrWxUAVpFz2wJ5t4CdnekxdW6NPc_v6-paU8sk2tUUJVZxyGGBiCpmGWvjUitKPMPOBFo3kt4r-6meAUJ75byfQx24emqfSi7qMKzeUVwk',
    dealValue: 160000,
    dealValueFormatted: '$160,000',
    winProbability: 72,
    healthScore: 78,
    stage: 'Qualified',
    velocity: 'Day 8 in stage',
    cycleTime: '8d',
    prescribedAction: 'Draft Sandbox Follow-up',
    signalSnippet: 'Downloaded API specs; 2 engineers invited to sandbox',
    category: 'high_intent',
    statusType: 'stalled',
    initials: 'NS',
    colorClass: 'primary'
  },
  {
    id: 'datasync-systems',
    name: 'Datasync Systems',
    company: 'Datasync Systems',
    sector: 'Data Mesh & Lakehouse Integrations',
    champion: 'Kavita Patel',
    championRole: 'Procurement Lead',
    dealValue: 310000,
    dealValueFormatted: '$310,000',
    winProbability: 75,
    healthScore: 79,
    stage: 'Contract Sent',
    velocity: 'Final Sign-off',
    cycleTime: '15d',
    prescribedAction: 'Contract Final Sign-off Review',
    signalSnippet: 'Legal review completed today',
    category: 'contract_sent',
    statusType: 'accelerating',
    initials: 'DS',
    colorClass: 'secondary'
  }
];

export const initialCrmUpdates: CrmFieldUpdate[] = [
  { id: 'u1', field: 'Opportunity Stage', previousValue: 'Technical Eval', neuralUpdate: 'Contract Negotiation', approved: true },
  { id: 'u2', field: 'Target Close Date', previousValue: 'Dec 15, 2024', neuralUpdate: 'Nov 18, 2024', approved: true },
  { id: 'u3', field: 'Total Contract Value', previousValue: '$320,000', neuralUpdate: '$340,000 ARR', approved: true }
];

export const initialActionItems: ActionItem[] = [
  {
    id: 'a1',
    title: 'Send EU Data Residency Addendum to legal team',
    description: 'Include Frankfurt AWS containment clause 4.2',
    priority: 'High Priority',
    assignee: 'Alex Vance',
    dueText: 'Due Today 18:00',
    completed: false,
    actionType: 'dispatch'
  },
  {
    id: 'a2',
    title: 'Schedule 15-min follow-up with procurement lead',
    description: 'Align on MSA standard terms & Q3 PO generation',
    priority: 'Medium',
    assignee: 'Sarah Chen',
    dueText: 'Tomorrow, 10:00',
    completed: false,
    actionType: 'calendar'
  },
  {
    id: 'a3',
    title: 'Email Elena custom SLA tier breakdown',
    description: 'Includes 99.99% neural uptime tier & latency SLA',
    priority: 'AI Draft Ready',
    assignee: 'Alex Vance',
    dueText: 'Draft Auto-Compiled',
    completed: true,
    actionType: 'email'
  }
];

export const initialTelemetry: TelemetrySignal[] = [
  {
    id: 't1',
    type: 'deck',
    title: 'Deck Telemetry',
    timestamp: '14 mins ago',
    description: 'Elena opened proposal deck, spent 6m on Security slide #8.',
    detail: 'Slide #8: "Zero-Knowledge SOC2 Transit" (Dwell: 380s)',
    confidence: '98%',
    icon: 'present_to_all',
    color: 'secondary'
  },
  {
    id: 't2',
    type: 'zoom',
    title: 'Zoom Debrief Synthesis',
    timestamp: '2 hours ago',
    description: 'AI debriefed 4 questions from 32-min technical discovery call.',
    detail: 'Elena: "Our telemetry pipeline SLA requires latency under 15ms target for Frankfurt node."',
    confidence: '98%',
    icon: 'record_voice_over',
    color: 'primary'
  },
  {
    id: 't3',
    type: 'security',
    title: 'High Intent Signal',
    timestamp: '18m ago',
    description: 'CEO at Horizon Cloud Labs reviewed InfoSec whitepaper 4 times in 90 minutes.',
    detail: '+14% Win Probability acceleration',
    confidence: '96%',
    icon: 'visibility',
    color: 'tertiary'
  },
  {
    id: 't4',
    type: 'email',
    title: 'Contract Clause Staged',
    timestamp: '44m ago',
    description: 'Copilot drafted mutual SLA terms counter-proposal matching Q3 legal guidance parameters.',
    detail: 'Waiting for CRO sign-off',
    confidence: '94%',
    icon: 'gavel',
    color: 'primary'
  }
];

export const initialNotifications: NotificationItem[] = [
  {
    id: 'n1',
    title: 'Competitor Battlecard Alert',
    message: 'Acme Corp is reviewing a lower upfront bid from Palantir Foundry.',
    time: '8m ago',
    type: 'alert',
    read: false,
    linkView: 'leads'
  },
  {
    id: 'n2',
    title: 'Meeting Debrief Synthesized',
    message: 'Horizon Labs Architecture Sync debriefed. $340k budget confirmed.',
    time: '22m ago',
    type: 'success',
    read: false,
    linkView: 'debriefs'
  },
  {
    id: 'n3',
    title: 'Autonomous Field Synced',
    message: 'Stripe Enterprise MSA staged with 0 errors.',
    time: '1h ago',
    type: 'info',
    read: true,
    linkView: 'pipeline'
  }
];

export const initialSettings: PlatformSettings = {
  modelMode: 'Prescient v4.8',
  interventionThreshold: 85,
  euEnclaveEnabled: true,
  autoApproveLowRisk: true,
  integrations: [
    { id: 'zoom', name: 'Zoom Diarizer', icon: 'videocam', connected: true },
    { id: 'outlook', name: 'Outlook 365', icon: 'mail', connected: true },
    { id: 'signal', name: 'Signal Executive', icon: 'chat', connected: true },
    { id: 'gcal', name: 'Google Calendar', icon: 'calendar_month', connected: true },
    { id: 'slack', name: 'Slack Alerts', icon: 'forum', connected: false },
    { id: 'salesforce', name: 'Salesforce Mirror', icon: 'cloud_sync', connected: false },
  ],
};

export const initialCopilotMessages: CopilotMessage[] = [
  {
    id: 'm1',
    sender: 'copilot',
    text: 'Good morning Alex. Telemetry is active across your enterprise accounts. Ask me about a specific account, which deals are at risk, or how we are pacing against the quarterly target.',
    timestamp: 'Just now',
  },
];
