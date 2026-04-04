export interface Badge {
  name: string;
  points: number;
  category: string;
}

export interface RewardTier {
  tier: string;
  title: string;
  minTotalBadges: number;
  minSkillBadges: number;
  imageUrl?: string;
}

export interface BadgeData {
  year: number;
  startDate: string;
  endDate: string;
  rewardTiers: RewardTier[];
  badges: Badge[];
}

export interface UserBadge {
  name: string;
  dateEarned?: string;
  isEligible: boolean;
  points: number;
}
