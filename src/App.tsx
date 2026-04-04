import React, { useState, useEffect } from 'react';
import { Search, Award, CheckCircle2, XCircle, Trophy, ExternalLink, Loader2, Info, Github } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import eligibleBadgesDataRaw from './data/eligible-badges.json';
import tier1Image from '/image/chaiyogcp-2026-tier-1.png?url';
import tier2Image from '/image/chaiyogcp-2026-tier-2.png?url';
import { Badge, UserBadge, BadgeData } from './types';
import { SpeedInsights } from "@vercel/speed-insights/react";
import { Analytics } from "@vercel/analytics/react";

const eligibleBadgesData = eligibleBadgesDataRaw as BadgeData;

// Map images for tiers
const tierImageMap = [tier1Image, tier2Image];

export default function App() {
  const [profileUrl, setProfileUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userBadges, setUserBadges] = useState<UserBadge[]>([]);
  const [stats, setStats] = useState<{
    totalPoints: number;
    eligibleCount: number;
    skillBadgeCount: number;
    totalEligibleAvailable: number;
  }>({
    totalPoints: 0,
    eligibleCount: 0,
    skillBadgeCount: 0,
    totalEligibleAvailable: eligibleBadgesData.badges.length
  });

  const PROGRAM_START = new Date(eligibleBadgesData.startDate);
  const PROGRAM_END = new Date(eligibleBadgesData.endDate);

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('th-TH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const fetchProfile = async () => {
    const isValidUrl = 
      profileUrl.includes('cloudskillsboost.google/public_profiles/') || 
      profileUrl.includes('skills.google/public_profiles/');

    if (!isValidUrl) {
      setError('Please enter a valid Google Cloud Skills Boost public profile URL');
      return;
    }

    setLoading(true);
    setError(null);
    setUserBadges([]);

    try {
      const response = await fetch(`/api/fetch-profile?url=${encodeURIComponent(profileUrl)}`);
      if (!response.ok) throw new Error('Failed to fetch profile data');
      
      const html = await response.text();
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      
      // Extract badge names and dates from the profile HTML
      const badgeContainers = doc.querySelectorAll('.profile-badge, .ql-badge');
      const earnedBadges: { name: string; date: Date | null }[] = [];

      badgeContainers.forEach(container => {
        const nameEl = container.querySelector('.ql-badge-name, .ql-title-medium');
        const dateEl = container.querySelector('.ql-badge-date, .ql-body-medium');
        
        if (nameEl) {
          const name = nameEl.textContent?.trim() || '';
          let date: Date | null = null;
          
          if (dateEl) {
            const dateStr = dateEl.textContent?.replace('Earned', '').trim() || '';
            date = new Date(dateStr);
          }
          
          earnedBadges.push({ name, date });
        }
      });

      const processedBadges: UserBadge[] = eligibleBadgesData.badges.map((eligible: Badge) => {
        const earnedInfo = earnedBadges.find(earned => 
          earned.name.toLowerCase() === eligible.name.toLowerCase()
        );

        const isEarned = !!earnedInfo;
        let isWithinRange = false;
        let dateEarnedStr = '';

        if (earnedInfo && earnedInfo.date) {
          // Since Google profile only shows date (not time), we should be lenient on the start day
          const earnedDateOnly = new Date(earnedInfo.date.getFullYear(), earnedInfo.date.getMonth(), earnedInfo.date.getDate());
          const startDateOnly = new Date(PROGRAM_START.getFullYear(), PROGRAM_START.getMonth(), PROGRAM_START.getDate());
          
          const isSameDayAsStart = earnedDateOnly.getTime() === startDateOnly.getTime();
          
          isWithinRange = (earnedInfo.date >= PROGRAM_START && earnedInfo.date <= PROGRAM_END) || isSameDayAsStart;
          
          dateEarnedStr = earnedInfo.date.toLocaleDateString('th-TH', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          });
        }

        const eligibleStatus = isEarned && isWithinRange;

        return {
          name: eligible.name,
          isEligible: eligibleStatus,
          points: eligibleStatus ? eligible.points : 0,
          dateEarned: dateEarnedStr
        };
      });

      // Sort: earned first, then by name
      processedBadges.sort((a, b) => {
        if (a.isEligible === b.isEligible) return a.name.localeCompare(b.name);
        return a.isEligible ? -1 : 1;
      });

      setUserBadges(processedBadges);
      
      const earned = processedBadges.filter(b => b.isEligible);
      const earnedSkillBadges = earned.filter(b => {
        const original = eligibleBadgesData.badges.find(eb => eb.name === b.name);
        return original?.category === 'Skill Badge';
      });

      setStats({
        totalPoints: earned.reduce((sum, b) => sum + b.points, 0),
        eligibleCount: earned.length,
        skillBadgeCount: earnedSkillBadges.length,
        totalEligibleAvailable: eligibleBadgesData.badges.length
      });

    } catch (err: any) {
      setError(err.message || 'An error occurred while fetching the profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-[#3c4043] font-sans">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-[#4285f4] p-2 rounded-lg">
              <Trophy className="text-white w-6 h-6" />
            </div>
            <h1 className="text-xl font-semibold tracking-tight">ChaiyoGCP Badge Checker {eligibleBadgesData.year}</h1>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        {/* Hero Section */}
        <section className="mb-12 text-center">
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl font-bold text-[#202124] mb-4"
          >
            Check Your Progress
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-lg text-gray-600 max-w-2xl mx-auto"
          >
            ตรวจสอบ Badge ที่ได้รับในช่วงวันที่ {formatDate(PROGRAM_START)} - {formatDate(PROGRAM_END)}
          </motion.p>
        </section>

        {/* Search Bar */}
        <div className="max-w-3xl mx-auto mb-12">
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-gray-400 group-focus-within:text-[#4285f4] transition-colors" />
            </div>
            <input
              type="text"
              value={profileUrl}
              onChange={(e) => setProfileUrl(e.target.value)}
              placeholder="https://www.skills.google/public_profiles/..."
              className="block w-full pl-11 pr-32 py-4 bg-white border border-gray-300 rounded-2xl shadow-sm focus:ring-2 focus:ring-[#4285f4] focus:border-transparent outline-none transition-all text-lg"
              onKeyDown={(e) => e.key === 'Enter' && fetchProfile()}
            />
            <button
              onClick={fetchProfile}
              disabled={loading || !profileUrl}
              className="absolute right-2 top-2 bottom-2 px-6 bg-[#4285f4] text-white font-medium rounded-xl hover:bg-[#3367d6] disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Check Now'}
            </button>
          </div>
          {error && (
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-3 text-red-500 text-sm flex items-center gap-1 px-2"
            >
              <Info className="w-4 h-4" /> {error}
            </motion.p>
          )}
        </div>

        {/* Results Section */}
        <AnimatePresence mode="wait">
          {userBadges.length > 0 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-8"
            >
              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard 
                  label="Total Points" 
                  value={stats.totalPoints} 
                  icon={<Trophy className="w-8 h-8 text-yellow-500" />}
                  color="bg-yellow-50"
                />
                <StatCard 
                  label="Badges Earned" 
                  value={`${stats.eligibleCount} / ${stats.totalEligibleAvailable}`} 
                  icon={<Award className="w-8 h-8 text-blue-500" />}
                  color="bg-blue-50"
                  subValue={`${stats.skillBadgeCount} Skill Badges`}
                />
                <StatCard 
                  label="Completion" 
                  value={`${Math.round((stats.eligibleCount / stats.totalEligibleAvailable) * 100)}%`} 
                  icon={<CheckCircle2 className="w-8 h-8 text-green-500" />}
                  color="bg-green-50"
                />
              </div>

              {/* Reward Tiers */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {eligibleBadgesData.rewardTiers.map((tier, index) => (
                  <React.Fragment key={tier.tier}>
                    <RewardTierCard 
                      tier={tier.tier}
                      title={tier.title}
                      requirement={`${tier.minTotalBadges} Badges (รวม ${tier.minSkillBadges} Skill Badges)`}
                      isAchieved={stats.eligibleCount >= tier.minTotalBadges && stats.skillBadgeCount >= tier.minSkillBadges}
                      currentTotal={stats.eligibleCount}
                      targetTotal={tier.minTotalBadges}
                      currentSkill={stats.skillBadgeCount}
                      targetSkill={tier.minSkillBadges}
                      imageUrl={tierImageMap[index]}
                    />
                  </React.Fragment>
                ))}
              </div>

              {/* Badge List */}
              <div className="space-y-8">
                <div className="flex items-center justify-between">
                  <h3 className="text-2xl font-bold text-gray-900">Eligible Badges List</h3>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Skill Badges Column */}
                  <div className="bg-white rounded-3xl border border-gray-200 overflow-hidden shadow-sm flex flex-col">
                    <div className="px-6 py-4 border-b border-gray-100 bg-blue-50/50 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Award className="w-5 h-5 text-blue-600" />
                        <h4 className="font-bold text-blue-900">Skill Badges</h4>
                      </div>
                      <span className="text-xs font-bold text-blue-600 bg-blue-100 px-2 py-0.5 rounded">
                        {userBadges.filter(b => b.isEligible && eligibleBadgesData.badges.find(eb => eb.name === b.name)?.category === 'Skill Badge').length} / {userBadges.filter(b => eligibleBadgesData.badges.find(eb => eb.name === b.name)?.category === 'Skill Badge').length} Badges
                      </span>
                    </div>
                    <div className="divide-y divide-gray-100 flex-1">
                      {userBadges
                        .filter(b => eligibleBadgesData.badges.find(eb => eb.name === b.name)?.category === 'Skill Badge')
                        .map((badge, index) => (
                          <React.Fragment key={badge.name}>
                            <BadgeItem badge={badge} index={index} />
                          </React.Fragment>
                        ))}
                    </div>
                  </div>

                  {/* Regular Badges Column */}
                  <div className="bg-white rounded-3xl border border-gray-200 overflow-hidden shadow-sm flex flex-col">
                    <div className="px-6 py-4 border-b border-gray-100 bg-purple-50/50 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-5 h-5 text-purple-600" />
                        <h4 className="font-bold text-purple-900">Regular Badges</h4>
                      </div>
                      <span className="text-xs font-bold text-purple-600 bg-purple-100 px-2 py-0.5 rounded">
                        {userBadges.filter(b => b.isEligible && eligibleBadgesData.badges.find(eb => eb.name === b.name)?.category === 'Regular Badge').length} / {userBadges.filter(b => eligibleBadgesData.badges.find(eb => eb.name === b.name)?.category === 'Regular Badge').length} Badges
                      </span>
                    </div>
                    <div className="divide-y divide-gray-100 flex-1">
                      {userBadges
                        .filter(b => eligibleBadgesData.badges.find(eb => eb.name === b.name)?.category === 'Regular Badge')
                        .map((badge, index) => (
                          <React.Fragment key={badge.name}>
                            <BadgeItem badge={badge} index={index} />
                          </React.Fragment>
                        ))}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Empty State / Info */}
        {!userBadges.length && !loading && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="max-w-2xl mx-auto mt-12 p-8 bg-blue-50 rounded-3xl border border-blue-100"
          >
            <h4 className="text-blue-800 font-bold mb-4 flex items-center gap-2">
              <Info className="w-5 h-5" /> How to use
            </h4>
            <ol className="space-y-3 text-blue-700 text-sm list-decimal list-inside">
              <li>Go to your <a href="https://www.cloudskillsboost.google/my_account/profile" target="_blank" rel="noopener noreferrer" className="underline font-bold">Google Cloud Skills Boost Profile</a>.</li>
              <li>Make sure your profile is <strong>Public</strong>.</li>
              <li>Copy the public profile URL (e.g., <code>https://www.skills.google/public_profiles/...</code>).</li>
              <li>Paste it into the search bar above and click "Check Now".</li>
            </ol>
            <div className="mt-6 p-4 bg-yellow-100/50 rounded-2xl border border-yellow-200 text-yellow-800 text-xs flex items-start gap-3">
              <Info className="w-4 h-4 mt-0.5 shrink-0" />
              <p>
                <strong>หมายเหตุ:</strong> ระบบ Google Cloud Skills Boost อาจใช้เวลา 24-48 ชั่วโมงในการอัปเดตข้อมูล Badge ลงในหน้า Public Profile ของคุณ หากคุณเพิ่งได้รับ Badge วันนี้ โปรดรอสักครู่เพื่อให้ข้อมูลซิงค์เข้าระบบสาธารณะก่อนตรวจสอบ
              </p>
            </div>
          </motion.div>
        )}
      </main>

      <footer className="mt-20 py-12 border-t border-gray-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 text-center">
          <p className="text-gray-500 text-sm mb-4">
            It's a community tool for ChaiyoGCP participants by vibe coding from Google AI Studio from MikkiPastel.
          </p>
          <div className="flex justify-center gap-6">
            <a href="https://rsvp.withgoogle.com/events/chaiyogcp-s6/home" className="text-gray-400 hover:text-[#4285f4] transition-colors">Event Link</a>
            <a href="https://github.com/mikkipastel/chaiyogcp-badge-checker" className="text-gray-400 hover:text-[#4285f4] transition-colors">Github</a>
          </div>
        </div>
      </footer>

      <SpeedInsights />
      <Analytics />
    </div>
  );
}

interface BadgeItemProps {
  badge: UserBadge;
  index: number;
}

function BadgeItem({ badge, index }: BadgeItemProps) {
  return (
    <motion.div 
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.01 }}
      className={`px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors ${!badge.isEligible ? 'opacity-60' : ''}`}
    >
      <div className="flex items-center gap-3">
        {badge.isEligible ? (
          <div className="bg-green-100 p-1.5 rounded-full shrink-0">
            <CheckCircle2 className="w-4 h-4 text-green-600" />
          </div>
        ) : (
          <div className="bg-gray-100 p-1.5 rounded-full shrink-0">
            <XCircle className="w-4 h-4 text-gray-400" />
          </div>
        )}
        <div>
          <p className={`text-sm font-semibold leading-tight ${badge.isEligible ? 'text-gray-900' : 'text-gray-500'}`}>
            {badge.name}
          </p>
          {badge.dateEarned && (
            <p className={`text-[10px] font-bold mt-1 ${badge.isEligible ? 'text-green-600' : 'text-red-500'}`}>
              Earned: {badge.dateEarned}
            </p>
          )}
        </div>
      </div>
      <div className="text-right shrink-0 ml-4">
        <p className={`text-xs font-bold ${badge.isEligible ? 'text-blue-600' : 'text-gray-400'}`}>
          {eligibleBadgesData.badges.find(b => b.name === badge.name)?.points} P
        </p>
      </div>
    </motion.div>
  );
}

function StatCard({ label, value, icon, color, subValue }: { label: string, value: string | number, icon: React.ReactNode, color: string, subValue?: string }) {
  return (
    <div className={`p-6 rounded-3xl border border-gray-200 shadow-sm flex items-center gap-6 bg-white hover:shadow-md transition-shadow`}>
      <div className={`${color} p-4 rounded-2xl`}>
        {icon}
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">{label}</p>
        <p className="text-3xl font-bold text-gray-900">{value}</p>
        {subValue && <p className="text-xs font-semibold text-blue-600 mt-1">{subValue}</p>}
      </div>
    </div>
  );
}

interface RewardTierCardProps {
  tier: string;
  title: string;
  requirement: string;
  isAchieved: boolean;
  currentTotal: number;
  targetTotal: number;
  currentSkill: number;
  targetSkill: number;
  imageUrl?: string;
}

function RewardTierCard({ 
  tier, 
  title, 
  requirement, 
  isAchieved, 
  currentTotal, 
  targetTotal, 
  currentSkill, 
  targetSkill,
  imageUrl
}: RewardTierCardProps) {
  return (
    <div className={`p-6 rounded-3xl border-2 transition-all flex flex-col sm:flex-row gap-6 ${isAchieved ? 'border-green-500 bg-green-50/30' : 'border-gray-200 bg-white'}`}>
      {imageUrl && (
        <div className="w-full sm:w-32 h-32 rounded-2xl overflow-hidden bg-gray-100 shrink-0 border border-gray-200">
          <img 
            src={imageUrl} 
            alt={title} 
            className={`w-full h-full object-cover transition-all duration-500 ${isAchieved ? 'grayscale-0 scale-105' : 'grayscale opacity-50'}`}
            referrerPolicy="no-referrer"
          />
        </div>
      )}
      <div className="flex-1">
        <div className="flex justify-between items-start mb-4">
          <div>
            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${isAchieved ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
              {tier}
            </span>
            <h4 className="text-lg font-bold mt-2 text-gray-900">{title}</h4>
          </div>
          {isAchieved ? (
            <div className="bg-green-500 p-1.5 rounded-full">
              <CheckCircle2 className="w-5 h-5 text-white" />
            </div>
          ) : (
            <div className="bg-gray-100 p-1.5 rounded-full">
              <Loader2 className="w-5 h-5 text-gray-400" />
            </div>
          )}
        </div>
        
        <p className="text-sm text-gray-600 mb-6 font-medium">เงื่อนไข: {requirement}</p>
        
        <div className="space-y-4">
          <ProgressBar 
            label="Total Badges" 
            current={currentTotal} 
            target={targetTotal} 
            color={isAchieved ? "bg-green-500" : "bg-blue-500"} 
          />
          <ProgressBar 
            label="Skill Badges" 
            current={currentSkill} 
            target={targetSkill} 
            color={isAchieved ? "bg-green-500" : "bg-blue-500"} 
          />
        </div>
      </div>
    </div>
  );
}

function ProgressBar({ label, current, target, color }: { label: string, current: number, target: number, color: string }) {
  const percentage = Math.min((current / target) * 100, 100);
  return (
    <div>
      <div className="flex justify-between text-xs font-bold mb-1.5">
        <span className="text-gray-500 uppercase tracking-wider">{label}</span>
        <span className={current >= target ? "text-green-600" : "text-gray-700"}>{current} / {target}</span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          className={`h-full ${color}`}
        />
      </div>
    </div>
  );
}
