function Svg({ children, size = 24, ...props }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export function CalculatorIcon(props) {
  return (
    <Svg {...props}>
      <rect x="4" y="2.5" width="16" height="19" rx="3" />
      <path d="M8 7h8" />
      <path d="M8.25 12h.01M12 12h.01M15.75 12h.01M8.25 16.5h.01M12 16.5h.01" />
      <path d="M15.75 15.5v3" />
    </Svg>
  );
}

export function TrendUpIcon(props) {
  return (
    <Svg {...props}>
      <path d="M3 17l6-6 4 4 7.5-7.5" />
      <path d="M14.5 7.5h6v6" />
    </Svg>
  );
}

export function TrendDownIcon(props) {
  return (
    <Svg {...props}>
      <path d="M3 7l6 6 4-4 7.5 7.5" />
      <path d="M14.5 16.5h6v-6" />
    </Svg>
  );
}

export function WalletIcon(props) {
  return (
    <Svg {...props}>
      <path d="M3.5 8.5A2.5 2.5 0 0 1 6 6h12a2 2 0 0 1 2 2v9a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 17V8.5Z" />
      <path d="M3.5 9V7A2 2 0 0 1 5.5 5h10" />
      <path d="M16 11.5h3.5v3.5H16a1.75 1.75 0 1 1 0-3.5Z" />
    </Svg>
  );
}

export function ReceiptIcon(props) {
  return (
    <Svg {...props}>
      <path d="M5 3.5h14v17.75l-2.33-1.4-2.34 1.4L12 19.85l-2.33 1.4-2.34-1.4L5 21.25V3.5Z" />
      <path d="M8.5 8h7M8.5 11.5h7M8.5 15h4.5" />
    </Svg>
  );
}

export function ShieldIcon(props) {
  return (
    <Svg {...props}>
      <path d="M12 2.75l7.5 3v5.5c0 4.7-3.15 8.1-7.5 10-4.35-1.9-7.5-5.3-7.5-10v-5.5l7.5-3Z" />
      <path d="M8.75 11.75l2.25 2.25 4.25-4.25" />
    </Svg>
  );
}

export function SearchIcon(props) {
  return (
    <Svg {...props}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M20 20l-4.2-4.2" />
    </Svg>
  );
}

export function TrashIcon(props) {
  return (
    <Svg {...props}>
      <path d="M4 6.5h16" />
      <path d="M9 6.5V4.75A1.25 1.25 0 0 1 10.25 3.5h3.5A1.25 1.25 0 0 1 15 4.75V6.5" />
      <path d="M6.25 6.5l.8 12.3A2 2 0 0 0 9.05 20.7h5.9a2 2 0 0 0 2-1.9l.8-12.3" />
      <path d="M10 10.5v6M14 10.5v6" />
    </Svg>
  );
}

export function CheckIcon(props) {
  return (
    <Svg {...props}>
      <path d="M4.5 12.5l4.75 4.75L19.5 7" />
    </Svg>
  );
}

export function ArrowRightIcon(props) {
  return (
    <Svg {...props}>
      <path d="M4 12h16" />
      <path d="M14 6l6 6-6 6" />
    </Svg>
  );
}

export function MenuIcon(props) {
  return (
    <Svg {...props}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </Svg>
  );
}

export function CloseIcon(props) {
  return (
    <Svg {...props}>
      <path d="M6 6l12 12M18 6L6 18" />
    </Svg>
  );
}

export function SparklesIcon(props) {
  return (
    <Svg {...props}>
      <path d="M12 3.25l1.35 4.4 4.4 1.35-4.4 1.35L12 14.75l-1.35-4.4-4.4-1.35 4.4-1.35L12 3.25Z" />
      <path d="M18.25 14.5l.7 2.3 2.3.7-2.3.7-.7 2.3-.7-2.3-2.3-.7 2.3-.7.7-2.3Z" />
    </Svg>
  );
}

export function ClockIcon(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.75" />
      <path d="M12 7.5V12l3 1.75" />
    </Svg>
  );
}

export function LockIcon(props) {
  return (
    <Svg {...props}>
      <rect x="4.5" y="10.25" width="15" height="10.25" rx="2.5" />
      <path d="M8.25 10.25V7.5a3.75 3.75 0 0 1 7.5 0v2.75" />
      <path d="M12 14v2.75" />
    </Svg>
  );
}

export function SaveIcon(props) {
  return (
    <Svg {...props}>
      <path d="M5 3.5h11l3.5 3.5v13.5H5V3.5Z" />
      <path d="M8.25 3.5V8h7V3.5" />
      <path d="M8 20.5v-7h8v7" />
    </Svg>
  );
}

export function EditIcon(props) {
  return (
    <Svg {...props}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4L16.5 3.5Z" />
    </Svg>
  );
}

export function ShareIcon(props) {
  return (
    <Svg {...props}>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4" />
    </Svg>
  );
}

export function ChartIcon(props) {
  return (
    <Svg {...props}>
      <path d="M4 20.5V13M10 20.5V4M16 20.5v-5.5M22 20.5H2" />
    </Svg>
  );
}

export function InfoIcon(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.75" />
      <path d="M12 11v5" />
      <path d="M12 8h.01" />
    </Svg>
  );
}

export function AlertIcon(props) {
  return (
    <Svg {...props}>
      <path d="M10.3 3.9L2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9v4.5" />
      <path d="M12 17h.01" />
    </Svg>
  );
}

export function HomeIcon(props) {
  return (
    <Svg {...props}>
      <path d="M3.5 10.5L12 3.5l8.5 7" />
      <path d="M5.5 9.5v10h13v-10" />
      <path d="M9.75 19.5v-5.25h4.5v5.25" />
    </Svg>
  );
}

export function HistoryIcon(props) {
  return (
    <Svg {...props}>
      <path d="M3.5 12a8.5 8.5 0 1 0 2.5-6" />
      <path d="M3.5 4.5V10H9" />
      <path d="M12 8v4.5l3 1.8" />
    </Svg>
  );
}

export function PercentIcon(props) {
  return (
    <Svg {...props}>
      <path d="M19 5L5 19" />
      <circle cx="7.5" cy="7.5" r="2.5" />
      <circle cx="16.5" cy="16.5" r="2.5" />
    </Svg>
  );
}

export function TagIcon(props) {
  return (
    <Svg {...props}>
      <path d="M3.75 11.25V4.5a.75.75 0 0 1 .75-.75h6.75L20.5 12.9a1.5 1.5 0 0 1 0 2.1l-5.5 5.5a1.5 1.5 0 0 1-2.1 0L3.75 11.25Z" />
      <path d="M7.5 7.5h.01" />
    </Svg>
  );
}

export function ResetIcon(props) {
  return (
    <Svg {...props}>
      <path d="M3.5 4.5V10H9" />
      <path d="M3.9 10a8.25 8.25 0 1 1 1.9 8.5" />
    </Svg>
  );
}

export function ChevronDownIcon(props) {
  return (
    <Svg {...props}>
      <path d="M6 9.5l6 6 6-6" />
    </Svg>
  );
}

export function ProfileIcon(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
    </Svg>
  );
}

export function PlusIcon(props) {
  return (
    <Svg {...props}>
      <path d="M12 5v14M5 12h14" />
    </Svg>
  );
}
