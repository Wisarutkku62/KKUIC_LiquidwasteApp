import { Award, Crown, Droplets, ShieldCheck, Sprout } from 'lucide-react';

const rankIcons = {
  Rookie: Sprout,
  'Water Saver': Droplets,
  'Carbon Knight': ShieldCheck,
  'Eco Legend': Crown,
};

export default function RankIcon({ rank, className = 'h-4 w-4' }) {
  const Icon = rankIcons[rank.eng] || Award;

  return <Icon className={className} aria-hidden="true" />;
}
